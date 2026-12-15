const { Op } = require("sequelize");
const db = require("../../models");
const { decrypt, encrypt } = require("../../utils/encryption");
const storageService = require("../../services/storage.service");

const Note = db.notes;
const NoteImage = db.note_images;
const Label = db.labels;

const NOTE_INCLUDE = [
  {
    model: NoteImage,
    as: "images",
    separate: true,
    order: [
      ["order", "ASC"],
      ["createdAt", "ASC"],
    ],
  },
  {
    model: Label,
    as: "labels",
    through: { attributes: [] },
  },
];

const serializeNote = (note) => {
  const json = note.toJSON ? note.toJSON() : { ...note };
  const decryptedContent = decrypt(json.iv, json.content);
  return {
    id: json.id,
    clientId: json.clientId || `server-${json.id}`,
    title: json.title || "",
    content: decryptedContent || "",
    noteType: json.noteType || "text",
    checklistItems: Array.isArray(json.checklistItems)
      ? json.checklistItems
      : [],
    color: json.color || "default",
    isPinned: Boolean(json.isPinned),
    isArchived: Boolean(json.isArchived),
    isTrashed: Boolean(json.isTrashed),
    trashedAt: json.trashedAt || null,
    position: json.position || 0,
    userId: json.userId,
    images: (json.images || []).map((img) => ({
      id: img.id,
      clientId: img.clientId || `server-img-${img.id}`,
      url: img.url,
      publicId: img.publicId,
      mimeType: img.mimeType,
      width: img.width,
      height: img.height,
      size: img.size,
      order: img.order || 0,
    })),
    labels: (json.labels || []).map((lbl) => ({
      id: lbl.id,
      clientId: lbl.clientId || `server-lbl-${lbl.id}`,
      name: lbl.name,
    })),
    createdAt: json.createdAt,
    updatedAt: json.updatedAt,
  };
};

const findNoteByIdOrClientId = async (identifier, userId) => {
  const isNumeric = /^\d+$/.test(String(identifier));
  const where = isNumeric
    ? { id: Number(identifier), userId }
    : { clientId: String(identifier), userId };

  return Note.findOne({ where, include: NOTE_INCLUDE });
};

const syncNoteLabels = async (note, labelIds, userId) => {
  if (!Array.isArray(labelIds)) return;
  const numericIds = labelIds.filter((v) => /^\d+$/.test(String(v))).map(Number);
  const clientIds = labelIds.filter((v) => !/^\d+$/.test(String(v))).map(String);

  const whereConditions = [];
  if (numericIds.length) whereConditions.push({ id: { [Op.in]: numericIds } });
  if (clientIds.length) whereConditions.push({ clientId: { [Op.in]: clientIds } });

  if (!whereConditions.length) {
    await note.setLabels([]);
    return;
  }

  const foundLabels = await Label.findAll({
    where: {
      userId,
      [Op.or]: whereConditions,
    },
  });
  await note.setLabels(foundLabels);
};

const getNotes = async (req, res) => {
  const { id: userId } = req.user;
  const { since } = req.query;

  try {
    const where = { userId };
    if (since) {
      const sinceDate = new Date(since);
      if (!Number.isNaN(sinceDate.getTime())) {
        where.updatedAt = { [Op.gte]: sinceDate };
      }
    }

    const notes = await Note.findAll({
      where,
      include: NOTE_INCLUDE,
      order: [
        ["isPinned", "DESC"],
        ["position", "ASC"],
        ["updatedAt", "DESC"],
      ],
    });

    return res.json({
      error: false,
      userId,
      notes: notes.map(serializeNote),
      serverTime: new Date().toISOString(),
      message: "Notes retrieved successfully",
    });
  } catch (error) {
    console.error("getNotes error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const addNote = async (req, res) => {
  const {
    clientId,
    title = "",
    content = "",
    noteType = "text",
    checklistItems = [],
    color = "default",
    isPinned = false,
    isArchived = false,
    isTrashed = false,
    trashedAt = null,
    position = 0,
    labelIds,
  } = req.body;
  const { id: userId } = req.user;

  try {
    if (clientId) {
      const existing = await Note.findOne({
        where: { clientId, userId },
        include: NOTE_INCLUDE,
      });
      if (existing) {
        return res.json({
          error: false,
          userId,
          note: serializeNote(existing),
          message: "Note already exists",
        });
      }
    }

    const { iv, encryptedData } = encrypt(content);
    const note = await Note.create({
      clientId: clientId || null,
      title: title || "",
      content: encryptedData,
      iv,
      noteType: noteType === "checklist" ? "checklist" : "text",
      checklistItems: Array.isArray(checklistItems) ? checklistItems : [],
      color: color || "default",
      isPinned: Boolean(isPinned),
      isArchived: Boolean(isArchived),
      isTrashed: Boolean(isTrashed),
      trashedAt: isTrashed ? trashedAt || new Date() : null,
      position: Number(position) || 0,
      userId,
    });

    if (Array.isArray(labelIds)) {
      await syncNoteLabels(note, labelIds, userId);
    }

    const hydrated = await Note.findByPk(note.id, { include: NOTE_INCLUDE });

    return res.status(201).json({
      error: false,
      userId,
      note: serializeNote(hydrated),
      message: "Note saved successfully",
    });
  } catch (error) {
    console.error("addNote error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const editNote = async (req, res) => {
  const noteId = req.params.noteId;
  const {
    title,
    content,
    noteType,
    checklistItems,
    color,
    isPinned,
    isArchived,
    isTrashed,
    trashedAt,
    position,
    labelIds,
  } = req.body;
  const { id: userId } = req.user;

  try {
    const note = await findNoteByIdOrClientId(noteId, userId);

    if (!note) {
      return res.status(404).json({ error: true, message: "Note not found" });
    }

    if (title !== undefined) note.title = title;
    if (content !== undefined) {
      const { iv, encryptedData } = encrypt(content);
      note.content = encryptedData;
      note.iv = iv;
    }
    if (noteType !== undefined) {
      note.noteType = noteType === "checklist" ? "checklist" : "text";
    }
    if (Array.isArray(checklistItems)) {
      note.checklistItems = checklistItems;
    }
    if (color !== undefined) note.color = color || "default";
    if (typeof isPinned === "boolean") note.isPinned = isPinned;
    if (typeof isArchived === "boolean") note.isArchived = isArchived;
    if (typeof isTrashed === "boolean") {
      note.isTrashed = isTrashed;
      note.trashedAt = isTrashed ? trashedAt || new Date() : null;
      if (isTrashed) {
        note.isPinned = false;
      }
    }
    if (typeof position === "number") note.position = position;

    await note.save();

    if (Array.isArray(labelIds)) {
      await syncNoteLabels(note, labelIds, userId);
    }

    const hydrated = await Note.findByPk(note.id, { include: NOTE_INCLUDE });

    return res.json({
      error: false,
      userId,
      note: serializeNote(hydrated),
      message: "Note updated successfully",
    });
  } catch (error) {
    console.error("editNote error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const pinNote = async (req, res) => {
  const noteId = req.params.noteId;
  const { isPinned } = req.body;
  const { id: userId } = req.user;

  try {
    const note = await findNoteByIdOrClientId(noteId, userId);

    if (!note) {
      return res.status(404).json({ error: true, message: "Note not found" });
    }

    note.isPinned = Boolean(isPinned);
    if (note.isPinned) {
      note.isArchived = false;
    }
    await note.save();

    const hydrated = await Note.findByPk(note.id, { include: NOTE_INCLUDE });

    return res.json({
      error: false,
      userId,
      note: serializeNote(hydrated),
      message: "Note updated successfully",
    });
  } catch (error) {
    console.error("pinNote error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const deleteNote = async (req, res) => {
  const noteId = req.params.noteId;
  const { id: userId } = req.user;

  try {
    const note = await findNoteByIdOrClientId(noteId, userId);

    if (!note) {
      return res.status(404).json({ error: true, message: "Note not found" });
    }

    const images = await NoteImage.findAll({ where: { noteId: note.id } });
    await Promise.all(
      images.map((img) => storageService.deleteImage(img.publicId))
    );

    await note.destroy();

    return res.json({
      error: false,
      message: "Note deleted permanently",
    });
  } catch (error) {
    console.error("deleteNote error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const emptyTrash = async (req, res) => {
  const { id: userId } = req.user;

  try {
    const trashedNotes = await Note.findAll({
      where: { userId, isTrashed: true },
      include: [{ model: NoteImage, as: "images" }],
    });

    const publicIds = trashedNotes.flatMap((n) =>
      (n.images || []).map((img) => img.publicId).filter(Boolean)
    );
    await Promise.all(publicIds.map((pid) => storageService.deleteImage(pid)));

    const noteIds = trashedNotes.map((n) => n.id);
    if (noteIds.length > 0) {
      await Note.destroy({ where: { id: { [Op.in]: noteIds }, userId } });
    }

    return res.json({
      error: false,
      deletedCount: noteIds.length,
      message: "Trash emptied successfully",
    });
  } catch (error) {
    console.error("emptyTrash error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const uploadNoteImage = async (req, res) => {
  const noteId = req.params.noteId;
  const { clientId, order = 0 } = req.body;
  const { id: userId } = req.user;

  if (!req.file || !req.file.buffer) {
    return res
      .status(400)
      .json({ error: true, message: "File gambar tidak ditemukan" });
  }

  try {
    const note = await findNoteByIdOrClientId(noteId, userId);
    if (!note) {
      return res.status(404).json({ error: true, message: "Note not found" });
    }

    if (clientId) {
      const existingImg = await NoteImage.findOne({
        where: { noteId: note.id, clientId },
      });
      if (existingImg) {
        return res.json({
          error: false,
          image: existingImg,
          message: "Image already uploaded",
        });
      }
    }

    const uploaded = await storageService.uploadImageBuffer(req.file.buffer, {
      folder: `catat-cuy/users/${userId}`,
    });

    const image = await NoteImage.create({
      noteId: note.id,
      clientId: clientId || null,
      url: uploaded.url,
      publicId: uploaded.publicId,
      mimeType: uploaded.mimeType || req.file.mimetype,
      width: uploaded.width,
      height: uploaded.height,
      size: uploaded.size || req.file.size,
      order: Number(order) || 0,
    });

    note.changed("updatedAt", true);
    await note.save();

    return res.status(201).json({
      error: false,
      image: {
        id: image.id,
        clientId: image.clientId || `server-img-${image.id}`,
        noteId: note.id,
        noteClientId: note.clientId,
        url: image.url,
        publicId: image.publicId,
        mimeType: image.mimeType,
        width: image.width,
        height: image.height,
        size: image.size,
        order: image.order,
      },
      message: "Image uploaded successfully",
    });
  } catch (error) {
    console.error("uploadNoteImage error:", error);
    const status = error.statusCode || 500;
    return res.status(status).json({
      error: true,
      message: error.message || "Gagal mengunggah gambar",
    });
  }
};

const deleteNoteImage = async (req, res) => {
  const { noteId, imageId } = req.params;
  const { id: userId } = req.user;

  try {
    const note = await findNoteByIdOrClientId(noteId, userId);
    if (!note) {
      return res.status(404).json({ error: true, message: "Note not found" });
    }

    const isNumeric = /^\d+$/.test(String(imageId));
    const where = isNumeric
      ? { id: Number(imageId), noteId: note.id }
      : { clientId: String(imageId), noteId: note.id };

    const image = await NoteImage.findOne({ where });
    if (!image) {
      return res.status(404).json({ error: true, message: "Image not found" });
    }

    await storageService.deleteImage(image.publicId);
    await image.destroy();

    note.changed("updatedAt", true);
    await note.save();

    return res.json({
      error: false,
      message: "Image deleted successfully",
    });
  } catch (error) {
    console.error("deleteNoteImage error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const syncNotes = async (req, res) => {
  const { id: userId } = req.user;
  const { mutations = [], lastSyncedAt } = req.body;

  try {
    const results = [];

    for (const mutation of mutations) {
      const { type, payload } = mutation;

      if (type === "upsert" && payload) {
        const {
          id,
          clientId,
          title = "",
          content = "",
          noteType = "text",
          checklistItems = [],
          color = "default",
          isPinned = false,
          isArchived = false,
          isTrashed = false,
          trashedAt = null,
          position = 0,
          labelIds,
          updatedAt,
        } = payload;

        let note = null;
        if (clientId) {
          note = await Note.findOne({ where: { clientId, userId } });
        }
        if (!note && id && /^\d+$/.test(String(id))) {
          note = await Note.findOne({ where: { id: Number(id), userId } });
        }

        const clientUpdatedAt = updatedAt ? new Date(updatedAt) : new Date();

        if (!note) {
          const { iv, encryptedData } = encrypt(content);
          note = await Note.create({
            clientId: clientId || null,
            title,
            content: encryptedData,
            iv,
            noteType: noteType === "checklist" ? "checklist" : "text",
            checklistItems: Array.isArray(checklistItems) ? checklistItems : [],
            color: color || "default",
            isPinned: Boolean(isPinned),
            isArchived: Boolean(isArchived),
            isTrashed: Boolean(isTrashed),
            trashedAt: isTrashed ? trashedAt || new Date() : null,
            position: Number(position) || 0,
            userId,
          });
          if (Array.isArray(labelIds)) {
            await syncNoteLabels(note, labelIds, userId);
          }
        } else {
          // Last-Write-Wins check
          const serverUpdatedAt = new Date(note.updatedAt);
          if (clientUpdatedAt >= serverUpdatedAt) {
            const { iv, encryptedData } = encrypt(content);
            if (clientId && !note.clientId) note.clientId = clientId;
            note.title = title;
            note.content = encryptedData;
            note.iv = iv;
            note.noteType = noteType === "checklist" ? "checklist" : "text";
            note.checklistItems = Array.isArray(checklistItems)
              ? checklistItems
              : [];
            note.color = color || "default";
            note.isPinned = Boolean(isPinned);
            note.isArchived = Boolean(isArchived);
            note.isTrashed = Boolean(isTrashed);
            note.trashedAt = isTrashed ? trashedAt || new Date() : null;
            note.position = Number(position) || 0;
            await note.save();

            if (Array.isArray(labelIds)) {
              await syncNoteLabels(note, labelIds, userId);
            }
          }
        }

        const hydrated = await Note.findByPk(note.id, {
          include: NOTE_INCLUDE,
        });
        results.push({
          type: "upsert",
          clientId: hydrated.clientId,
          serverId: hydrated.id,
          note: serializeNote(hydrated),
        });
      } else if (type === "delete" && payload) {
        const identifier = payload.id || payload.clientId;
        if (identifier) {
          const note = await findNoteByIdOrClientId(identifier, userId);
          if (note) {
            const images = await NoteImage.findAll({
              where: { noteId: note.id },
            });
            await Promise.all(
              images.map((img) => storageService.deleteImage(img.publicId))
            );
            await note.destroy();
          }
          results.push({ type: "delete", clientId: payload.clientId });
        }
      } else if (type === "emptyTrash") {
        const trashedNotes = await Note.findAll({
          where: { userId, isTrashed: true },
          include: [{ model: NoteImage, as: "images" }],
        });
        const publicIds = trashedNotes.flatMap((n) =>
          (n.images || []).map((img) => img.publicId).filter(Boolean)
        );
        await Promise.all(
          publicIds.map((pid) => storageService.deleteImage(pid))
        );
        const noteIds = trashedNotes.map((n) => n.id);
        if (noteIds.length > 0) {
          await Note.destroy({ where: { id: { [Op.in]: noteIds }, userId } });
        }
        results.push({ type: "emptyTrash", deletedCount: noteIds.length });
      }
    }

    const pullWhere = { userId };
    if (lastSyncedAt) {
      const since = new Date(lastSyncedAt);
      if (!Number.isNaN(since.getTime())) {
        pullWhere.updatedAt = { [Op.gte]: since };
      }
    }

    const updatedNotes = await Note.findAll({
      where: pullWhere,
      include: NOTE_INCLUDE,
      order: [
        ["isPinned", "DESC"],
        ["position", "ASC"],
        ["updatedAt", "DESC"],
      ],
    });

    const allLabels = await Label.findAll({
      where: { userId },
      order: [["name", "ASC"]],
    });

    return res.json({
      error: false,
      results,
      notes: updatedNotes.map(serializeNote),
      labels: allLabels.map((l) => ({
        id: l.id,
        clientId: l.clientId || `server-lbl-${l.id}`,
        name: l.name,
        updatedAt: l.updatedAt,
      })),
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    console.error("syncNotes error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Sync failed on server" });
  }
};

module.exports = {
  getNotes,
  addNote,
  editNote,
  pinNote,
  deleteNote,
  emptyTrash,
  uploadNoteImage,
  deleteNoteImage,
  syncNotes,
};

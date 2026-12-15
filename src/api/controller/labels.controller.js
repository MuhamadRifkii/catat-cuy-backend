const db = require("../../models");
const Label = db.labels;

const getLabels = async (req, res) => {
  const { id: userId } = req.user;
  try {
    const labels = await Label.findAll({
      where: { userId },
      order: [["name", "ASC"]],
    });

    return res.json({
      error: false,
      labels: labels.map((l) => ({
        id: l.id,
        clientId: l.clientId || `server-lbl-${l.id}`,
        name: l.name,
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
      })),
    });
  } catch (error) {
    console.error("getLabels error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const createLabel = async (req, res) => {
  const { id: userId } = req.user;
  const { name, clientId } = req.body;

  if (!name || !name.trim()) {
    return res
      .status(400)
      .json({ error: true, message: "Nama label tidak boleh kosong" });
  }

  try {
    const trimmed = name.trim();
    const existing = await Label.findOne({
      where: { userId, name: trimmed },
    });

    if (existing) {
      return res.json({
        error: false,
        label: {
          id: existing.id,
          clientId: existing.clientId || clientId || `server-lbl-${existing.id}`,
          name: existing.name,
        },
        message: "Label sudah ada",
      });
    }

    const label = await Label.create({
      userId,
      clientId: clientId || null,
      name: trimmed,
    });

    return res.status(201).json({
      error: false,
      label: {
        id: label.id,
        clientId: label.clientId || `server-lbl-${label.id}`,
        name: label.name,
      },
      message: "Label berhasil dibuat",
    });
  } catch (error) {
    console.error("createLabel error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const updateLabel = async (req, res) => {
  const { id: userId } = req.user;
  const { labelId } = req.params;
  const { name } = req.body;

  if (!name || !name.trim()) {
    return res
      .status(400)
      .json({ error: true, message: "Nama label tidak boleh kosong" });
  }

  try {
    const isNumeric = /^\d+$/.test(String(labelId));
    const where = isNumeric
      ? { id: Number(labelId), userId }
      : { clientId: String(labelId), userId };

    const label = await Label.findOne({ where });
    if (!label) {
      return res.status(404).json({ error: true, message: "Label not found" });
    }

    label.name = name.trim();
    await label.save();

    return res.json({
      error: false,
      label: {
        id: label.id,
        clientId: label.clientId || `server-lbl-${label.id}`,
        name: label.name,
      },
      message: "Label berhasil diperbarui",
    });
  } catch (error) {
    console.error("updateLabel error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

const deleteLabel = async (req, res) => {
  const { id: userId } = req.user;
  const { labelId } = req.params;

  try {
    const isNumeric = /^\d+$/.test(String(labelId));
    const where = isNumeric
      ? { id: Number(labelId), userId }
      : { clientId: String(labelId), userId };

    const label = await Label.findOne({ where });
    if (!label) {
      return res.status(404).json({ error: true, message: "Label not found" });
    }

    await label.destroy();
    return res.json({ error: false, message: "Label berhasil dihapus" });
  } catch (error) {
    console.error("deleteLabel error:", error);
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

module.exports = { getLabels, createLabel, updateLabel, deleteLabel };

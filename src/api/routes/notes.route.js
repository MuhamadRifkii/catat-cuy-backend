const router = require("express").Router();
const multer = require("multer");

const auth = require("../../middleware/auth");
const NotesController = require("../controller/notes.controller");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 4 * 1024 * 1024, // 4 MB limit (safe for Vercel Serverless)
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Hanya file gambar yang diperbolehkan"));
    }
  },
});

router.get("/get-all-notes", auth, NotesController.getNotes);
router.post("/add-note", auth, NotesController.addNote);
router.put("/edit-note/:noteId", auth, NotesController.editNote);
router.put("/pin-note/:noteId", auth, NotesController.pinNote);
router.delete("/delete/:noteId", auth, NotesController.deleteNote);
router.delete("/empty-trash", auth, NotesController.emptyTrash);
router.post("/sync", auth, NotesController.syncNotes);

router.post(
  "/:noteId/images",
  auth,
  upload.single("image"),
  NotesController.uploadNoteImage
);
router.delete(
  "/:noteId/images/:imageId",
  auth,
  NotesController.deleteNoteImage
);

module.exports = router;

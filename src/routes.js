const router = require("express").Router();

const authRoute = require("./api/routes/auth.route");
const notesRoute = require("./api/routes/notes.route");
const labelsRoute = require("./api/routes/labels.route");

router.use("/api/v2/auth", authRoute);
router.use("/api/v2/notes", notesRoute);
router.use("/api/v2/labels", labelsRoute);

module.exports = router;

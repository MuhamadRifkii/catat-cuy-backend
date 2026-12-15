const router = require("express").Router();
const auth = require("../../middleware/auth");
const LabelsController = require("../controller/labels.controller");

router.get("/", auth, LabelsController.getLabels);
router.post("/", auth, LabelsController.createLabel);
router.put("/:labelId", auth, LabelsController.updateLabel);
router.delete("/:labelId", auth, LabelsController.deleteLabel);

module.exports = router;

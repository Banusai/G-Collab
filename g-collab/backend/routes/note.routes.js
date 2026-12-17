const router = require("express").Router();
const c = require("../controllers/note.controller");
const { protect } = require("../middleware/auth");

router.use(protect);
router.get("/", c.list);
router.post("/", c.create);
router.put("/:id", c.update);
router.patch("/:id/position", c.move);
router.delete("/:id", c.remove);
router.post("/:id/react", c.react);
router.post("/:id/vote", c.vote);
router.post("/:id/report", c.report);
router.get("/:id/comments", c.listComments);
router.post("/:id/comments", c.addComment);
router.delete("/:id/comments/:commentId", c.removeComment);
module.exports = router;

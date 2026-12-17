const router = require("express").Router();
const c = require("../controllers/project.controller");
const { protect } = require("../middleware/auth");

router.use(protect);
router.get("/", c.list);
router.post("/", c.create);
router.get("/mine", c.mine); // must stay above "/:id"
router.get("/:id", c.getOne);
router.put("/:id", c.update);
router.delete("/:id", c.remove);
router.post("/:id/join", c.join);
router.post("/:id/leave", c.leave);
router.get("/:id/requests", c.listRequests);
router.patch("/:id/requests/:requestId", c.decide);
router.delete("/:id/members/:studentId", c.removeMember);
module.exports = router;

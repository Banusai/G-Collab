const router = require("express").Router();
const c = require("../controllers/student.controller");
const { protect } = require("../middleware/auth");

router.use(protect);
router.get("/", c.list);
router.put("/me", c.updateMe); // must stay above "/:id"
router.get("/:id", c.getOne);
module.exports = router;

const router=require("express").Router(); const controller=require("../controllers/authController"); const {requireUser}=require("../middleware/authMiddleware");
router.post("/register",controller.register);router.post("/login",controller.login);router.post("/logout",requireUser,controller.logout);router.get("/me",requireUser,controller.me);module.exports=router;

import express from "express"
import { createUser,deleteUser, editUser, getAllUsers, getUserDetails } from "../controllers/user.controller.js"
import { verifyToken } from "../../middlewares/authMiddleware.js"

const router = express.Router()
router.use(verifyToken(["admin"]));
router.post('/create',createUser);
// router.get("/test", test)
router.put('/update/:id', editUser);
router.get("/user/:id", getUserDetails)
router.get("/all", getAllUsers)
router.delete("/delete/:id", deleteUser)

export default router;

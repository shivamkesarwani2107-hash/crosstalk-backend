import { Router } from "express";
import { signup, login, me, logout } from "../controllers/authController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.post("/auth/signup", signup);
router.post("/auth/login", login);
router.get("/auth/me", requireAuth, me);
router.post("/auth/logout", requireAuth, logout);

export default router;

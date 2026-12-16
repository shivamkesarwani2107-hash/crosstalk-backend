import { Router } from "express";
import rateLimit from "express-rate-limit";
import { signup, login, me, logout } from "../controllers/authController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Please try again later." }
});

router.post("/auth/signup", authLimiter, signup);
router.post("/auth/login", authLimiter, login);
router.get("/auth/me", requireAuth, me);
router.post("/auth/logout", requireAuth, logout);

export default router;

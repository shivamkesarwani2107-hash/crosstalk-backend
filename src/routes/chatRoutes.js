import { Router } from "express";
import requireAuth from "../middleware/requireAuth.js";
import { searchUsers } from "../controllers/userController.js";
import {
  listConversations, createOrGetConversation, listMessages, markConversationRead
} from "../controllers/chatController.js";

const router = Router();
router.use(requireAuth);
router.get("/users/search", searchUsers);
router.get("/conversations", listConversations);
router.post("/conversations/:userId", createOrGetConversation);
router.get("/conversations/:conversationId/messages", listMessages);
router.patch("/conversations/:conversationId/read", markConversationRead);

export default router;

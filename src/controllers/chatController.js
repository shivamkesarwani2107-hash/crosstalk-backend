import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const directKey = (first, second) => [String(first), String(second)].sort().join(":");

export async function listConversations(req, res, next) {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .sort({ lastActivityAt: -1 })
      .populate("participants", "_id name email avatar bio isOnline lastSeen")
      .populate({ path: "lastMessage", populate: { path: "sender", select: "_id name" } })
      .lean();
    return res.json({ success: true, conversations });
  } catch (error) { next(error); }
}

export async function createOrGetConversation(req, res, next) {
  try {
    const otherUserId = req.params.userId;
    if (!isValidId(otherUserId) || String(req.user._id) === otherUserId) {
      return res.status(400).json({ success: false, message: "A valid other user is required." });
    }
    const otherUser = await User.findById(otherUserId).select("_id");
    if (!otherUser) return res.status(404).json({ success: false, message: "User not found." });

    const key = directKey(req.user._id, otherUser._id);
    let conversation = await Conversation.findOne({ directKey: key });
    let created = false;
    if (!conversation) {
      try {
        conversation = await Conversation.create({
          participants: [req.user._id, otherUser._id],
          directKey: key
        });
        created = true;
      } catch (error) {
        if (error.code !== 11000) throw error;
        conversation = await Conversation.findOne({ directKey: key });
      }
    }
    await conversation.populate("participants", "_id name email avatar bio isOnline lastSeen");
    return res.status(created ? 201 : 200).json({ success: true, conversation });
  } catch (error) { next(error); }
}

export async function listMessages(req, res, next) {
  try {
    const { conversationId } = req.params;
    if (!isValidId(conversationId)) return res.status(400).json({ success: false, message: "Invalid conversation ID." });
    const conversation = await Conversation.findOne({ _id: conversationId, participants: req.user._id }).select("_id");
    if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found." });

    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 30, 1), 100);
    const filter = { conversation: conversationId };
    if (req.query.before && !Number.isNaN(Date.parse(req.query.before))) {
      filter.createdAt = { $lt: new Date(req.query.before) };
    }
    const docs = await Message.find(filter)
      .sort({ createdAt: -1 }).limit(limit + 1)
      .populate("sender", "_id name avatar").lean();
    const hasMore = docs.length > limit;
    const messages = docs.slice(0, limit).reverse();
    return res.json({ success: true, messages, hasMore });
  } catch (error) { next(error); }
}

export async function markConversationRead(req, res, next) {
  try {
    const { conversationId } = req.params;
    if (!isValidId(conversationId)) return res.status(400).json({ success: false, message: "Invalid conversation ID." });
    const conversation = await Conversation.findOne({ _id: conversationId, participants: req.user._id }).select("_id");
    if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found." });
    const result = await Message.updateMany(
      { conversation: conversationId, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    req.app.get("io")?.to(`conversation:${conversationId}`).emit("messages:read", { conversationId, userId: String(req.user._id) });
    return res.json({ success: true, updated: result.modifiedCount });
  } catch (error) { next(error); }
}

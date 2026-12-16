import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

function readCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const item = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(name + "="));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : null;
}

function isValidId(value) {
  return mongoose.Types.ObjectId.isValid(value);
}

export function setupSocket(io) {
  io.use(async (socket, next) => {
    try {
      const bearer = socket.handshake.auth?.token;
      const token = bearer || readCookie(socket.handshake.headers.cookie, "token");
      if (!token) return next(new Error("Authentication required."));
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.userId).select("_id name");
      if (!user) return next(new Error("Account not found."));
      socket.data.userId = String(user._id);
      socket.data.userName = user.name;
      return next();
    } catch {
      return next(new Error("Invalid or expired session."));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.userId;
    const userRoom = `user:${userId}`;
    socket.join(userRoom);
    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: null });
    socket.broadcast.emit("presence:update", { userId, isOnline: true, lastSeen: null });

    socket.on("conversation:join", async (payload = {}, acknowledge = () => {}) => {
      try {
        if (!isValidId(payload.conversationId)) {
          return acknowledge({ success: false, message: "Invalid conversation ID." });
        }
        const conversation = await Conversation.findOne({
          _id: payload.conversationId,
          participants: userId
        }).select("_id");
        if (!conversation) return acknowledge({ success: false, message: "Conversation not found." });
        socket.join(`conversation:${conversation._id}`);
        return acknowledge({ success: true });
      } catch {
        return acknowledge({ success: false, message: "Unable to join conversation." });
      }
    });

    socket.on("message:send", async (payload = {}, acknowledge = () => {}) => {
      try {
        if (!isValidId(payload.conversationId)) {
          return acknowledge({ success: false, message: "Invalid conversation ID." });
        }
        const text = String(payload.text || "").trim();
        if (!text || text.length > 5000) {
          return acknowledge({ success: false, message: "Message must contain 1–5000 characters." });
        }
        const conversation = await Conversation.findOne({
          _id: payload.conversationId,
          participants: userId
        });
        if (!conversation) return acknowledge({ success: false, message: "Conversation not found." });

        const message = await Message.create({
          conversation: conversation._id,
          sender: userId,
          text,
          messageType: "text",
          readBy: [userId]
        });
        conversation.lastMessage = message._id;
        conversation.lastActivityAt = message.createdAt;
        await conversation.save();
        await message.populate("sender", "_id name avatar");
        const data = message.toObject();
        io.to(`conversation:${conversation._id}`).emit("message:new", data);
        return acknowledge({ success: true, message: data });
      } catch (error) {
        console.error("Socket message error:", error.message);
        return acknowledge({ success: false, message: "Message could not be sent." });
      }
    });

    const updateTyping = async (payload, isTyping) => {
      try {
        if (!isValidId(payload?.conversationId)) return;
        const conversation = await Conversation.findOne({
          _id: payload.conversationId,
          participants: userId
        }).select("_id");
        if (conversation) {
          socket.to(`conversation:${conversation._id}`).emit("typing:update", {
            conversationId: String(conversation._id),
            userId,
            isTyping
          });
        }
      } catch (error) {
        console.error("Socket typing error:", error.message);
      }
    };
    socket.on("typing:start", (payload = {}) => updateTyping(payload, true));
    socket.on("typing:stop", (payload = {}) => updateTyping(payload, false));

    socket.on("disconnect", async () => {
      try {
        const remaining = await io.in(userRoom).fetchSockets();
        if (remaining.length === 0) {
          const lastSeen = new Date();
          await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
          io.emit("presence:update", { userId, isOnline: false, lastSeen });
        }
      } catch (error) {
        console.error("Socket disconnect cleanup error:", error.message);
      }
    });
  });
}

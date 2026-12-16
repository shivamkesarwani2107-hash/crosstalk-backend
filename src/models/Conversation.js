import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
  directKey: { type: String, unique: true, sparse: true },
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
  lastActivityAt: { type: Date, default: Date.now }
}, { timestamps: true });

conversationSchema.index({ participants:  1 });
conversationSchema.index({ lastActivityAt: -1 });

export default mongoose.model("Conversation", conversationSchema);

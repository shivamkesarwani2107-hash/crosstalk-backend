import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password: { type: String, required: true, select: false },
  avatar: { type: String, default: "" },
  bio: { type: String, maxlength: 160, default: "" },
  isOnline: { type: Boolean, default: false },
  lastSeen: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model("User", userSchema);

import User from "../models/User.js";

export async function searchUsers(req, res, next) {
  try {
    const query = String(req.query.q || "").trim();
    if (query.length < 2) return res.json({ success: true, users: [] });
    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { name: { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
        { email: { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }
      ]
    }).select("_id name email avatar bio isOnline lastSeen").limit(20).lean();
    return res.json({ success: true, users });
  } catch (error) { next(error); }
}

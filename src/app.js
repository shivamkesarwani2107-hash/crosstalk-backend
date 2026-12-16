import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by the CrossTalk API CORS policy."));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ success: true, message: "CrossTalk API is healthy." }));
app.use("/api", authRoutes);
app.use("/api", chatRoutes);
app.use((_req, res) => res.status(404).json({ success: false, message: "API endpoint not found." }));
app.use((error, _req, res, _next) => {
  console.error("API error:", error.message);
  const status = error.status || 500;
  res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal server error." : error.message
  });
});

export default app;

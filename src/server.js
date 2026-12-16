import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, "../.env") });

// Environment must be loaded before modules that read configuration.
const [
  { default: app },
  { default: connectDB },
  { setupSocket }
] = await Promise.all([
  import("./app.js"),
  import("./config/db.js"),
  import("./socket/setupSocket.js")
]);
const { createServer } = await import("node:http");
const { Server } = await import("socket.io");

const httpServer = createServer(app);
const origins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

const io = new Server(httpServer, {
  cors: { origin: origins, credentials: true, methods: ["GET", "POST"] }
});
setupSocket(io);
app.set("io", io);

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing from the backend root .env file");
    await connectDB();
    httpServer.listen(PORT, () => console.log(`CrossTalk API listening on port ${PORT}`));
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

start();
export { io };

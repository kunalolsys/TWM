import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import { env } from "./config/env.js";
import { connectDb } from "./config/db.js";
import apiRoutes from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { sendFileResponse } from "./utils/fileDownload.js";

process.on("unhandledRejection", (reason) => {
  console.error("[Unhandled Rejection]:", reason?.message || reason);
});

process.on("uncaughtException", (err) => {
  console.error("[Uncaught Exception]:", err?.message || err);
});

const app = express();
const AVATAR_DIR = path.resolve("uploads/avatars");

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
const allowedOrigins = String(env.clientUrl || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Postman / curl (no origin) ya .env mein listed origin
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Dev mode: LAN IPs on port 5173 allow karein
      if (
        env.nodeEnv !== "production" &&
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.\d+\.\d+\.\d+):5173$/.test(
          origin,
        )
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }),
);app.use(cookieParser());
app.use(express.json({ limit: "5mb" }));
app.use(rateLimit({ windowMs: 60_000, max: 300 }));

app.get("/health", (_req, res) =>
  res.json({
    ok: true,
    service: "himaira-erp-api",
    dbName: env.dbName,
  }),
);

app.get("/api/users/avatar/:filename", (req, res) => {
  sendFileResponse(res, {
    dir: AVATAR_DIR,
    filename: req.params.filename,
    download: req.query.download === "true",
  });
});

app.use("/api", apiRoutes);
app.use(errorHandler);

if (!env.dbName) {
  console.error("[DB ERROR] DB_NAME is missing in .env. Refusing to start.");
  process.exit(1);
}

await connectDb();

app.listen(env.port, () =>
  console.log(`HIMAIRA API running on http://localhost:${env.port}`),
);

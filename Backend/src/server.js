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

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "5mb" }));
app.use(rateLimit({ windowMs: 60_000, max: 300 }));

app.get("/health", (_req, res) =>
  res.json({
    ok: true,
    service: "himaira-erp-api-v5",
    useMediator: env.useMediator,
    queryTarget: env.queryMediatorTarget,
  }),
);

// Public avatar route — before /api so auth middleware doesn't block <img>
app.get("/api/users/avatar/:filename", (req, res) => {
  sendFileResponse(res, {
    dir: AVATAR_DIR,
    filename: req.params.filename,
    download: req.query.download === "true",
  });
});

app.use("/api", apiRoutes);
app.use(errorHandler);

// Connect local Mongoose whenever MongoDB is active (needed by auth/rbac controllers)
if (!env.useMediator || env.queryMediatorTarget === "mongodb") {
  await connectDb();
} else {
  console.log(
    `[DB] Skipping local MongoDB connect (mediator target is ${env.queryMediatorTarget})`,
  );
}

app.listen(env.port, () =>
  console.log(`HIMAIRA API v5 running on http://localhost:${env.port}`),
);

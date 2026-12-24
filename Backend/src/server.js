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
import {
  inspectSchemaViaMediator,
  syncProjectSchemasToMediator,
} from "./services/mediatorQueryService.js";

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

// =========================================================================
// Strict DB Verification & Conditional Auto-Schema Sync
// Rule: Database MUST exist manually; sync tables/collections ONLY if found
// =========================================================================
const target = env.queryMediatorTarget; // "mongodb" | "mysql"
const activeDbName =
  target === "mysql" || target === "sql"
    ? String(env.mysqlDb || "").trim()
    : String(env.mongoDbName || "").trim();

if (!activeDbName) {
  console.error(
    `[DB ERROR] Database name is missing in .env for target '${target}'. Refusing to start or auto-create DB.`,
  );
  process.exit(1);
}

// 1. Local Mongoose connect (only when MongoDB is active)
if (!env.useMediator || target === "mongodb") {
  await connectDb();
} else {
  console.log(
    `[DB] Skipping local MongoDB connect (mediator target is ${target})`,
  );
}

// 2. If Mediator is enabled: check if DB exists first, then sync ONLY if found
if (env.useMediator) {
  try {
    // Verify DB exists via Mediator (returns 404 DB_NOT_FOUND if missing)
    await inspectSchemaViaMediator(target);
    console.log(
      `[DB] Verified existing ${target} database via Mediator: '${activeDbName}'`,
    );

    // DB exists -> now safely auto-sync missing tables/columns/collections
    const syncRes = await syncProjectSchemasToMediator(target);
    const count = Object.keys(syncRes?.report || {}).length;
    console.log(
      `[Schema Sync] Synced ${count} tables/collections in '${activeDbName}' (${target})`,
    );
  } catch (err) {
    console.error(
      `[Schema Sync SKIPPED] Database '${activeDbName}' (${target}) not found or Mediator unavailable: ${err.message}`,
    );
    console.error(
      `[Action Required] Make sure Mediator is running on port 4000 and '${activeDbName}' DB is created manually in ${target}.`,
    );
    process.exit(1);
  }
}

app.listen(env.port, () =>
  console.log(`HIMAIRA API v5 running on http://localhost:${env.port}`),
);

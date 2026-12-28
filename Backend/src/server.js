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
import { mediator } from "./services/mediatorClient.js";

// Project Models for auto table/collection sync
import { User } from "./models/User.js";
import { Role } from "./models/Role.js";
import { Location } from "./models/Location.js";
import { Term } from "./models/Term.js";
import { ExpenseHead } from "./models/ExpenseHead.js";
import { TablePreference } from "./models/TablePreference.js";
import { ManualBill } from "./models/ManualBill.js";
import { TailoringOrder } from "./models/TailoringOrder.js";
import { AlterationOrder } from "./models/AlterationOrder.js";
import { GatePass } from "./models/GatePass.js";
import { ReturnArticle } from "./models/ReturnArticle.js";
import { ReconciliationRow } from "./models/ReconciliationRow.js";

const PROJECT_MODELS = [
  User,
  Role,
  Location,
  Term,
  ExpenseHead,
  TablePreference,
  ManualBill,
  TailoringOrder,
  AlterationOrder,
  GatePass,
  ReturnArticle,
  ReconciliationRow,
];

process.on("unhandledRejection", (reason) => {
  console.error("[Unhandled Rejection]:", reason?.message || reason);
});

process.on("uncaughtException", (err) => {
  console.error("[Uncaught Exception]:", err?.message || err);
});

const app = express();
const AVATAR_DIR = path.resolve("uploads/avatars");

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "5mb" }));
app.use(rateLimit({ windowMs: 60_000, max: 300 }));

app.get("/health", (_req, res) =>
  res.json({
    ok: true,
    service: "himaira-erp-api-v6",
    useMediator: env.useMediator,
    dbTarget: env.dbTarget,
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
  console.error(
    `[DB ERROR] DB_NAME is missing in .env for target '${env.dbTarget}'. Refusing to start.`,
  );
  process.exit(1);
}

const isMongoTarget =
  String(env.dbTarget || "").toLowerCase() === "mongodb" ||
  String(env.dbTarget || "").toLowerCase() === "mongo";

// Local Mongoose connect only when MongoDB is the active target
if (isMongoTarget) {
  await connectDb();
} else {
  console.log(
    `[DB] Skipping local MongoDB connect (DB_TARGET is '${env.dbTarget}')`,
  );
}

// Verify DB via Mediator v6 & auto-sync tables/collections (fail-safe fallback if offline)
if (env.useMediator) {
  try {
    await mediator.inspect();
    console.log(
      `[DB] Verified existing ${env.dbTarget} database via Mediator v6: '${env.dbName}'`,
    );

    const syncRes = await mediator.syncMongooseModels(PROJECT_MODELS);
    const count = Object.keys(syncRes?.report || {}).length;
    console.log(
      `[Schema Sync] Synced ${count} tables/collections in '${env.dbName}' (${env.dbTarget})`,
    );
  } catch (err) {
    console.warn(`[MEDIATOR OFFLINE] ${err.message}`);
    console.warn(
      `[FALLBACK] Continuing directly on .env DB_TARGET='${env.dbTarget}' ('${env.dbName}')`,
    );
  }
} else {
  console.log(
    `[DB] USE_MEDIATOR=false — running directly on '${env.dbTarget}' ('${env.dbName}')`,
  );
}

app.listen(env.port, () =>
  console.log(`HIMAIRA API v6 running on http://localhost:${env.port}`),
);

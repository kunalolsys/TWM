import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { connectDb } from "./config/db.js";
import apiRoutes from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "5mb" }));
app.use(rateLimit({ windowMs: 60_000, max: 300 }));

app.get("/health", (_req, res) =>
  res.json({
    ok: true,
    service: "himaira-erp-api-v5",
    queryEngine: env.queryEngine,
    queryTarget: env.queryMediatorTarget,
  }),
);
app.use("/api", apiRoutes);
app.use(errorHandler);

await connectDb();
app.listen(env.port, () =>
  console.log(`HIMAIRA API v5 running on http://localhost:${env.port}`),
);

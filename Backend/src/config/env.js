import "dotenv/config";

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "dev_access_secret",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev_refresh_secret",

  // Centralized Universal Mediator Config
  useMediator:
    String(process.env.USE_MEDIATOR || "true").toLowerCase().trim() === "true",
  mediatorUrl: String(process.env.MEDIATOR_URL || "http://localhost:4000")
    .trim()
    .replace(/\/$/, ""),
  mediatorApiKey: String(process.env.MEDIATOR_API_KEY || "").trim(),
  mediatorTimeoutMs: Number(process.env.MEDIATOR_TIMEOUT_MS || 8000),
  mediatorRetryCooldownMs: Number(
    process.env.MEDIATOR_RETRY_COOLDOWN_MS || 30000,
  ),

  // Dynamic DB Switch (mongodb | mysql)
  dbTarget: String(process.env.DB_TARGET || "mongodb").toLowerCase().trim(),
  dbName: String(process.env.DB_NAME || "himaira_erp").trim(),

  // MySQL Config
  dbHost: process.env.DB_HOST || "127.0.0.1",
  dbPort: Number(process.env.DB_PORT || 3307),
  dbUser: process.env.DB_USER || "root",
  dbPassword: process.env.DB_PASSWORD || "",

  // MongoDB Config
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017",
};

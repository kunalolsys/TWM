export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "dev_access_secret",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev_refresh_secret",

  // MongoDB config
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017",
  mongoDbName: process.env.MONGO_DB_NAME || "himaira_erp",

  // MySQL config
  mysqlHost: process.env.MYSQL_HOST || "127.0.0.1",
  mysqlPort: Number(process.env.MYSQL_PORT || 3307),
  mysqlUser: process.env.MYSQL_USER || "root",
  mysqlPassword: process.env.MYSQL_PASSWORD || "",
  mysqlDb: process.env.MYSQL_DB || "himaira_erp",

  // Mediator config
  useMediator:
    String(process.env.USE_MEDIATOR || "false").toLowerCase() === "true",
  queryMediatorMode: (
    process.env.QUERY_MEDIATOR_MODE || "execute"
  ).toLowerCase(),
  queryMediatorUrl:
    process.env.QUERY_MEDIATOR_URL || "http://localhost:4000/mediate",
  queryMediatorExecuteUrl:
    process.env.QUERY_MEDIATOR_EXECUTE_URL || "http://localhost:4000/execute",
  queryMediatorPolicyUrl:
    process.env.QUERY_MEDIATOR_POLICY_URL || "http://localhost:4000/policy",
  queryMediatorInspectSchemaUrl:
    process.env.QUERY_MEDIATOR_INSPECT_SCHEMA_URL ||
    "http://localhost:4000/inspect-schema",
  queryMediatorSyncSchemaUrl:
    process.env.QUERY_MEDIATOR_SYNC_SCHEMA_URL ||
    "http://localhost:4000/sync-schema",
  queryMediatorSyncBetweenDbsUrl:
    process.env.QUERY_MEDIATOR_SYNC_BETWEEN_DBS_URL ||
    "http://localhost:4000/sync-between-dbs",
  queryMediatorTarget: (
    process.env.QUERY_MEDIATOR_TARGET || "mongodb"
  ).toLowerCase(),
  queryMediatorVerifyEnv:
    String(process.env.QUERY_MEDIATOR_VERIFY_ENV || "true").toLowerCase() ===
    "true",
  queryMediatorTimeoutMs: Number(process.env.QUERY_MEDIATOR_TIMEOUT_MS || 8000),
  queryMediatorApiKey: process.env.QUERY_MEDIATOR_API_KEY || "",
};

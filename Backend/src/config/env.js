export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/twm",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "dev_access_secret",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev_refresh_secret",
  useMediator:
    String(process.env.USE_MEDIATOR || "false").toLowerCase() === "true",
  queryMediatorUrl:
    process.env.QUERY_MEDIATOR_URL || "http://localhost:4000/mediate",
  queryMediatorPolicyUrl:
    process.env.QUERY_MEDIATOR_POLICY_URL || "http://localhost:4000/policy",
  queryMediatorTarget: (
    process.env.QUERY_MEDIATOR_TARGET || "mongodb"
  ).toLowerCase(),
  queryMediatorVerifyEnv:
    String(process.env.QUERY_MEDIATOR_VERIFY_ENV || "true").toLowerCase() ===
    "true",
  queryMediatorTimeoutMs: Number(process.env.QUERY_MEDIATOR_TIMEOUT_MS || 5000),
  queryMediatorApiKey: process.env.QUERY_MEDIATOR_API_KEY || "",
};

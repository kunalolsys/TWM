import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDb() {
  mongoose.set("strictQuery", true);

  const dbName = String(env.mongoDbName || "").trim();
  if (!dbName) {
    throw new Error(
      "MONGO_DB_NAME is missing in .env — refusing to fall back to default 'test' database",
    );
  }

  await mongoose.connect(env.mongoUri, {
    dbName,
    autoIndex: false, // Startup par empty collections/DB auto-create nahi hoga
    autoCreate: false,
  });

  // Verify DB already exists on MongoDB server
  const admin = mongoose.connection.db.admin();
  const { databases } = await admin.listDatabases();
  const exists = databases.some((d) => d.name === dbName);

  if (!exists) {
    await mongoose.disconnect();
    throw new Error(
      `[DB ERROR] Database '${dbName}' does not exist in MongoDB! Auto-creation is disabled.`,
    );
  }

  console.log(`[DB] Connected to existing MongoDB database: ${dbName}`);
  return mongoose.connection;
}

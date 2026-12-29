import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDb() {
  mongoose.set("strictQuery", true);

  const dbName = String(env.dbName || "").trim();
  if (!dbName) {
    throw new Error(
      "DB_NAME is missing in .env — refusing to fall back to default 'test' database",
    );
  }

  await mongoose.connect(env.mongoUri, {
    dbName,
    autoIndex: true,
    autoCreate: true,
  });

  console.log(`[DB] Connected to MongoDB database: ${dbName}`);
  return mongoose.connection;
}

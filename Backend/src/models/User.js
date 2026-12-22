import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["superadmin", "admin", "report", "staff"],
      default: "staff",
      index: true,
    },
    permissions: [{ type: String }],
    locations: [{ type: ObjectId, ref: "Location" }],
    headUserId: { type: ObjectId, ref: "User", default: null },
    employeeCode: { type: String, default: "" },
    mobile: { type: String, default: "" },
    accountantLevel: { type: String, default: "" },
    avatarUrl: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Active", "Blocked"],
      default: "Active",
      index: true,
    },
    refreshTokenHash: { type: String, default: "" },
    lastLoginAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

userSchema.index({ isDeleted: 1, role: 1, status: 1, createdAt: -1 });

export const User = mongoose.model("User", userSchema);

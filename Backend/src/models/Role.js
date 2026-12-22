import mongoose from "mongoose";
import { modulePermissionSchema } from "../schemas/permissionMatrixSchema.js";

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    label: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    isSystem: { type: Boolean, default: false },
    permissions: { type: [modulePermissionSchema], default: [] },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

export const Role = mongoose.model("Role", roleSchema);

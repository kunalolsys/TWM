import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, default: "" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
    addressHtml: { type: String, default: "" },
    cinNo: { type: String, default: "" },
    gstin: { type: String, default: "" },
    serialNo: { type: String, default: "" },
    relations: { type: String, default: "" },
    parentId: { type: ObjectId, ref: "Location", default: null },
    sortOrder: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
locationSchema.index({ isActive: 1, sortOrder: 1 });
locationSchema.index({ code: 1, gstin: 1 });
export const Location = mongoose.model("Location", locationSchema);

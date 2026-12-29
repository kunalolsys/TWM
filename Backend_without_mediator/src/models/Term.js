import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const termSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      enum: ["item", "send_to", "gate_pass_item"],
      default: "item",
      index: true,
    },
    locationId: { type: ObjectId, ref: "Location", default: null },
    name: { type: String, required: true, trim: true },
    relations: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
termSchema.index({ kind: 1, isActive: 1, name: 1 });
export const Term = mongoose.model("Term", termSchema);

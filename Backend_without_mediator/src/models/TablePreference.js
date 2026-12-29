import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const tablePreferenceSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    tableKey: { type: String, required: true },
    columnOrder: [{ type: String }],
    pinnedColumns: { type: Map, of: String, default: {} },
    hiddenColumns: [{ type: String }],
  },
  { timestamps: true },
);
tablePreferenceSchema.index({ userId: 1, tableKey: 1 }, { unique: true });
export const TablePreference = mongoose.model(
  "TablePreference",
  tablePreferenceSchema,
);

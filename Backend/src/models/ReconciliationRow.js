import mongoose from "mongoose";
const reconciliationRowSchema = new mongoose.Schema(
  {
    ginesysNumber: { type: String, index: true },
    ginesysDate: Date,
    invoiceNo: { type: String, index: true },
    orderId: String,
    phone: { type: String, index: true },
    location: String,
    division: String,
    section: String,
    brand: String,
    lot: String,
    size: String,
    barcode: String,
    qty: Number,
    mrp: Number,
    disc: Number,
    type: String,
    price: Number,
    person: String,
    source: String,
  },
  { timestamps: true },
);
reconciliationRowSchema.index({ invoiceNo: 1, orderId: 1, source: 1 });
export const ReconciliationRow = mongoose.model(
  "ReconciliationRow",
  reconciliationRowSchema,
);

import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const alterationOrderSchema = new mongoose.Schema(
  {
    alteringNo: { type: String, required: true, unique: true },
    locationId: { type: ObjectId, ref: "Location", required: false },
    invoiceNo: String,
    receiptNo: String,
    tailorName: String,
    customer: { name: String, phone: String, email: String, address: String },
    balanceAmount: { type: Number, default: 0 },
    measurementDetails: String,
    items: [
      {
        barcode: String,
        itemName: String,
        itemDesc: String,
        qty: Number,
        tailorName: String,
      },
    ],
    stage: {
      type: String,
      enum: ["booked", "altered", "delivery", "delivered"],
      default: "booked",
    },
    dates: { booking: Date, qc: Date, alterDelivery: Date, delivery: Date },
  },
  { timestamps: true },
);
alterationOrderSchema.index({ createdAt: -1 });
alterationOrderSchema.index({ "items.barcode": 1 });
alterationOrderSchema.index({ locationId: 1, stage: 1, createdAt: -1 });
alterationOrderSchema.index({ invoiceNo: 1, "customer.phone": 1 });
export const AlterationOrder = mongoose.model(
  "AlterationOrder",
  alterationOrderSchema,
);

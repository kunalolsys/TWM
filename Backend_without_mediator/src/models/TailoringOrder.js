import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const tailoringOrderSchema = new mongoose.Schema(
  {
    tailoringNo: { type: String, required: true, unique: true },
    locationId: { type: ObjectId, ref: "Location", required: false },
    possOrderNo: String,
    manualBillNo: String,
    tailorName: String,
    customer: { name: String, phone: String, email: String, address: String },
    type: { type: String, default: "Trial And Delivery" },
    balanceAmount: { type: Number, default: 0 },
    measurementDetails: String,
    items: [
      {
        possOrderNo: String,
        itemName: String,
        barcode: String,
        uniqueCode: String,
        qty: Number,
      },
    ],
    stage: {
      type: String,
      enum: [
        "booked",
        "sent_to_tailor",
        "received_from_tailor",
        "trial",
        "delivery",
        "delivered",
      ],
      default: "booked",
    },
    dates: {
      booking: Date,
      stitchingCompleted: Date,
      trial: Date,
      trialCompleted: Date,
      restitchingCompleted: Date,
      finishingCompleted: Date,
      delivery: Date,
      delivered: Date,
    },
  },
  { timestamps: true },
);
tailoringOrderSchema.index({ createdAt: -1 });
tailoringOrderSchema.index({ "items.barcode": 1 });
tailoringOrderSchema.index({ locationId: 1, stage: 1, createdAt: -1 });
tailoringOrderSchema.index({ "customer.phone": 1, manualBillNo: 1 });
export const TailoringOrder = mongoose.model(
  "TailoringOrder",
  tailoringOrderSchema,
);

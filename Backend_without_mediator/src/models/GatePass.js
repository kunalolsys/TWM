import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const gatePassSchema = new mongoose.Schema(
  {
    gatePassNo: { type: String, required: true, unique: true },
    locationId: { type: ObjectId, ref: "Location", required: false },
    sendTo: String,
    deliveryDate: Date,
    status: { type: String, default: "Dispatched" },
    items: [
      { barcode: String, itemName: String, itemDesc: String, quantity: Number },
    ],
  },
  { timestamps: true },
);
gatePassSchema.index({ createdAt: -1 });
gatePassSchema.index({ "items.barcode": 1 });
gatePassSchema.index({ locationId: 1, createdAt: -1 });
gatePassSchema.index({ sendTo: 1, status: 1 });
export const GatePass = mongoose.model("GatePass", gatePassSchema);

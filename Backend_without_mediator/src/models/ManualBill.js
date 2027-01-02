import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const manualBillSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    locationId: { type: ObjectId, ref: "Location", required: false },
    customer: { name: String, phone: String, email: String },
    items: [
      {
        barcode: String,
        division: String,
        section: String,
        subSection: String,
        brand: String,
        lotNo: String,
        size: String,
        mrp: Number,
        qty: Number,
        discountType: String,
        discount: Number,
        salePrice: Number,
        salesPerson: String,
        issue: String,
        remark: String,
      },
    ],
    advanceAmount: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    netAmount: { type: Number, required: true },
    paymentMode: { type: String, required: true },
    cashierId: { type: String, required: true },
    issueByHO: { type: Boolean, default: false },
    ginesysInvoiceNo: { type: String, default: "" },
    ginesysInvoiceDate: { type: Date, default: null },
    status: { type: String, default: "Pending" },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true },
);
manualBillSchema.index({ createdAt: -1 });
manualBillSchema.index({ "items.barcode": 1 });
manualBillSchema.index({ locationId: 1, createdAt: -1 });
manualBillSchema.index({ "customer.phone": 1, ginesysInvoiceNo: 1 });
manualBillSchema.index({ status: 1, issueByHO: 1 });
export const ManualBill = mongoose.model("ManualBill", manualBillSchema);

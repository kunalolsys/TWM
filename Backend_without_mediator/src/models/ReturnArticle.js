import mongoose from "mongoose";

const returnArticleSchema = new mongoose.Schema(
  {
    returnNo: {
      type: String,
      trim: true,
      index: true,
    },
    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Location",
      default: null,
      index: true,
    },
    barcode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    returnDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    reason: {
      type: String,
      enum: [
        "Customer Return",
        "Size Issue",
        "Defect",
        "Damaged",
        "Exchange",
        "Unsold",
        "Other",
      ],
      default: "Customer Return",
      trim: true,
    },
    condition: {
      type: String,
      enum: ["resellable", "damaged"],
      default: "resellable",
    },
    status: {
      type: String,
      enum: ["pending", "verified", "restocked", "rejected"],
      default: "pending",
      index: true,
    },
    remark: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    scannedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

// Fast lookup for same-day duplicate barcode checks
returnArticleSchema.index({ barcode: 1, locationId: 1, returnDate: -1 });

export const ReturnArticle = mongoose.model(
  "ReturnArticle",
  returnArticleSchema,
);

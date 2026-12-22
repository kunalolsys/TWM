import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const returnArticleSchema = new mongoose.Schema(
  {
    locationId: { type: ObjectId, ref: "Location", required: true },
    barcode: { type: String, required: true, index: true },
    quantity: { type: Number, required: true },
    returnDate: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
returnArticleSchema.index({ locationId: 1, returnDate: -1 });
export const ReturnArticle = mongoose.model(
  "ReturnArticle",
  returnArticleSchema,
);

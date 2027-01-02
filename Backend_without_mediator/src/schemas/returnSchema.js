import { z } from "zod";

const RETURN_REASONS = [
  "Customer Return",
  "Size Issue",
  "Defect",
  "Damaged",
  "Exchange",
  "Unsold",
  "Other",
];

const RETURN_CONDITIONS = ["resellable", "damaged"];
const RETURN_STATUSES = ["pending", "verified", "restocked", "rejected"];

export const scanReturnSchema = z.object({
  barcode: z
    .string()
    .trim()
    .min(2, "Barcode must be at least 2 characters")
    .max(60, "Barcode is too long")
    .transform((v) => v.toUpperCase()),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10000, "Quantity is too large"),
  returnDate: z.string().optional(),
  locationId: z.string().optional().nullable(),
  reason: z.enum(RETURN_REASONS).optional().default("Customer Return"),
  condition: z.enum(RETURN_CONDITIONS).optional().default("resellable"),
  remark: z.string().trim().max(300).optional().default(""),
});

export const updateReturnSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(10000).optional(),
  returnDate: z.string().optional(),
  reason: z.enum(RETURN_REASONS).optional(),
  condition: z.enum(RETURN_CONDITIONS).optional(),
  status: z.enum(RETURN_STATUSES).optional(),
  remark: z.string().trim().max(300).optional(),
});

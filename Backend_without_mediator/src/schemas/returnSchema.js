import { z } from "zod";
export const scanReturnSchema = z.object({
  locationId: z.string().optional(),
  barcode: z.string().min(1),
  quantity: z.number().int().positive().optional(),
  returnDate: z.string().optional(),
});
export const updateReturnSchema = scanReturnSchema.partial();

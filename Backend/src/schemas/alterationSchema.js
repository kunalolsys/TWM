import { z } from "zod";
export const createAlterationSchema = z.object({
  alteringNo: z.string().min(1),
  locationId: z.string().optional(),
  invoiceNo: z.string().optional(),
  receiptNo: z.string().optional(),
  tailorName: z.string().optional(),
  customer: z
    .object({
      name: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      address: z.string().optional(),
    })
    .optional(),
  balanceAmount: z.number().optional(),
  measurementDetails: z.string().optional(),
  items: z.array(z.any()).optional(),
  stage: z.enum(["booked", "altered", "delivery", "delivered"]).optional(),
});
export const updateAlterationSchema = createAlterationSchema.partial();
export const updateAlterationStageSchema = z.object({
  stage: z.enum(["booked", "altered", "delivery", "delivered"]),
});

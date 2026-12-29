import { z } from "zod";
export const createManualBillSchema = z.object({
  orderId: z.string().min(1),
  locationId: z.string().optional(),
  customer: z
    .object({
      name: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
    })
    .optional(),
  items: z.array(z.any()).min(1),
  advanceAmount: z.number().optional(),
  paidAmount: z.number().optional(),
  paymentMode: z.string().min(1),
  cashierId: z.string().min(1),
  issueByHO: z.boolean().optional(),
  ginesysInvoiceNo: z.string().optional(),
  ginesysInvoiceDate: z.string().nullable().optional(),
  status: z.string().optional(),
});
export const updateManualBillSchema = createManualBillSchema.partial();

import { z } from "zod";
export const createTailoringSchema = z.object({
  tailoringNo: z.string().min(1),
  locationId: z.string().optional(),
  possOrderNo: z.string().optional(),
  manualBillNo: z.string().optional(),
  tailorName: z.string().optional(),
  customer: z
    .object({
      name: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      address: z.string().optional(),
    })
    .optional(),
  type: z.string().optional(),
  balanceAmount: z.number().optional(),
  measurementDetails: z.string().optional(),
  items: z.array(z.any()).optional(),
  stage: z
    .enum([
      "booked",
      "sent_to_tailor",
      "received_from_tailor",
      "trial",
      "delivery",
      "delivered",
    ])
    .optional(),
});
export const updateTailoringSchema = createTailoringSchema.partial();
export const updateTailoringStageSchema = z.object({
  stage: z.enum([
    "booked",
    "sent_to_tailor",
    "received_from_tailor",
    "trial",
    "delivery",
    "delivered",
  ]),
});

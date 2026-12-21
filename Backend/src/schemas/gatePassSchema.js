import { z } from "zod";
export const createGatePassSchema = z.object({
  gatePassNo: z.string().min(1),
  locationId: z.string().optional(),
  sendTo: z.string().optional(),
  deliveryDate: z.string().optional(),
  status: z.string().optional(),
  items: z.array(z.any()).optional(),
});
export const updateGatePassSchema = createGatePassSchema.partial();

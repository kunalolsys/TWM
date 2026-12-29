import { z } from "zod";
export const createTermSchema = z.object({
  kind: z.enum(["item", "send_to", "gate_pass_item"]).default("item"),
  locationId: z.string().nullable().optional(),
  name: z.string().min(1),
  relations: z.string().optional(),
  isActive: z.boolean().optional(),
});
export const updateTermSchema = createTermSchema.partial();

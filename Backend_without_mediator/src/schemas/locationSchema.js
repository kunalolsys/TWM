import { z } from "zod";
export const createLocationSchema = z.object({
  name: z.string().min(1),
  code: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  addressHtml: z.string().optional(),
  cinNo: z.string().optional(),
  gstin: z.string().optional(),
  serialNo: z.string().optional(),
  relations: z.string().optional(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().optional(),
  isActive: z.boolean().optional(),
});
export const updateLocationSchema = createLocationSchema.partial();
export const reorderLocationsSchema = z.object({
  items: z.array(
    z.object({ id: z.string(), parentId: z.string().nullable().optional() }),
  ),
});

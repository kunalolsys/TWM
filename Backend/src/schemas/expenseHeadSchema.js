import { z } from "zod";
export const createExpenseHeadSchema = z.object({
  name: z.string().min(1),
  code: z.string().optional(),
  isActive: z.boolean().optional(),
});
export const updateExpenseHeadSchema = createExpenseHeadSchema.partial();

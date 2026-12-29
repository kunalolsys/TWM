import { z } from "zod";
export const importReconciliationSchema = z.object({
  rows: z.array(z.record(z.any())).min(1),
});
export const updateReconciliationSchema = z.record(z.any());

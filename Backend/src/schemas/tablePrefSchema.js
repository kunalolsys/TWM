import { z } from "zod";
export const tablePrefSchema = z.object({
  columnOrder: z.array(z.string()).optional(),
  pinnedColumns: z.record(z.string()).optional(),
  hiddenColumns: z.array(z.string()).optional(),
});

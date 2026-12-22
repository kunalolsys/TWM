import { z } from "zod";

export const tablePrefSchema = z.object({
  columnOrder: z.array(z.string()).optional().default([]),
  pinnedColumns: z
    .record(z.string(), z.enum(["left", "right"]))
    .optional()
    .default({}),
  hiddenColumns: z.array(z.string()).optional().default([]),
});

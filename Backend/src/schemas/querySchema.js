import { z } from "zod";
export const executeQuerySchema = z.object({
  resource: z.enum([
    "users", "locations", "terms", "expense-heads", "table-prefs",
    "manual-bills", "tailoring", "alterations", "gate-passes", "returns", "compare-bills",
  ]),
  action: z.enum(["list", "get", "count", "distinct", "create", "update", "delete", "insertMany"]).default("list"),
  id: z.string().optional(),
  doc: z.record(z.any()).optional(),
  docs: z.array(z.record(z.any())).optional(),
  search: z.string().optional(),
  filters: z.record(z.any()).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  sortField: z.string().optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
  page: z.number().int().positive().optional(),
  limit: z.number().int().positive().max(500).optional(),
  engine: z.enum(["mongoose", "mediator-local", "mediator"]).optional(),
  target: z.enum(["mongodb", "sql", "rest"]).optional(),
  mediatorPayload: z.record(z.any()).optional(),
});

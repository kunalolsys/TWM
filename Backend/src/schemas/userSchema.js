import { z } from "zod";
export const createUserSchema = z.object({
  username: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6).optional(),
  role: z.enum(["superadmin", "admin", "report", "staff"]).default("staff"),
  permissions: z.array(z.string()).optional(),
  locations: z.array(z.string()).optional(),
  headUserId: z.string().nullable().optional(),
  employeeCode: z.string().optional(),
  mobile: z.string().optional(),
  accountantLevel: z.string().optional(),
  avatarUrl: z.string().optional(),
  status: z.enum(["Active", "Blocked"]).optional(),
});
export const updateUserSchema = createUserSchema.partial();

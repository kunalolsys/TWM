import { z } from "zod";

const jsonArray = z.preprocess((val) => {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return val;
}, z.array(z.string()).default([]));

const jsonOverrideArray = z.preprocess(
  (val) => {
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (!trimmed) return [];
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return val;
  },
  z
    .array(
      z.object({
        module: z.string().trim().min(1).toLowerCase(),
        actions: z.object({
          read: z.boolean().optional(),
          create: z.boolean().optional(),
          update: z.boolean().optional(),
          delete: z.boolean().optional(),
          import: z.boolean().optional(),
          export: z.boolean().optional(),
        }),
      }),
    )
    .default([]),
);

const emptyToNull = z.preprocess(
  (val) => (val === "" || val === "null" || val === "undefined" ? null : val),
  z.string().nullable().optional(),
);

export const createUserSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .optional(),
  role: z.string().trim().min(1, "Role ID is required"), // Role collection _id
  status: z.enum(["Active", "Blocked"]).default("Active"),
  permissionOverrides: jsonOverrideArray,
  locations: jsonArray,
  headUserId: emptyToNull,
  employeeCode: z.string().trim().optional().default(""),
  mobile: z.string().trim().optional().default(""),
  accountantLevel: z.string().trim().optional().default(""),
  avatarUrl: z.string().optional().default(""),
});

export const updateUserSchema = createUserSchema.partial();

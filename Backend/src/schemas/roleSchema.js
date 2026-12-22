import { z } from "zod";

const actionsSchema = z.object({
  read: z.boolean().optional().default(false),
  create: z.boolean().optional().default(false),
  update: z.boolean().optional().default(false),
  delete: z.boolean().optional().default(false),
  import: z.boolean().optional().default(false),
  export: z.boolean().optional().default(false),
});

const modulePermissionSchema = z.object({
  module: z.string().trim().min(1).toLowerCase(),
  actions: actionsSchema,
});

export const createRoleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .toLowerCase()
    .regex(/^[a-z0-9_-]+$/, "Use lowercase letters, numbers, _ or - only"),
  label: z.string().trim().min(2),
  description: z.string().optional().default(""),
  permissions: z.array(modulePermissionSchema).default([]),
});

export const updateRoleSchema = createRoleSchema.partial();

export const updateUserOverridesSchema = z.object({
  role: z.string().trim().min(1).optional(), // Role _id
  permissionOverrides: z.array(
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
  ),
});

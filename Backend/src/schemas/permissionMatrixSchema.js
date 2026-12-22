import mongoose from "mongoose";

export const ACTIONS = [
  "read",
  "create",
  "update",
  "delete",
  "import",
  "export",
];

export const actionsSchema = new mongoose.Schema(
  {
    read: { type: Boolean, default: false },
    create: { type: Boolean, default: false },
    update: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
    import: { type: Boolean, default: false },
    export: { type: Boolean, default: false },
  },
  { _id: false },
);

export const overrideActionsSchema = new mongoose.Schema(
  {
    // true = force allow, false = force deny, undefined = inherit from role
    read: { type: Boolean, default: undefined },
    create: { type: Boolean, default: undefined },
    update: { type: Boolean, default: undefined },
    delete: { type: Boolean, default: undefined },
    import: { type: Boolean, default: undefined },
    export: { type: Boolean, default: undefined },
  },
  { _id: false },
);

export const modulePermissionSchema = new mongoose.Schema(
  {
    module: { type: String, required: true, trim: true, lowercase: true },
    actions: { type: actionsSchema, default: () => ({}) },
  },
  { _id: false },
);

export const moduleOverrideSchema = new mongoose.Schema(
  {
    module: { type: String, required: true, trim: true, lowercase: true },
    actions: { type: overrideActionsSchema, default: () => ({}) },
  },
  { _id: false },
);

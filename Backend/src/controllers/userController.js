import bcrypt from "bcryptjs";
import { runQueryWithEnvMediator } from "../services/mediatorQueryService.js";

export const listUsers = async (_req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "list",
    limit: 200,
    projection: "-passwordHash -refreshTokenHash",
    populate: { path: "locations", select: "name" },
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const getUser = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "get",
    id: req.params.id,
    projection: "-passwordHash -refreshTokenHash",
  });
  if (!r.data)
    return res.status(404).json({ ok: false, message: "User not found" });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const createUser = async (req, res) => {
  const { password, ...rest } = req.body;
  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "create",
    doc: {
      ...rest,
      passwordHash: await bcrypt.hash(password || "User@123", 10),
    },
  });
  res
    .status(201)
    .json({
      ok: true,
      data: { id: r.data._id, username: r.data.username, role: r.data.role },
      engine: r.engine,
      target: r.target,
    });
};
export const updateUser = async (req, res) => {
  const { password, ...rest } = req.body;
  if (password) rest.passwordHash = await bcrypt.hash(password, 10);
  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "update",
    id: req.params.id,
    doc: rest,
  });
  res.json({ ok: true, data: r.data, engine: r.engine, target: r.target });
};
export const deleteUser = async (req, res) => {
  const r = await runQueryWithEnvMediator({
    resource: "users",
    action: "delete",
    id: req.params.id,
  });
  res.json({ ok: true, engine: r.engine, target: r.target });
};

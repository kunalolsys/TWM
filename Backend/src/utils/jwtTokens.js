import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const signAccessToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, env.jwtAccessSecret, {
    expiresIn: "15m",
  });

export const signRefreshToken = (user) =>
  jwt.sign({ sub: String(user._id), typ: "refresh" }, env.jwtRefreshSecret, {
    expiresIn: "7d",
  });

export const verifyRefreshToken = (token) =>
  jwt.verify(token, env.jwtRefreshSecret);

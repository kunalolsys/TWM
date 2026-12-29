export const validateBody = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Invalid payload",
        issues: parsed.error.issues,
      });
  }
  req.body = parsed.data;
  next();
};

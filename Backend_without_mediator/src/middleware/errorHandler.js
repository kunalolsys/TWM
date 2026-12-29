export function errorHandler(err, _req, res, _next) {
  const status = err.status || err.statusCode || 500;
  console.error(`[API Error ${status}]`, err.message);

  return res.status(status).json({
    ok: false,
    code: err.code || (status === 503 ? "SERVICE_UNAVAILABLE" : "SERVER_ERROR"),
    message: err.message || "Internal server error",
  });
}

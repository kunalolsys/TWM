export const getBarcodeDetailsFromSuvidha = async (req, res) => {
  const barcode = String(req.query.barcode || req.params.barcode || "").trim();

  if (!barcode) {
    return res.status(400).json({
      ok: false,
      code: "BARCODE_REQUIRED",
      message: "Barcode is required",
    });
  }

  const baseUrl =
    process.env.SUVIDHA_BARCODE_URL ||
    "https://mis.suvidhastores.com/api/himaira-barcode-details";
  const tenantId = process.env.SUVIDHA_TENANT_ID || "123";
  const tenantToken =
    process.env.SUVIDHA_TENANT_TOKEN || "oFC50wxBuBDa0awCtM302BU118ZuO1he";
  const timeoutMs = Number(process.env.SUVIDHA_TIMEOUT_MS || 8000);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `${baseUrl}?barcode=${encodeURIComponent(barcode)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "x-tenant-id": tenantId,
        "Content-Type": "application/json",
        "x-tenant-token": tenantToken,
      },
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return res.status(response.status).json({
        ok: false,
        code: "SUVIDHA_API_ERROR",
        message: data?.message || `Suvidha API error (HTTP ${response.status})`,
        data,
      });
    }

    return res.json({
      ok: true,
      data,
    });
  } catch (err) {
    const isTimeout = err.name === "AbortError";
    return res.status(isTimeout ? 504 : 502).json({
      ok: false,
      code: isTimeout ? "SUVIDHA_TIMEOUT" : "SUVIDHA_UNAVAILABLE",
      message: isTimeout
        ? "Suvidha barcode API timed out"
        : `Failed to fetch barcode details: ${err.message}`,
    });
  } finally {
    clearTimeout(timer);
  }
};

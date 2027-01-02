/**
 * Flatten any nested object (like customer, dates, items) into flat CSV columns.
 * Never outputs [object Object].
 */
export function formatCsvCell(val) {
  if (val === null || val === undefined || val === "") return "";
  if (val instanceof Date) {
    return val.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (Array.isArray(val)) {
    // Items array ko clean readable text mein convert karein
    return val
      .map((item) => {
        if (typeof item !== "object" || item === null) return String(item);
        const parts = [];
        if (item.barcode) parts.push(`[${item.barcode}]`);
        if (item.itemName) parts.push(item.itemName);
        if (item.qty || item.quantity)
          parts.push(`x${item.qty || item.quantity}`);
        if (item.tailorName) parts.push(`(${item.tailorName})`);
        return parts.join(" ");
      })
      .filter(Boolean)
      .join(" | ");
  }
  if (typeof val === "object") {
    // Fallback for Mongoose ObjectId or generic object
    if (val._id && typeof val.name === "string") return val.name;
    if (val.toHexString) return val.toHexString();
    return JSON.stringify(val);
  }
  return String(val);
}

export function escapeCsvCell(val) {
  const str = formatCsvCell(val);
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Convert array of rows into RFC-4180 compliant CSV string
 * @param {Array} rows
 * @param {Array<{ header: string, key: string, value?: (row) => any }>} columns
 */
export function buildCsv(rows = [], columns = []) {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(",");
  const dataLines = rows.map((row) =>
    columns
      .map((c) => {
        const raw = typeof c.value === "function" ? c.value(row) : row?.[c.key];
        return escapeCsvCell(raw);
      })
      .join(","),
  );
  // UTF-8 BOM (\uFEFF) add karne se Excel mein Hindi/₹ symbol sahi open hota hai
  return "\uFEFF" + [headerLine, ...dataLines].join("\r\n");
}

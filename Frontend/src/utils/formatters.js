const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

export function resolveAssetUrl(url = "") {
  if (!url) return "";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}
export const currency = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

export const shortDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const greetingByHour = () => {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
};

export const statusMeta = (status) => {
  const map = {
    Completed: {
      label: "Completed",
      cls: "bg-[#eef6f2] text-[#1b4332] border border-[#b0d4c2] dark:bg-[#1b4332]/30 dark:text-[#74c69d] dark:border-[#2d6a4f]",
      dot: "bg-[#1b4332] dark:bg-[#52b788]",
    },
    Active: {
      label: "Active",
      cls: "bg-[#eef6f2] text-[#1b4332] border border-[#b0d4c2] dark:bg-[#1b4332]/30 dark:text-[#74c69d] dark:border-[#2d6a4f]",
      dot: "bg-[#2d6a4f]",
    },
    Blocked: {
      label: "Blocked",
      cls: "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
      dot: "bg-rose-500",
    },
    Processing: {
      label: "Processing",
      cls: "bg-[#fdf4ed] text-[#b45309] border border-[#fae5d3] dark:bg-[#b45309]/20 dark:text-amber-300 dark:border-[#b45309]/40",
      dot: "bg-[#b45309]",
    },
    Pending: {
      label: "Pending",
      cls: "bg-[#fdf4ed] text-[#92400e] border border-[#fae5d3] dark:bg-[#b45309]/20 dark:text-amber-300 dark:border-[#b45309]/40",
      dot: "bg-[#c26d27]",
    },
    Dispatched: {
      label: "Dispatched",
      cls: "bg-[#eef6f2] text-[#2d6a4f] border border-[#b0d4c2] dark:bg-[#2d6a4f]/25 dark:text-[#95d5b2] dark:border-[#40916c]",
      dot: "bg-[#2d6a4f]",
    },
    booked: {
      label: "Booked",
      cls: "bg-[#f1efe8] text-[#4a524d] border border-[#e4e1d8] dark:bg-[#28342d] dark:text-[#c7d1ca] dark:border-[#39483f]",
      dot: "bg-[#626b65]",
    },
    sent_to_tailor: {
      label: "Sent to Tailor",
      cls: "bg-[#eef6f2] text-[#1b4332] border border-[#b0d4c2] dark:bg-[#1b4332]/30 dark:text-[#74c69d] dark:border-[#2d6a4f]",
      dot: "bg-[#1b4332]",
    },
    received_from_tailor: {
      label: "Received",
      cls: "bg-[#eef6f2] text-[#2d6a4f] border border-[#b0d4c2] dark:bg-[#2d6a4f]/25 dark:text-[#95d5b2] dark:border-[#40916c]",
      dot: "bg-[#2d6a4f]",
    },
    trial: {
      label: "In Trial",
      cls: "bg-[#fdf4ed] text-[#b45309] border border-[#fae5d3] dark:bg-[#b45309]/20 dark:text-amber-300 dark:border-[#b45309]/40",
      dot: "bg-[#b45309]",
    },
    altered: {
      label: "Altered",
      cls: "bg-[#fdf4ed] text-[#92400e] border border-[#fae5d3] dark:bg-[#b45309]/20 dark:text-amber-300 dark:border-[#b45309]/40",
      dot: "bg-[#c26d27]",
    },
    delivery: {
      label: "Ready for Delivery",
      cls: "bg-[#eef6f2] text-[#2d6a4f] border border-[#b0d4c2] dark:bg-[#2d6a4f]/25 dark:text-[#95d5b2] dark:border-[#40916c]",
      dot: "bg-[#2d6a4f]",
    },
    delivered: {
      label: "Delivered",
      cls: "bg-[#1b4332]/12 text-[#1b4332] border border-[#1b4332]/25 dark:bg-[#52b788]/20 dark:text-[#74c69d] dark:border-[#52b788]/30",
      dot: "bg-[#1b4332] dark:bg-[#52b788]",
    },
  };
  return (
    map[status] || {
      label: status || "Completed",
      cls: "bg-[#f1efe8] text-[#4a524d] border border-[#e4e1d8] dark:bg-[#28342d] dark:text-[#c7d1ca]",
      dot: "bg-[#626b65]",
    }
  );
};

function flattenObject(obj, prefix = "", out = {}) {
  Object.entries(obj || {}).forEach(([k, v]) => {
    if (k === "__v" || k === "_id") return;
    const key = prefix ? `${prefix}_${k}` : k;

    if (v === null || v === undefined) {
      out[key] = "";
    } else if (Array.isArray(v)) {
      out[key] = v
        .map((it) => {
          if (typeof it !== "object" || it === null) return String(it);
          const parts = [];
          if (it.barcode) parts.push(`[${it.barcode}]`);
          if (it.itemName) parts.push(it.itemName);
          if (it.qty || it.quantity) parts.push(`x${it.qty || it.quantity}`);
          if (it.tailorName) parts.push(`(${it.tailorName})`);
          return parts.join(" ");
        })
        .filter(Boolean)
        .join(" | ");
    } else if (v instanceof Date) {
      out[key] = v.toLocaleString("en-IN");
    } else if (typeof v === "object") {
      flattenObject(v, key, out);
    } else {
      out[key] = v;
    }
  });
  return out;
}

export function downloadRowsAsCsv(filename, rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const flatRows = rows.map((r) => flattenObject(r));

  const headers = Array.from(
    flatRows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set()),
  );

  const escapeCell = (val) => {
    if (val === null || val === undefined) return "";
    return `"${String(val).replace(/"/g, '""')}"`;
  };

  const csv =
    "\uFEFF" +
    [
      headers.map(escapeCell).join(","),
      ...flatRows.map((r) => headers.map((h) => escapeCell(r?.[h])).join(",")),
    ].join("\r\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

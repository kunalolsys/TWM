import { useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, QrCode, Search } from "lucide-react";
import { apiClient } from "../../api/apiClient";

export function BarcodeLookupInput({
  value = "",
  onChange,
  onFound,
  placeholder = "Scan or enter barcode...",
  disabled = false,
  autoToast = true,
  className = "",
}) {
  const [checking, setChecking] = useState(false);
  const lastCheckedRef = useRef("");

  const checkBarcode = async (force = false) => {
    const code = String(value || "").trim();
    if (!code || disabled) return;
    if (!force && lastCheckedRef.current === code) return;

    setChecking(true);
    try {
      const res = await apiClient.get("/barcode/suvidha", {
        params: { barcode: code },
        skipGlobalLoader: true,
        silentError: true,
      });

      const payload = res?.data ?? res;
      lastCheckedRef.current = code;
      onFound?.(payload, code);

      if (autoToast) {
        toast.success("Barcode details fetched");
      }
    } catch (err) {
      if (autoToast) {
        toast.error(
          err?.response?.data?.message || "Barcode details not found",
        );
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div className="relative flex-1 min-w-0">
        <QrCode className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => {
            lastCheckedRef.current = "";
            onChange?.(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              checkBarcode(true);
            }
          }}
          onBlur={() => checkBarcode(false)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[#1b4332] dark:focus:border-[#52b788] transition"
        />
      </div>

      <button
        type="button"
        onClick={() => checkBarcode(true)}
        disabled={checking || disabled || !String(value || "").trim()}
        className="btn-pine px-3 py-2 text-xs shrink-0 disabled:opacity-50"
        title="Check barcode"
      >
        {checking ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Search className="w-3.5 h-3.5" />
        )}
      </button>
    </div>
  );
}

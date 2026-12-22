import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileSpreadsheet,
  FileJson,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  FileUp,
  Download,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { downloadRowsAsCsv } from "../../utils/formatters";

function parseCsvText(text = "") {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0]
    .split(",")
    .map((h) => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map((line, idx) => {
    const vals = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const obj = { __rowNo: idx + 2 };
    headers.forEach((h, i) => {
      if (h) obj[h] = vals[i] ?? "";
    });
    return obj;
  });
}

function validateRows(rows = []) {
  const valid = [];
  const failed = [];
  rows.forEach((r, idx) => {
    const rowNo = r.__rowNo || idx + 1;
    const clean = { ...r };
    delete clean.__rowNo;

    const nonEmptyKeys = Object.keys(clean).filter(
      (k) => String(clean[k] ?? "").trim() !== "",
    );
    if (nonEmptyKeys.length === 0) {
      failed.push({
        row: rowNo,
        reason: "Empty row",
        data: JSON.stringify(clean),
      });
      return;
    }
    if (
      clean.price !== undefined &&
      clean.price !== "" &&
      Number.isNaN(Number(clean.price))
    ) {
      failed.push({
        row: rowNo,
        reason: "Invalid numeric value in 'price'",
        data: JSON.stringify(clean),
      });
      return;
    }
    if (
      clean.qty !== undefined &&
      clean.qty !== "" &&
      Number.isNaN(Number(clean.qty))
    ) {
      failed.push({
        row: rowNo,
        reason: "Invalid numeric value in 'qty'",
        data: JSON.stringify(clean),
      });
      return;
    }
    valid.push(clean);
  });
  return { valid, failed };
}

export function ImportExportModal({
  open,
  onClose,
  title = "Import & Export Data",
  onExportCsv,
  onExportJson,
  onImportRows,
}) {
  const [tab, setTab] = useState("import");
  const [fileName, setFileName] = useState("");
  const [totalRows, setTotalRows] = useState(0);
  const [validRows, setValidRows] = useState([]);
  const [errorRows, setErrorRows] = useState([]);
  const [importedCount, setImportedCount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const resetState = () => {
    setFileName("");
    setTotalRows(0);
    setValidRows([]);
    setErrorRows([]);
    setImportedCount(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleClose = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (busy || exporting) return;
    onClose?.();
  };

  const handleExportClick = async (e, fn) => {
    e.preventDefault();
    e.stopPropagation();
    if (exporting || !fn) return;
    setExporting(true);
    try {
      await fn();
    } finally {
      setExporting(false);
      onClose?.();
    }
  };

  const handleFile = async (file) => {
    if (!file) return;
    setImportedCount(null);
    setFileName(file.name);
    const text = await file.text();
    let raw = [];

    if (file.name.toLowerCase().endsWith(".csv")) {
      raw = parseCsvText(text);
    } else if (file.name.toLowerCase().endsWith(".json")) {
      try {
        const json = JSON.parse(text);
        raw = Array.isArray(json) ? json : [json];
      } catch {
        toast.error("Could not parse JSON file. Please check file format.");
        setValidRows([]);
        setErrorRows([{ row: 0, reason: "Malformed JSON file", data: "" }]);
        setTotalRows(0);
        return;
      }
    } else {
      toast.error("Please upload a .CSV or .JSON file");
      return;
    }

    const { valid, failed } = validateRows(raw);
    setTotalRows(raw.length);
    setValidRows(valid);
    setErrorRows(failed);
  };

  const handleImport = async () => {
    if (!validRows.length)
      return toast.error("No valid rows available to import");
    if (!onImportRows)
      return toast.info("Import handler is not connected for this view");

    setBusy(true);
    try {
      await onImportRows(validRows);
      setImportedCount(validRows.length);
      toast.success(`${validRows.length} rows imported successfully`);
    } catch (err) {
      setErrorRows((prev) => [
        ...prev,
        {
          row: "API",
          reason: err?.message || "Server rejected import",
          data: "",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const downloadErrorReport = () => {
    if (!errorRows.length) return;
    downloadRowsAsCsv(`import-errors-${Date.now()}.csv`, errorRows);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          style={{ pointerEvents: open ? "auto" : "none" }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleClose(e);
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className="apex-card w-full max-w-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] flex items-center justify-between">
              <h2 className="text-base font-display font-semibold">{title}</h2>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean CSS Tabs (no layoutId freeze) */}
            <div className="px-5 pt-3.5 flex gap-2 border-b border-[var(--border-hairline)] pb-3">
              {[
                { key: "import", label: "Import File" },
                { key: "export", label: "Export Data" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setTab(t.key);
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    tab === t.key
                      ? "bg-[#1b4332] text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-4">
              {tab === "export" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={(e) => handleExportClick(e, onExportCsv)}
                    className="apex-card p-5 text-left hover:border-[#1b4332] hover:-translate-y-0.5 transition-all space-y-2 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="w-6 h-6 text-[#1b4332] dark:text-[#52b788]" />
                    <div className="text-sm font-semibold">
                      {exporting ? "Exporting..." : "Export CSV"}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Excel &amp; spreadsheet compatible
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={(e) => handleExportClick(e, onExportJson)}
                    className="apex-card p-5 text-left hover:border-[#b45309] hover:-translate-y-0.5 transition-all space-y-2 disabled:opacity-50"
                  >
                    <FileJson className="w-6 h-6 text-[#b45309]" />
                    <div className="text-sm font-semibold">
                      {exporting ? "Exporting..." : "Export JSON"}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Structured API backup format
                    </div>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,.json"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />

                  {/* Drag & Drop File Zone */}
                  <div
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      handleFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`border-2 border-dashed rounded-2xl p-7 text-center cursor-pointer transition-all space-y-2 ${
                      dragging
                        ? "border-[#1b4332] bg-[#eef6f2] dark:bg-[#1b4332]/20 scale-[1.01]"
                        : "border-[var(--border-hairline)] hover:border-[#1b4332] bg-[var(--bg-subtle)]/40"
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#52b788] grid place-items-center mx-auto">
                      <FileUp className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-semibold">
                      {fileName
                        ? fileName
                        : "Click or drag & drop a .CSV / .JSON file"}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      File is validated automatically before importing
                    </div>
                  </div>

                  {/* Summary Stats */}
                  {(fileName || importedCount !== null) && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-4 gap-2 text-center tabular-nums"
                    >
                      <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)]">
                        <div className="text-base font-bold">{totalRows}</div>
                        <div className="text-[10px] text-[var(--text-secondary)] uppercase font-semibold">
                          Total
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#eef6f2] dark:bg-[#1b4332]/25 text-[#1b4332] dark:text-[#74c69d]">
                        <div className="text-base font-bold">
                          {validRows.length}
                        </div>
                        <div className="text-[10px] uppercase font-semibold">
                          Valid
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#fdf4ed] dark:bg-[#b45309]/20 text-[#b45309]">
                        <div className="text-base font-bold">
                          {errorRows.length}
                        </div>
                        <div className="text-[10px] uppercase font-semibold">
                          Errors
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#eef6f2] dark:bg-[#1b4332]/35 text-[#1b4332] dark:text-[#52b788]">
                        <div className="text-base font-bold">
                          {importedCount ?? 0}
                        </div>
                        <div className="text-[10px] uppercase font-semibold">
                          Imported
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Import Success Banner */}
                  {importedCount !== null && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-[#eef6f2] text-[#1b4332] border border-[#b0d4c2] text-xs font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Successfully imported <strong>{importedCount}</strong>{" "}
                        of {totalRows} rows.
                      </span>
                    </div>
                  )}

                  {/* Error Preview + Download Error Report */}
                  {errorRows.length > 0 && (
                    <div className="rounded-xl border border-[#fae5d3] bg-[#fdf4ed] dark:bg-[#b45309]/15 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#92400e] dark:text-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5" />{" "}
                          {errorRows.length} row(s) have errors
                        </span>
                        <button
                          type="button"
                          onClick={downloadErrorReport}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#161d19] border border-[#fae5d3] text-[11px] font-semibold text-[#b45309] hover:bg-[#fae5d3]/30 transition"
                        >
                          <Download className="w-3 h-3" /> Download Error Report
                        </button>
                      </div>
                      <div className="max-h-24 overflow-y-auto text-[11px] text-[#92400e] dark:text-amber-200 space-y-1">
                        {errorRows.slice(0, 5).map((e, i) => (
                          <div key={i}>
                            - Row {e.row}: {e.reason}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={resetState}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Clear file
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleClose}
                        className="btn-ghost px-4 py-2 text-xs"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        disabled={busy || !validRows.length}
                        onClick={handleImport}
                        className="btn-pine px-4 py-2 text-xs"
                      >
                        <Upload className="w-3.5 h-3.5" />{" "}
                        {busy
                          ? "Importing..."
                          : `Import ${validRows.length || ""} Rows`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

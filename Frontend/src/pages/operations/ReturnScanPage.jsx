import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { QrCode, Trash2 } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormActionsBar,
  FormDatePicker,
  FormField,
  FormInput,
  FormSection,
  FormSelect,
} from "../../components/form/FormKit";
import { DataTable } from "../../components/table/DataTable";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { shortDate } from "../../utils/formatters";

const REASON_OPTIONS = [
  { value: "Customer Return", label: "Customer Return" },
  { value: "Size Issue", label: "Size Issue" },
  { value: "Defect", label: "Defect" },
  { value: "Damaged", label: "Damaged" },
  { value: "Exchange", label: "Exchange" },
  { value: "Unsold", label: "Unsold" },
  { value: "Other", label: "Other" },
];

const CONDITION_OPTIONS = [
  { value: "resellable", label: "Resellable" },
  { value: "damaged", label: "Damaged" },
];

const STATUS_BADGE_MAP = {
  pending:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  verified: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  restocked:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  rejected: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

const todayIso = () => new Date().toISOString().slice(0, 10);

const schema = Yup.object({
  barcode: Yup.string()
    .trim()
    .min(2, "Barcode must be at least 2 characters")
    .max(60, "Barcode is too long")
    .required("Article barcode is required"),
  quantity: Yup.number()
    .typeError("Quantity must be a number")
    .integer("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10000, "Quantity is too large")
    .required("Quantity is required"),
  returnDate: Yup.string().required("Return date is required"),
  reason: Yup.string().required("Reason is required"),
  condition: Yup.string().oneOf(["resellable", "damaged"]).required(),
  remark: Yup.string().trim().max(300, "Max 300 characters").nullable(),
});

export function ReturnScanPage() {
  const barcodeRef = useRef(null);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const focusBarcode = () => {
    setTimeout(() => barcodeRef.current?.focus(), 0);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiClient.get("/returns", {
        params: { page, limit },
        skipGlobalLoader: true,
        silentError: true,
      });
      const list = Array.isArray(r?.data?.data)
        ? r.data.data
        : Array.isArray(r?.data)
          ? r.data
          : [];
      setRows(list);
      setTotal(
        typeof r?.meta?.total === "number"
          ? r.meta.total
          : typeof r?.data?.meta?.total === "number"
            ? r.data.meta.total
            : list.length,
      );
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const formik = useFormik({
    initialValues: {
      barcode: "",
      quantity: 1,
      returnDate: todayIso(),
      reason: "Customer Return",
      condition: "resellable",
      remark: "",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      const cleanedBarcode = values.barcode.trim().toUpperCase();
      try {
        await apiClient.post("/returns/scan", {
          barcode: cleanedBarcode,
          quantity: Number(values.quantity || 1),
          returnDate: values.returnDate,
          reason: values.reason,
          condition: values.condition,
          remark: values.remark?.trim() || "",
        });
        toast.success(`Scanned ${cleanedBarcode}`);
        resetForm({
          values: {
            ...values,
            barcode: "",
            quantity: 1,
            remark: "",
          },
        });
        if (page !== 1) setPage(1);
        else load();
        focusBarcode();
      } catch (err) {
        toast.error(
          err?.response?.data?.message || "Failed to save return entry",
        );
        focusBarcode();
      } finally {
        setSubmitting(false);
      }
    },
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/returns/${deleteTarget._id}`);
      toast.success("Return entry deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete return entry");
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        id: "srNo",
        header: "Sr. No.",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {(page - 1) * limit + row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: "returnNo",
        header: "Return No.",
        cell: ({ getValue }) => (
          <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
            {getValue() || "—"}
          </span>
        ),
      },
      {
        accessorKey: "returnDate",
        header: "Return Date",
        cell: ({ row, getValue }) =>
          shortDate(getValue() || row.original?.createdAt),
      },
      {
        accessorKey: "barcode",
        header: "Barcode",
        cell: ({ getValue }) => (
          <span className="font-mono font-semibold text-[#1b4332] dark:text-[#52b788]">
            {getValue()}
          </span>
        ),
      },
      {
        accessorKey: "quantity",
        header: "Qty",
        cell: ({ getValue }) => (
          <span className="font-bold tabular-nums">{getValue()}</span>
        ),
      },
      {
        accessorKey: "reason",
        header: "Reason",
        cell: ({ getValue }) => getValue() || "—",
      },
      {
        accessorKey: "condition",
        header: "Condition",
        cell: ({ getValue }) => {
          const val = String(getValue() || "resellable").toLowerCase();
          return (
            <span
              className={`apex-pill capitalize ${
                val === "damaged"
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
              }`}
            >
              {val}
            </span>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue }) => {
          const val = String(getValue() || "pending").toLowerCase();
          return (
            <span
              className={`apex-pill capitalize ${
                STATUS_BADGE_MAP[val] ||
                "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              {val}
            </span>
          );
        },
      },
      {
        accessorKey: "scannedByName",
        header: "Scanned By",
        cell: ({ row, getValue }) =>
          getValue() || row.original?.scannedBy?.username || "—",
      },
      {
        id: "actions",
        header: "Action",
        meta: { pinned: "right" },
        cell: ({ row }) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(row.original);
            }}
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer"
            title="Delete return entry"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        ),
      },
    ],
    [page, limit],
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#fdf4ed] dark:bg-[#b45309]/20 text-[#b45309] grid place-items-center shrink-0">
          <QrCode className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-display font-semibold">
            Scan Return Article Form
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            ERP Return Intake with reason, condition, audit tracking &amp; fast
            barcode scanning
          </p>
        </div>
      </div>

      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="apex-card p-6 space-y-5"
      >
        <FormSection title="Return Intake">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField
              label="Article Barcode"
              required
              error={formik.touched.barcode && formik.errors.barcode}
            >
              <FormInput
                ref={barcodeRef}
                autoFocus
                name="barcode"
                value={formik.values.barcode}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Scan barcode..."
              />
            </FormField>

            <FormField
              label="Quantity"
              required
              error={formik.touched.quantity && formik.errors.quantity}
            >
              <FormInput
                type="number"
                min={1}
                step={1}
                name="quantity"
                value={formik.values.quantity}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>

            <FormField
              label="Return Date"
              required
              error={formik.touched.returnDate && formik.errors.returnDate}
            >
              <FormDatePicker
                name="returnDate"
                max={todayIso()}
                value={formik.values.returnDate}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>

            <FormField
              label="Return Reason"
              required
              error={formik.touched.reason && formik.errors.reason}
            >
              <FormSelect
                name="reason"
                value={formik.values.reason}
                onChange={formik.handleChange}
                options={REASON_OPTIONS}
                searchable={false}
              />
            </FormField>

            <FormField
              label="Item Condition"
              required
              error={formik.touched.condition && formik.errors.condition}
            >
              <FormSelect
                name="condition"
                value={formik.values.condition}
                onChange={formik.handleChange}
                options={CONDITION_OPTIONS}
                searchable={false}
              />
            </FormField>

            <FormField
              label="Remark (optional)"
              error={formik.touched.remark && formik.errors.remark}
            >
              <FormInput
                name="remark"
                value={formik.values.remark}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Any note..."
              />
            </FormField>
          </div>
        </FormSection>

        <FormActionsBar>
          <button
            type="button"
            onClick={() => {
              formik.resetForm();
              focusBarcode();
            }}
            className="btn-ghost px-4 py-2 text-xs"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="btn-pine px-6 py-2 text-xs"
          >
            {formik.isSubmitting ? "Saving..." : "Scan & Save Return"}
          </button>
        </FormActionsBar>
      </form>

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        onRefresh={load}
        page={page}
        limit={limit}
        total={total}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Return Entry?"
        description={
          <>
            Are you sure you want to delete return entry for barcode{" "}
            <strong className="font-mono text-[var(--text-primary)]">
              {deleteTarget?.barcode}
            </strong>
            ?
          </>
        }
        confirmText="Yes, Delete"
      />
    </div>
  );
}
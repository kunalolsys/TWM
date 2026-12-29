import { useEffect, useMemo, useState } from "react";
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
} from "../../components/form/FormKit";
import { DataTable } from "../../components/table/DataTable";
import { shortDate } from "../../utils/formatters";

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
    .required("Quantity is required"),
  returnDate: Yup.string().required("Return date is required"),
});

export function ReturnScanPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    apiClient
      .get("/returns", { skipGlobalLoader: true, silentError: true })
      .then((r) => {
        const list = Array.isArray(r?.data?.data)
          ? r.data.data
          : Array.isArray(r?.data)
            ? r.data
            : [];
        setRows(list);
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const formik = useFormik({
    initialValues: {
      barcode: "",
      quantity: 1,
      returnDate: new Date().toISOString().slice(0, 10),
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        await apiClient.post("/returns/scan", {
          barcode: values.barcode.trim(),
          quantity: Number(values.quantity || 1),
          returnDate: values.returnDate,
        });
        toast.success(`Scanned ${values.barcode.trim()}`);
        resetForm({ values: { ...values, barcode: "", quantity: 1 } });
        load();
      } catch {
      } finally {
        setSubmitting(false);
      }
    },
  });

  const columns = useMemo(
    () => [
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
      { accessorKey: "quantity", header: "Quantity" },
      {
        id: "actions",
        header: "Action",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={async () => {
              try {
                await apiClient.delete(`/returns/${row.original._id}`);
                toast.success("Return entry deleted");
                load();
              } catch {
                toast.error("Failed to delete return entry");
              }
            }}
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#fdf4ed] text-[#b45309] grid place-items-center">
          <QrCode className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-display font-semibold">
            Scan Return Article Form
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Complete ReturnArticle schema with Formik + Yup validation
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
                value={formik.values.returnDate}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
          </div>
        </FormSection>

        <FormActionsBar>
          <button
            type="button"
            onClick={() => formik.resetForm()}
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
        page={1}
        limit={10}
        total={rows.length}
      />
    </div>
  );
}

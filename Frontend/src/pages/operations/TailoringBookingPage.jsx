import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Scissors, Plus } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import { BarcodeLookupInput } from "../../components/form/BarcodeLookupInput";
import {
  FormActionsBar,
  FormField,
  FormInput,
  FormLineBuilder,
  FormPhoneInput,
  FormSection,
  FormSelect,
  FormTextarea,
} from "../../components/form/FormKit";

const MEASUREMENT_CHIPS = [
  "Chest:",
  "Shoulder:",
  "Sleeve:",
  "Length:",
  "Waist:",
  "Neck:",
];

const VALID_STAGES = [
  "booked",
  "sent_to_tailor",
  "received_from_tailor",
  "trial",
  "delivery",
  "delivered",
];

const schema = Yup.object({
  tailoringNo: Yup.string()
    .trim()
    .min(3, "Tailoring No must be at least 3 characters")
    .max(40, "Tailoring No is too long")
    .required("Tailoring No is required"),
  possOrderNo: Yup.string().trim().max(50, "POSS Order No is too long"),
  manualBillNo: Yup.string().trim().max(50, "Manual Bill No is too long"),
  tailorName: Yup.string().trim().max(80, "Tailor name is too long"),
  customerName: Yup.string()
    .trim()
    .min(2, "Enter at least 2 characters")
    .max(100, "Customer name is too long")
    .required("Customer name is required"),
  customerPhone: Yup.string()
    .trim()
    .transform((v) => (v ? v.replace(/\D/g, "") : ""))
    .matches(/^[0-9]{10}$/, "Enter a valid 10-digit phone number")
    .required("Customer phone is required"),
  customerEmail: Yup.string()
    .trim()
    .email("Enter a valid email")
    .max(120, "Email is too long"),
  customerAddress: Yup.string().trim().max(300, "Address is too long"),
  type: Yup.string().trim(),
  stage: Yup.string()
    .oneOf(VALID_STAGES, "Invalid stage selected")
    .required("Stage is required"),
  balanceAmount: Yup.number()
    .typeError("Balance amount must be a number")
    .min(0, "Cannot be negative")
    .required("Balance amount is required"),
  measurementDetails: Yup.string()
    .trim()
    .max(500, "Measurement notes cannot exceed 500 characters"),
});

export function TailoringBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("id");
  const [loadingEdit, setLoadingEdit] = useState(false);

  const [draft, setDraft] = useState({
    possOrderNo: "",
    itemName: "",
    barcode: "",
    uniqueCode: "",
    qty: 1,
  });
  const [barcodeMeta, setBarcodeMeta] = useState(null);
  const [items, setItems] = useState([]);
  const [termOptions, setTermOptions] = useState([]);

  // Dropdown API se saare item terms fetch karein
  useEffect(() => {
    apiClient
      .get("/terms/dropdown?kind=item")
      .then((res) => {
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : [];
        setTermOptions(list.map((t) => ({ value: t.name, label: t.name })));
      })
      .catch(() => setTermOptions([]));
  }, []);

  const isNbc = draft.barcode.trim().toUpperCase() === "NBC";

  const formik = useFormik({
    initialValues: {
      tailoringNo: `TB-${Date.now().toString().slice(-6)}`,
      possOrderNo: "",
      manualBillNo: "",
      tailorName: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      customerAddress: "",
      type: "Trial And Delivery",
      stage: "booked",
      balanceAmount: 0,
      measurementDetails: "",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      if (items.length === 0) {
        toast.error("Please add at least one garment before submitting");
        setSubmitting(false);
        return;
      }

      const payload = {
        tailoringNo: values.tailoringNo.trim(),
        possOrderNo: values.possOrderNo.trim(),
        manualBillNo: values.manualBillNo.trim(),
        tailorName: values.tailorName.trim(),
        type: values.type,
        stage: values.stage,
        customer: {
          name: values.customerName.trim(),
          phone: values.customerPhone.replace(/\D/g, ""),
          email: values.customerEmail.trim(),
          address: values.customerAddress.trim(),
        },
        balanceAmount: Number(values.balanceAmount || 0),
        measurementDetails: values.measurementDetails.trim(),
        items,
      };

      try {
        if (editId) {
          await apiClient.patch(`/tailoring/${editId}`, payload);
          toast.success(`Tailoring booking ${values.tailoringNo} updated`);
          navigate("/tailoring/queues");
        } else {
          await apiClient.post("/tailoring", payload);
          toast.success(`Tailoring booking ${values.tailoringNo} saved`);
          setItems([]);
          setBarcodeMeta(null);
          resetForm({
            values: {
              ...formik.initialValues,
              tailoringNo: `TB-${Date.now().toString().slice(-6)}`,
            },
          });
        }
      } catch {
      } finally {
        setSubmitting(false);
      }
    },
  });

  // Edit mode: GET by ID se detail fetch karke form & items pre-fill karein
  useEffect(() => {
    if (!editId) return;
    setLoadingEdit(true);
    apiClient
      .get(`/tailoring/${editId}`)
      .then((res) => {
        const d = res?.data?.data || res?.data;
        if (!d) return;
        formik.setValues({
          tailoringNo: d.tailoringNo || "",
          possOrderNo: d.possOrderNo || "",
          manualBillNo: d.manualBillNo || "",
          tailorName: d.tailorName || "",
          customerName: d.customer?.name || "",
          customerPhone: d.customer?.phone || "",
          customerEmail: d.customer?.email || "",
          customerAddress: d.customer?.address || "",
          type: d.type || "Trial And Delivery",
          stage: d.stage || "booked",
          balanceAmount: Number(d.balanceAmount || 0),
          measurementDetails: d.measurementDetails || "",
        });
        setItems(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {
        toast.error("Failed to load tailoring booking");
      })
      .finally(() => setLoadingEdit(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  const handleBarcodeFound = (raw, code) => {
    const d = raw?.data?.data || raw?.data || raw || {};
    setBarcodeMeta(d);

    const combinedName = [d.division, d.section_name, d.sub_section_name]
      .filter(Boolean)
      .join(" - ");

    setDraft((prev) => ({
      ...prev,
      barcode: code,
      itemName: combinedName || prev.itemName,
    }));
  };

  const addLine = () => {
    const barcode = draft.barcode.trim();
    const itemName = draft.itemName.trim();
    const qty = Number(draft.qty);

    if (!barcode) return toast.error("Garment barcode is required");
    if (!itemName) return toast.error("Item Name is required");
    if (!Number.isInteger(qty) || qty < 1) {
      return toast.error("Quantity must be a whole number of at least 1");
    }

    setItems((p) => [
      ...p,
      {
        possOrderNo: draft.possOrderNo.trim(),
        itemName,
        barcode,
        uniqueCode: draft.uniqueCode.trim(),
        qty,
        ...(barcodeMeta ? { meta: barcodeMeta } : {}),
      },
    ]);
    setDraft({
      possOrderNo: "",
      itemName: "",
      barcode: "",
      uniqueCode: "",
      qty: 1,
    });
    setBarcodeMeta(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#52b788] grid place-items-center">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              {editId ? "Edit Tailoring Booking" : "Tailoring Booking Form"}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete TailoringOrder schema with Formik + Yup validation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/tailoring/queues")}
          className="btn-ghost px-3.5 py-2 text-xs"
        >
          Booking List →
        </button>
      </div>

      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="apex-card p-5 space-y-5"
      >
        <FormSection title="Order Reference & Studio Assignment">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <FormField
              label="Tailoring No"
              required
              error={formik.touched.tailoringNo && formik.errors.tailoringNo}
            >
              <FormInput
                name="tailoringNo"
                value={formik.values.tailoringNo}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField
              label="POSS Order No"
              error={formik.touched.possOrderNo && formik.errors.possOrderNo}
            >
              <FormInput
                name="possOrderNo"
                value={formik.values.possOrderNo}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="POSS-101"
              />
            </FormField>
            <FormField
              label="Manual Bill No"
              error={formik.touched.manualBillNo && formik.errors.manualBillNo}
            >
              <FormInput
                name="manualBillNo"
                value={formik.values.manualBillNo}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="MB-XXXXXX"
              />
            </FormField>
            <FormField
              label="Tailor Name"
              error={formik.touched.tailorName && formik.errors.tailorName}
            >
              <FormInput
                name="tailorName"
                value={formik.values.tailorName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Master Rahim"
              />
            </FormField>
            <FormField label="Service Type">
              <FormSelect
                name="type"
                value={formik.values.type}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                searchable={true}
                options={[
                  { value: "Trial And Delivery", label: "Trial And Delivery" },
                  { value: "Custom Tailoring", label: "Custom Tailoring" },
                  { value: "Bespoke Sherwani", label: "Bespoke Sherwani" },
                ]}
              />
            </FormField>
            <FormField
              label={editId ? "Stage" : "Initial Stage"}
              required
              error={formik.touched.stage && formik.errors.stage}
            >
              <FormSelect
                name="stage"
                value={formik.values.stage}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                searchable={true}
                options={[
                  { value: "booked", label: "Booked" },
                  { value: "sent_to_tailor", label: "Sent to Tailor" },
                  {
                    value: "received_from_tailor",
                    label: "Received From Tailor",
                  },
                  { value: "trial", label: "Trial" },
                  { value: "delivery", label: "Ready for Delivery" },
                  { value: "delivered", label: "Delivered" },
                ]}
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Customer Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <FormField
              label="Customer Name"
              required
              error={formik.touched.customerName && formik.errors.customerName}
            >
              <FormInput
                name="customerName"
                value={formik.values.customerName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Full name"
              />
            </FormField>
            <FormField
              label="Customer Phone"
              required
              error={
                formik.touched.customerPhone && formik.errors.customerPhone
              }
            >
              <FormPhoneInput
                name="customerPhone"
                value={formik.values.customerPhone}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField
              label="Customer Email"
              error={
                formik.touched.customerEmail && formik.errors.customerEmail
              }
            >
              <FormInput
                type="email"
                name="customerEmail"
                value={formik.values.customerEmail}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="customer@email.com"
              />
            </FormField>
            <FormField
              label="Balance Amount (₹)"
              required
              error={
                formik.touched.balanceAmount && formik.errors.balanceAmount
              }
            >
              <FormInput
                type="number"
                min={0}
                name="balanceAmount"
                value={formik.values.balanceAmount}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
          </div>
          <FormField
            label="Customer Address"
            error={
              formik.touched.customerAddress && formik.errors.customerAddress
            }
          >
            <FormTextarea
              rows={2}
              name="customerAddress"
              value={formik.values.customerAddress}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="Street, City, PIN"
            />
          </FormField>
        </FormSection>

        <FormSection title="Garment Articles">
          <FormLineBuilder
            title="Staged Garments"
            rows={items}
            columns={[
              { key: "possOrderNo", label: "POSS Order" },
              { key: "itemName", label: "Item Name" },
              { key: "barcode", label: "Barcode" },
              { key: "uniqueCode", label: "Unique Code" },
              { key: "qty", label: "Qty" },
            ]}
            onRemove={(i) => setItems((p) => p.filter((_, idx) => idx !== i))}
          >
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
              <FormField label="POSS Order">
                <FormInput
                  value={draft.possOrderNo}
                  onChange={(e) =>
                    setDraft({ ...draft, possOrderNo: e.target.value })
                  }
                />
              </FormField>
              <FormField label="Barcode" required>
                <BarcodeLookupInput
                  value={draft.barcode}
                  onChange={(val) => {
                    setDraft({
                      ...draft,
                      barcode: val,
                      ...(val.trim().toUpperCase() === "NBC"
                        ? { itemName: "" }
                        : {}),
                    });
                    if (val.trim().toUpperCase() === "NBC")
                      setBarcodeMeta(null);
                  }}
                  onFound={handleBarcodeFound}
                  placeholder="Scan tag or NBC"
                />
              </FormField>
              <FormField label="Item Name" required>
                {isNbc ? (
                  <FormSelect
                    value={draft.itemName}
                    onChange={(e) =>
                      setDraft({ ...draft, itemName: e.target.value })
                    }
                    searchable={true}
                    options={termOptions}
                    placeholder="Select item"
                  />
                ) : (
                  <FormInput
                    value={draft.itemName}
                    onChange={(e) =>
                      setDraft({ ...draft, itemName: e.target.value })
                    }
                    placeholder="Auto from barcode"
                  />
                )}
              </FormField>
              <FormField label="Unique Code">
                <FormInput
                  value={draft.uniqueCode}
                  onChange={(e) =>
                    setDraft({ ...draft, uniqueCode: e.target.value })
                  }
                  placeholder="UC-01"
                />
              </FormField>
              <FormField label="Qty" required>
                <FormInput
                  type="number"
                  min={1}
                  step={1}
                  value={draft.qty}
                  onChange={(e) => setDraft({ ...draft, qty: e.target.value })}
                />
              </FormField>
              <button
                type="button"
                onClick={addLine}
                className="btn-pine py-2.5 px-4 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </FormLineBuilder>
        </FormSection>

        <FormSection title="Measurement Details">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {MEASUREMENT_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() =>
                  formik.setFieldValue(
                    "measurementDetails",
                    `${formik.values.measurementDetails ? formik.values.measurementDetails + " | " : ""}${c} `,
                  )
                }
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[var(--bg-subtle)] hover:bg-[#eef6f2] hover:text-[#1b4332] transition"
              >
                + {c}
              </button>
            ))}
          </div>
          <FormField
            label="Measurement & Styling Notes"
            error={
              formik.touched.measurementDetails &&
              formik.errors.measurementDetails
            }
          >
            <FormTextarea
              rows={2}
              name="measurementDetails"
              value={formik.values.measurementDetails}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="Chest, shoulder, sleeve, fitting notes..."
            />
          </FormField>
        </FormSection>

        <FormActionsBar
          left={
            <span>
              Staged garments: <strong>{items.length}</strong>
            </span>
          }
        >
          <button
            type="button"
            onClick={() => {
              formik.resetForm();
              setItems([]);
              setBarcodeMeta(null);
            }}
            className="btn-ghost px-4 py-2.5 text-xs"
          >
            Reset Form
          </button>
          <button
            type="submit"
            disabled={formik.isSubmitting || loadingEdit}
            className="btn-pine px-6 py-2.5 text-xs"
          >
            {formik.isSubmitting
              ? "Saving..."
              : editId
                ? "Update Tailoring Booking"
                : "Save Tailoring Booking"}
          </button>
        </FormActionsBar>
      </form>
    </div>
  );
}

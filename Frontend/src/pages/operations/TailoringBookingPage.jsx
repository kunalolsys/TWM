import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Scissors, Plus } from "lucide-react";
import { apiClient } from "../../api/apiClient";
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

const schema = Yup.object({
  tailoringNo: Yup.string().trim().required("Tailoring No is required"),
  possOrderNo: Yup.string().trim(),
  manualBillNo: Yup.string().trim(),
  tailorName: Yup.string().trim(),
  customerName: Yup.string().trim(),
  customerPhone: Yup.string()
    .trim()
    .matches(/^[0-9]{10}$/, "Enter a valid 10-digit phone number")
    .required("Customer phone is required"),
  customerEmail: Yup.string().trim().email("Enter a valid email"),
  customerAddress: Yup.string().trim(),
  type: Yup.string(),
  stage: Yup.string(),
  balanceAmount: Yup.number().min(0, "Cannot be negative"),
});

export function TailoringBookingPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState({
    possOrderNo: "",
    itemName: "KURTA",
    barcode: "",
    uniqueCode: "",
    qty: 1,
  });
  const [items, setItems] = useState([]);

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
      try {
        await apiClient.post("/tailoring", {
          tailoringNo: values.tailoringNo,
          possOrderNo: values.possOrderNo,
          manualBillNo: values.manualBillNo,
          tailorName: values.tailorName,
          type: values.type,
          stage: values.stage,
          customer: {
            name: values.customerName,
            phone: values.customerPhone,
            email: values.customerEmail,
            address: values.customerAddress,
          },
          balanceAmount: Number(values.balanceAmount || 0),
          measurementDetails: values.measurementDetails,
          items,
        });
        toast.success(`Tailoring booking ${values.tailoringNo} saved`);
        setItems([]);
        resetForm({
          values: {
            ...formik.initialValues,
            tailoringNo: `TB-${Date.now().toString().slice(-6)}`,
          },
        });
      } catch {
      } finally {
        setSubmitting(false);
      }
    },
  });

  const addLine = () => {
    if (!draft.barcode.trim())
      return toast.error("Garment barcode is required");
    setItems((p) => [
      ...p,
      {
        ...draft,
        barcode: draft.barcode.trim(),
        qty: Math.max(1, Number(draft.qty || 1)),
      },
    ]);
    setDraft({
      possOrderNo: "",
      itemName: "KURTA",
      barcode: "",
      uniqueCode: "",
      qty: 1,
    });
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
              Tailoring Booking Form
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete TailoringOrder schema with Formik + Yup validation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/tailoring/queues/booked")}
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
            <FormField label="POSS Order No">
              <FormInput
                name="possOrderNo"
                value={formik.values.possOrderNo}
                onChange={formik.handleChange}
                placeholder="POSS-101"
              />
            </FormField>
            <FormField label="Manual Bill No">
              <FormInput
                name="manualBillNo"
                value={formik.values.manualBillNo}
                onChange={formik.handleChange}
                placeholder="MB-XXXXXX"
              />
            </FormField>
            <FormField label="Tailor Name">
              <FormInput
                name="tailorName"
                value={formik.values.tailorName}
                onChange={formik.handleChange}
                placeholder="Master Rahim"
              />
            </FormField>
            <FormField label="Service Type">
              <FormSelect
                name="type"
                value={formik.values.type}
                onChange={formik.handleChange}
                searchable={false}
                options={[
                  { value: "Trial And Delivery", label: "Trial And Delivery" },
                  { value: "Custom Tailoring", label: "Custom Tailoring" },
                  { value: "Bespoke Sherwani", label: "Bespoke Sherwani" },
                ]}
              />
            </FormField>
            <FormField label="Initial Stage">
              <FormSelect
                name="stage"
                value={formik.values.stage}
                onChange={formik.handleChange}
                searchable={false}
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
            <FormField label="Customer Name">
              <FormInput
                name="customerName"
                value={formik.values.customerName}
                onChange={formik.handleChange}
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
              />
            </FormField>
          </div>
          <FormField label="Customer Address">
            <FormTextarea
              rows={2}
              name="customerAddress"
              value={formik.values.customerAddress}
              onChange={formik.handleChange}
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
              <FormField label="Item Name">
                <FormInput
                  value={draft.itemName}
                  onChange={(e) =>
                    setDraft({ ...draft, itemName: e.target.value })
                  }
                />
              </FormField>
              <FormField label="Barcode">
                <FormInput
                  value={draft.barcode}
                  onChange={(e) =>
                    setDraft({ ...draft, barcode: e.target.value })
                  }
                  placeholder="Scan tag"
                />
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
              <FormField label="Qty">
                <FormInput
                  type="number"
                  min={1}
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
          <FormField label="Measurement & Styling Notes">
            <FormTextarea
              rows={2}
              name="measurementDetails"
              value={formik.values.measurementDetails}
              onChange={formik.handleChange}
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
            }}
            className="btn-ghost px-4 py-2.5 text-xs"
          >
            Reset Form
          </button>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="btn-pine px-6 py-2.5 text-xs"
          >
            {formik.isSubmitting ? "Saving..." : "Save Tailoring Booking"}
          </button>
        </FormActionsBar>
      </form>
    </div>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Truck, Plus } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormActionsBar,
  FormDatePicker,
  FormField,
  FormInput,
  FormLineBuilder,
  FormSection,
  FormSelect,
} from "../../components/form/FormKit";

const schema = Yup.object({
  gatePassNo: Yup.string().trim().required("Gate Pass No is required"),
  sendTo: Yup.string().trim().required("Destination is required"),
  deliveryDate: Yup.string().required("Delivery date is required"),
  status: Yup.string().required("Status is required"),
});

export function GatePassPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState({
    barcode: "",
    itemName: "COAT",
    itemDesc: "",
    quantity: 1,
  });
  const [items, setItems] = useState([]);

  const formik = useFormik({
    initialValues: {
      gatePassNo: `GP-${Date.now().toString().slice(-6)}`,
      sendTo: "",
      deliveryDate: new Date().toISOString().slice(0, 10),
      status: "Dispatched",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        await apiClient.post("/gate-passes", { ...values, items });
        toast.success(`Gate pass ${values.gatePassNo} issued`);
        setItems([]);
        resetForm({
          values: {
            ...formik.initialValues,
            gatePassNo: `GP-${Date.now().toString().slice(-6)}`,
          },
        });
      } catch {
      } finally {
        setSubmitting(false);
      }
    },
  });

  const addLine = () => {
    if (!draft.barcode.trim()) return toast.error("Barcode is required");
    setItems((p) => [
      ...p,
      {
        ...draft,
        barcode: draft.barcode.trim(),
        quantity: Math.max(1, Number(draft.quantity || 1)),
      },
    ]);
    setDraft({ barcode: "", itemName: "COAT", itemDesc: "", quantity: 1 });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eef6f2] text-[#1b4332] grid place-items-center">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              New Gate Pass
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete GatePass schema with Formik + Yup validation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/reports/gate-passes")}
          className="btn-ghost px-3.5 py-2 text-xs"
        >
          Gate Pass Details →
        </button>
      </div>

      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="apex-card p-5 space-y-5"
      >
        <FormSection title="Dispatch Metadata">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <FormField
              label="Gate Pass No"
              required
              error={formik.touched.gatePassNo && formik.errors.gatePassNo}
            >
              <FormInput
                name="gatePassNo"
                value={formik.values.gatePassNo}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField
              label="Send To"
              required
              error={formik.touched.sendTo && formik.errors.sendTo}
            >
              <FormInput
                name="sendTo"
                value={formik.values.sendTo}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Workshop / Branch"
              />
            </FormField>
            <FormField
              label="Delivery Date"
              required
              error={formik.touched.deliveryDate && formik.errors.deliveryDate}
            >
              <FormDatePicker
                name="deliveryDate"
                value={formik.values.deliveryDate}
                onChange={formik.handleChange}
              />
            </FormField>
            <FormField label="Status" required>
              <FormSelect
                name="status"
                value={formik.values.status}
                onChange={formik.handleChange}
                searchable={false}
                options={[
                  { value: "Dispatched", label: "Dispatched" },
                  { value: "Pending", label: "Pending" },
                  { value: "Completed", label: "Completed" },
                ]}
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Outbound Articles">
          <FormLineBuilder
            title="Staged Articles"
            rows={items}
            columns={[
              { key: "barcode", label: "Barcode" },
              { key: "itemName", label: "Item Name" },
              { key: "itemDesc", label: "Item Description" },
              { key: "quantity", label: "Quantity" },
            ]}
            onRemove={(i) => setItems((p) => p.filter((_, idx) => idx !== i))}
          >
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
              <FormField label="Barcode">
                <FormInput
                  value={draft.barcode}
                  onChange={(e) =>
                    setDraft({ ...draft, barcode: e.target.value })
                  }
                  placeholder="Scan tag"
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
              <FormField label="Item Desc">
                <FormInput
                  value={draft.itemDesc}
                  onChange={(e) =>
                    setDraft({ ...draft, itemDesc: e.target.value })
                  }
                  placeholder="Color / Note"
                />
              </FormField>
              <FormField label="Quantity">
                <FormInput
                  type="number"
                  min={1}
                  value={draft.quantity}
                  onChange={(e) =>
                    setDraft({ ...draft, quantity: e.target.value })
                  }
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

        <FormActionsBar
          left={
            <span>
              Articles staged: <strong>{items.length}</strong>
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
            {formik.isSubmitting ? "Issuing..." : "Authorize Gate Pass"}
          </button>
        </FormActionsBar>
      </form>
    </div>
  );
}

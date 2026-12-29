import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Truck, Plus } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import { BarcodeLookupInput } from "../../components/form/BarcodeLookupInput";
import {
  FormActionsBar,
  FormDatePicker,
  FormField,
  FormInput,
  FormLineBuilder,
  FormSection,
  FormSelect,
} from "../../components/form/FormKit";

const VALID_STATUSES = ["Dispatched", "Pending", "Completed"];

const schema = Yup.object({
  gatePassNo: Yup.string()
    .trim()
    .min(3, "Gate Pass No must be at least 3 characters")
    .max(40, "Gate Pass No is too long")
    .required("Gate Pass No is required"),
  sendTo: Yup.string().trim().required("Destination is required"),
  deliveryDate: Yup.string().required("Delivery date is required"),
  status: Yup.string()
    .oneOf(VALID_STATUSES, "Invalid status selected")
    .required("Status is required"),
});

export function GatePassPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState({
    barcode: "",
    itemName: "",
    itemDesc: "",
    quantity: 1,
  });
  const [barcodeMeta, setBarcodeMeta] = useState(null);
  const [items, setItems] = useState([]);
  const [termOptions, setTermOptions] = useState([]);
  const [locations, setLocations] = useState([]);

  // Dropdown API se saare item terms aur locations fetch karein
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

    apiClient
      .get("/locations/dropdown")
      .then((res) => {
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : [];
        setLocations(list);
      })
      .catch(() => setLocations([]));
  }, []);

  const locationOptions = locations.map((loc) => ({
    value: loc.name || loc.code || String(loc._id),
    label: loc.name || loc.code || String(loc._id),
  }));

  const isNbc = draft.barcode.trim().toUpperCase() === "NBC";

  const formik = useFormik({
    initialValues: {
      gatePassNo: `GP-${Date.now().toString().slice(-6)}`,
      sendTo: "",
      deliveryDate: new Date().toISOString().slice(0, 10),
      status: "Dispatched",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      if (items.length === 0) {
        toast.error("Please add at least one article before submitting");
        setSubmitting(false);
        return;
      }

      try {
        const selectedLoc = locations.find(
          (loc) => (loc.name || loc.code || String(loc._id)) === values.sendTo,
        );

        await apiClient.post("/gate-passes", {
          gatePassNo: values.gatePassNo.trim(),
          sendTo: values.sendTo.trim(),
          deliveryDate: values.deliveryDate,
          status: values.status,
          locationId: selectedLoc?._id || "",
          items,
        });
        toast.success(`Gate pass ${values.gatePassNo} issued`);
        setItems([]);
        setBarcodeMeta(null);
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

  // Barcode API response: teeno keys milakar itemName banayein, itemDesc blank chhodein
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
      itemDesc: "",
    }));
  };

  const addLine = () => {
    const barcode = draft.barcode.trim();
    const itemName = draft.itemName.trim();
    const quantity = Number(draft.quantity);

    if (!barcode) return toast.error("Barcode is required");
    if (!itemName) return toast.error("Item Name is required");
    if (!Number.isInteger(quantity) || quantity < 1) {
      return toast.error("Quantity must be a whole number of at least 1");
    }

    setItems((p) => [
      ...p,
      {
        barcode,
        itemName,
        itemDesc: draft.itemDesc.trim(),
        quantity,
        ...(barcodeMeta ? { meta: barcodeMeta } : {}),
      },
    ]);
    setDraft({ barcode: "", itemName: "", itemDesc: "", quantity: 1 });
    setBarcodeMeta(null);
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
          onClick={() => navigate("/gate-passes/items")}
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
              <FormSelect
                name="sendTo"
                value={formik.values.sendTo}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                searchable={true}
                options={locationOptions}
                placeholder="Select location"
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
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField
              label="Status"
              required
              error={formik.touched.status && formik.errors.status}
            >
              <FormSelect
                name="status"
                value={formik.values.status}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                searchable={true}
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
              <FormField label="Item Desc">
                <FormInput
                  value={draft.itemDesc}
                  onChange={(e) =>
                    setDraft({ ...draft, itemDesc: e.target.value })
                  }
                  placeholder="Color / Note"
                />
              </FormField>
              <FormField label="Quantity" required>
                <FormInput
                  type="number"
                  min={1}
                  step={1}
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
              setBarcodeMeta(null);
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

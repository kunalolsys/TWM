import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Wand2, Plus } from "lucide-react";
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

const schema = Yup.object({
  alteringNo: Yup.string().trim().required("Altering No is required"),
  invoiceNo: Yup.string().trim(),
  receiptNo: Yup.string().trim(),
  tailorName: Yup.string().trim(),
  customerPhone: Yup.string()
    .trim()
    .matches(/^[0-9]{10}$/, "Enter a valid 10-digit phone number")
    .required("Customer phone is required"),
  customerEmail: Yup.string().trim().email("Enter a valid email"),
  balanceAmount: Yup.number().min(0, "Cannot be negative"),
});

export function AlterationBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("id");
  const [loadingEdit, setLoadingEdit] = useState(false);

  const [draft, setDraft] = useState({
    barcode: "",
    itemName: "",
    itemDesc: "",
    qty: 1,
    tailorName: "",
  });
  const [barcodeMeta, setBarcodeMeta] = useState(null);
  const [items, setItems] = useState([]);
  const [termOptions, setTermOptions] = useState([]);

  // Nayi dropdown API se saare item terms fetch karein (no listing API)
  useEffect(() => {
    apiClient
      .get("/terms/dropdown?kind=item")
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setTermOptions(list.map((t) => ({ value: t.name, label: t.name })));
      })
      .catch(() => setTermOptions([]));
  }, []);

  const isNbc = draft.barcode.trim().toUpperCase() === "NBC";

  const formik = useFormik({
    initialValues: {
      alteringNo: `AB-${Date.now().toString().slice(-6)}`,
      invoiceNo: "",
      receiptNo: "",
      tailorName: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      customerAddress: "",
      balanceAmount: 0,
      stage: "booked",
      measurementDetails: "",
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      const payload = {
        alteringNo: values.alteringNo,
        invoiceNo: values.invoiceNo,
        receiptNo: values.receiptNo,
        tailorName: values.tailorName || items[0]?.tailorName || "",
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
      };

      try {
        if (editId) {
          await apiClient.patch(`/alterations/${editId}`, payload);
          toast.success(`Alteration ${values.alteringNo} updated`);
          navigate("/alteration/queues");
        } else {
          await apiClient.post("/alterations", payload);
          toast.success(`Alteration ${values.alteringNo} saved`);
          setItems([]);
          setBarcodeMeta(null);
          resetForm({
            values: {
              ...formik.initialValues,
              alteringNo: `AB-${Date.now().toString().slice(-6)}`,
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
      .get(`/alterations/${editId}`)
      .then((res) => {
        const d = res?.data?.data || res?.data;
        if (!d) return;
        formik.setValues({
          alteringNo: d.alteringNo || "",
          invoiceNo: d.invoiceNo || "",
          receiptNo: d.receiptNo || "",
          tailorName: d.tailorName || "",
          customerName: d.customer?.name || "",
          customerPhone: d.customer?.phone || "",
          customerEmail: d.customer?.email || "",
          customerAddress: d.customer?.address || "",
          balanceAmount: Number(d.balanceAmount || 0),
          stage: d.stage || "booked",
          measurementDetails: d.measurementDetails || "",
        });
        setItems(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {
        toast.error("Failed to load alteration order");
      })
      .finally(() => setLoadingEdit(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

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
      itemDesc: "", // User khud enter karega
    }));
  };

  const addLine = () => {
    if (!draft.barcode.trim()) return toast.error("Barcode is required");
    if (!draft.itemName.trim()) return toast.error("Item Name is required");
    setItems((p) => [
      ...p,
      {
        ...draft,
        barcode: draft.barcode.trim(),
        qty: Math.max(1, Number(draft.qty || 1)),
        ...(barcodeMeta ? { meta: barcodeMeta } : {}),
      },
    ]);
    setDraft({
      barcode: "",
      itemName: "",
      itemDesc: "",
      qty: 1,
      tailorName: "",
    });
    setBarcodeMeta(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#fdf4ed] text-[#b45309] grid place-items-center">
            <Wand2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              {editId ? "Edit Alteration Order" : "Alteration Booking Form"}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete AlterationOrder schema with Formik + Yup validation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/alteration/queues")}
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
        <FormSection title="Reference & Assignment">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <FormField
              label="Altering No"
              required
              error={formik.touched.alteringNo && formik.errors.alteringNo}
            >
              <FormInput
                name="alteringNo"
                value={formik.values.alteringNo}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField label="Invoice No">
              <FormInput
                name="invoiceNo"
                value={formik.values.invoiceNo}
                onChange={formik.handleChange}
                placeholder="INV-2026-88"
              />
            </FormField>
            <FormField label="Receipt No">
              <FormInput
                name="receiptNo"
                value={formik.values.receiptNo}
                onChange={formik.handleChange}
                placeholder="RCP-01"
              />
            </FormField>
            <FormField label="Tailor Name">
              <FormInput
                name="tailorName"
                value={formik.values.tailorName}
                onChange={formik.handleChange}
                placeholder="Master Farooq"
              />
            </FormField>
            <FormField label={editId ? "Stage" : "Initial Stage"}>
              <FormSelect
                name="stage"
                value={formik.values.stage}
                onChange={formik.handleChange}
                searchable={true}
                options={[
                  { value: "booked", label: "Booked" },
                  { value: "altered", label: "Altered" },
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
            <FormField label="Balance Charges (₹)">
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

        <FormSection title="Alteration Garments">
          <FormLineBuilder
            title="Staged Garments"
            rows={items}
            columns={[
              { key: "barcode", label: "Barcode" },
              { key: "itemName", label: "Item Name" },
              { key: "itemDesc", label: "Description" },
              { key: "qty", label: "Qty" },
              { key: "tailorName", label: "Tailor" },
            ]}
            onRemove={(i) => setItems((p) => p.filter((_, idx) => idx !== i))}
          >
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
              <FormField label="Barcode">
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

              <FormField label="Item Name">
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

              <FormField label="Description">
                <FormInput
                  value={draft.itemDesc}
                  onChange={(e) =>
                    setDraft({ ...draft, itemDesc: e.target.value })
                  }
                  placeholder="Enter description"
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
              <FormField label="Tailor">
                <FormInput
                  value={draft.tailorName}
                  onChange={(e) =>
                    setDraft({ ...draft, tailorName: e.target.value })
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

        <FormField label="Measurement Details">
          <FormTextarea
            rows={2}
            name="measurementDetails"
            value={formik.values.measurementDetails}
            onChange={formik.handleChange}
            placeholder="Fitting notes..."
          />
        </FormField>

        <FormActionsBar
          left={
            <span>
              Staged items: <strong>{items.length}</strong>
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
                ? "Update Alteration"
                : "Submit Alteration"}
          </button>
        </FormActionsBar>
      </form>
    </div>
  );
}
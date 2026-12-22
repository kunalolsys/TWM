import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import { Receipt, Plus, FileSpreadsheet } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormActionsBar,
  FormDatePicker,
  FormField,
  FormInput,
  FormLineBuilder,
  FormPhoneInput,
  FormSection,
  FormSelect,
  FormToggle,
} from "../../components/form/FormKit";
import { currency } from "../../utils/formatters";

const schema = Yup.object({
  orderId: Yup.string().trim().required("Order ID is required"),
  customerName: Yup.string().trim(),
  customerPhone: Yup.string()
    .trim()
    .matches(/^[0-9]{10}$/, "Enter a valid 10-digit phone number")
    .required("Customer phone is required"),
  customerEmail: Yup.string().trim().email("Enter a valid email"),
  paymentMode: Yup.string().required("Payment mode is required"),
  cashierId: Yup.string().trim().required("Cashier ID is required"),
  ginesysInvoiceNo: Yup.string().trim(),
  status: Yup.string().required("Status is required"),
});

const EMPTY_DRAFT = {
  barcode: "",
  division: "",
  section: "",
  subSection: "",
  brand: "",
  lotNo: "",
  size: "",
  mrp: "",
  qty: 1,
  discountType: "Amount",
  discount: 0,
  salePrice: "",
  salesPerson: "",
  issue: "",
  remark: "",
};

export function ManualBillPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [items, setItems] = useState([]);

  const formik = useFormik({
    initialValues: {
      orderId: `MB-${Date.now().toString().slice(-6)}`,
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      paymentMode: "UPI",
      cashierId: "CASH-01",
      advanceAmount: 0,
      paidAmount: 0,
      ginesysInvoiceNo: "",
      ginesysInvoiceDate: "",
      status: "Pending",
      issueByHO: false,
    },
    validationSchema: schema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      if (!items.length) {
        toast.error("Stage at least one line item before saving");
        setSubmitting(false);
        return;
      }
      const gross = items.reduce(
        (s, i) => s + Number(i.mrp || 0) * Number(i.qty || 1),
        0,
      );
      const totalDiscount = items.reduce(
        (s, i) => s + Number(i.discount || 0),
        0,
      );
      const net = Math.max(0, gross - totalDiscount);
      try {
        await apiClient.post("/manual-bills", {
          orderId: values.orderId,
          customer: {
            name: values.customerName,
            phone: values.customerPhone,
            email: values.customerEmail,
          },
          paymentMode: values.paymentMode,
          cashierId: values.cashierId,
          advanceAmount: Number(values.advanceAmount || 0),
          paidAmount: Number(values.paidAmount || 0),
          netAmount: net,
          ginesysInvoiceNo: values.ginesysInvoiceNo.trim(),
          ginesysInvoiceDate: values.ginesysInvoiceDate || null,
          status: values.status,
          issueByHO: values.issueByHO,
          items,
        });
        toast.success(`Manual bill ${values.orderId} saved`);
        setItems([]);
        resetForm({
          values: {
            ...formik.initialValues,
            orderId: `MB-${Date.now().toString().slice(-6)}`,
          },
        });
      } catch {
      } finally {
        setSubmitting(false);
      }
    },
  });

  const gross = items.reduce(
    (s, i) => s + Number(i.mrp || 0) * Number(i.qty || 1),
    0,
  );
  const totalDiscount = items.reduce((s, i) => s + Number(i.discount || 0), 0);
  const net = Math.max(0, gross - totalDiscount);
  const balanceDue = Math.max(
    0,
    net -
      Number(formik.values.advanceAmount || 0) -
      Number(formik.values.paidAmount || 0),
  );

  const addLine = () => {
    if (!draft.barcode.trim())
      return toast.error("Article barcode is required");
    const qty = Math.max(1, Number(draft.qty || 1));
    const mrp = Math.max(0, Number(draft.mrp || 0));
    const discount = Math.max(0, Number(draft.discount || 0));
    const computedSale =
      draft.salePrice !== ""
        ? Number(draft.salePrice)
        : Math.max(0, mrp * qty - discount);
    setItems((p) => [
      ...p,
      {
        ...draft,
        barcode: draft.barcode.trim(),
        brand: draft.brand.trim() || "HIMAIRA",
        qty,
        mrp,
        discount,
        salePrice: computedSale,
      },
    ]);
    setDraft(EMPTY_DRAFT);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#52b788] grid place-items-center">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">
              Add Manual Bill
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete ManualBill schema with item-level attributes & Ginesys
              sync
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/reports/manual-bills")}
          className="btn-ghost px-3.5 py-2 text-xs"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" /> Manual Bill Report
        </button>
      </div>

      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="apex-card p-5 space-y-5"
      >
        <FormSection
          title="Customer & Invoice Metadata"
          description="Order ID, customer contact, cashier, and Ginesys invoice details"
        >
          <div className="flex justify-end mb-1">
            <FormToggle
              checked={formik.values.issueByHO}
              onChange={(val) => formik.setFieldValue("issueByHO", val)}
              label="Issued by Head Office (HO)"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <FormField
              label="Order ID"
              required
              error={formik.touched.orderId && formik.errors.orderId}
            >
              <FormInput
                name="orderId"
                value={formik.values.orderId}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField label="Customer Name">
              <FormInput
                name="customerName"
                value={formik.values.customerName}
                onChange={formik.handleChange}
                placeholder="Aarav Sharma"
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
            <FormField label="Payment Mode" required>
              <FormSelect
                name="paymentMode"
                value={formik.values.paymentMode}
                onChange={formik.handleChange}
                searchable={false}
                options={[
                  { value: "UPI", label: "UPI / QR" },
                  { value: "Cash", label: "Cash" },
                  { value: "Card", label: "Card" },
                  { value: "Split", label: "Split Settlement" },
                ]}
              />
            </FormField>
            <FormField
              label="Cashier ID"
              required
              error={formik.touched.cashierId && formik.errors.cashierId}
            >
              <FormInput
                name="cashierId"
                value={formik.values.cashierId}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </FormField>
            <FormField label="Bill Status" required>
              <FormSelect
                name="status"
                value={formik.values.status}
                onChange={formik.handleChange}
                searchable={false}
                options={[
                  { value: "Pending", label: "Pending" },
                  { value: "Completed", label: "Completed" },
                  { value: "Processing", label: "Processing" },
                ]}
              />
            </FormField>
            <FormField label="Ginesys Invoice No">
              <FormInput
                name="ginesysInvoiceNo"
                value={formik.values.ginesysInvoiceNo}
                onChange={formik.handleChange}
                placeholder="GIN-2026-0041"
              />
            </FormField>
            <FormField label="Ginesys Invoice Date">
              <FormDatePicker
                name="ginesysInvoiceDate"
                value={formik.values.ginesysInvoiceDate}
                onChange={formik.handleChange}
                placeholder="Select date"
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection
          title="Article Line Items"
          description="All ManualBill item fields synced with backend schema"
        >
          <FormLineBuilder
            title="Staged Bill Items"
            rows={items}
            columns={[
              { key: "barcode", label: "Barcode" },
              { key: "division", label: "Division" },
              { key: "brand", label: "Brand" },
              { key: "size", label: "Size" },
              { key: "qty", label: "Qty" },
              { key: "mrp", label: "MRP", render: (v) => currency(v) },
              { key: "discount", label: "Disc", render: (v) => currency(v) },
              {
                key: "salePrice",
                label: "Sale Price",
                render: (v) => currency(v),
              },
            ]}
            onRemove={(idx) => setItems((p) => p.filter((_, i) => i !== idx))}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <FormField label="Barcode" required>
                <FormInput
                  value={draft.barcode}
                  onChange={(e) =>
                    setDraft({ ...draft, barcode: e.target.value })
                  }
                  placeholder="Scan barcode"
                />
              </FormField>
              <FormField label="Division">
                <FormInput
                  value={draft.division}
                  onChange={(e) =>
                    setDraft({ ...draft, division: e.target.value })
                  }
                  placeholder="Menswear"
                />
              </FormField>
              <FormField label="Section">
                <FormInput
                  value={draft.section}
                  onChange={(e) =>
                    setDraft({ ...draft, section: e.target.value })
                  }
                  placeholder="Ethnic"
                />
              </FormField>
              <FormField label="Sub Section">
                <FormInput
                  value={draft.subSection}
                  onChange={(e) =>
                    setDraft({ ...draft, subSection: e.target.value })
                  }
                  placeholder="Kurta"
                />
              </FormField>
              <FormField label="Brand">
                <FormInput
                  value={draft.brand}
                  onChange={(e) =>
                    setDraft({ ...draft, brand: e.target.value })
                  }
                  placeholder="HIMAIRA"
                />
              </FormField>
              <FormField label="Lot No">
                <FormInput
                  value={draft.lotNo}
                  onChange={(e) =>
                    setDraft({ ...draft, lotNo: e.target.value })
                  }
                  placeholder="LOT-01"
                />
              </FormField>
              <FormField label="Size">
                <FormInput
                  value={draft.size}
                  onChange={(e) => setDraft({ ...draft, size: e.target.value })}
                  placeholder="40 / L"
                />
              </FormField>
              <FormField label="MRP (₹)">
                <FormInput
                  type="number"
                  min={0}
                  value={draft.mrp}
                  onChange={(e) => setDraft({ ...draft, mrp: e.target.value })}
                  placeholder="0"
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
              <FormField label="Discount Type">
                <FormSelect
                  value={draft.discountType}
                  onChange={(e) =>
                    setDraft({ ...draft, discountType: e.target.value })
                  }
                  searchable={false}
                  options={[
                    { value: "Amount", label: "Flat Amount (₹)" },
                    { value: "Percent", label: "Percentage (%)" },
                  ]}
                />
              </FormField>
              <FormField label="Discount Value">
                <FormInput
                  type="number"
                  min={0}
                  value={draft.discount}
                  onChange={(e) =>
                    setDraft({ ...draft, discount: e.target.value })
                  }
                />
              </FormField>
              <FormField label="Sale Price (₹)">
                <FormInput
                  type="number"
                  min={0}
                  value={draft.salePrice}
                  onChange={(e) =>
                    setDraft({ ...draft, salePrice: e.target.value })
                  }
                  placeholder="Auto"
                />
              </FormField>
              <FormField label="Sales Person">
                <FormInput
                  value={draft.salesPerson}
                  onChange={(e) =>
                    setDraft({ ...draft, salesPerson: e.target.value })
                  }
                  placeholder="Staff name"
                />
              </FormField>
              <FormField label="Issue">
                <FormInput
                  value={draft.issue}
                  onChange={(e) =>
                    setDraft({ ...draft, issue: e.target.value })
                  }
                  placeholder="Optional"
                />
              </FormField>
              <FormField label="Remark">
                <FormInput
                  value={draft.remark}
                  onChange={(e) =>
                    setDraft({ ...draft, remark: e.target.value })
                  }
                  placeholder="Note"
                />
              </FormField>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addLine}
                className="btn-pine px-4 py-2 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line Item
              </button>
            </div>
          </FormLineBuilder>
        </FormSection>

        <FormSection title="Settlement Summary">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <FormField label="Advance Amount (₹)">
              <FormInput
                type="number"
                min={0}
                name="advanceAmount"
                value={formik.values.advanceAmount}
                onChange={formik.handleChange}
              />
            </FormField>
            <FormField label="Paid Amount (₹)">
              <FormInput
                type="number"
                min={0}
                name="paidAmount"
                value={formik.values.paidAmount}
                onChange={formik.handleChange}
              />
            </FormField>
            <div className="p-3 rounded-xl bg-[var(--bg-subtle)] text-xs tabular-nums">
              <div className="text-[var(--text-secondary)]">Net Payable</div>
              <div className="text-lg font-display font-semibold text-[#1b4332] dark:text-[#52b788]">
                {currency(net)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#fdf4ed] text-xs tabular-nums">
              <div className="text-[#92400e]">Remaining Balance</div>
              <div className="text-lg font-display font-semibold text-[#b45309]">
                {currency(balanceDue)}
              </div>
            </div>
          </div>
        </FormSection>

        <FormActionsBar
          left={
            <span>
              Gross: <strong>{currency(gross)}</strong> • Discount:{" "}
              <strong>{currency(totalDiscount)}</strong>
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
            {formik.isSubmitting ? "Saving..." : "Save Manual Bill"}
          </button>
        </FormActionsBar>
      </form>
    </div>
  );
}

import { motion } from "framer-motion";

export function FormField({ label, required, error, children, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
      className={`flex flex-col gap-1.5 ${className}`}
    >
      {label && (
        <label className="text-xs font-medium text-[var(--text-secondary)]">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error && <span className="text-[11px] text-rose-500">{error}</span>}
    </motion.div>
  );
}

const inputCls =
  "w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-violet-500/15 transition";

export const FormInput = (props) => <input {...props} className={`${inputCls} ${props.className || ""}`} />;
export const FormTextarea = (props) => <textarea {...props} className={`${inputCls} ${props.className || ""}`} />;
export const FormSelect = ({ options = [], ...props }) => (
  <select {...props} className={`${inputCls} ${props.className || ""}`}>
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
);

export function FormLineBuilder({ rows, columns, onRemove, children }) {
  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-4">
      {children}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <table className="w-full text-sm tabular-nums">
          <thead className="bg-[var(--bg-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-3.5 py-2.5 text-left font-semibold">
                  {c.label}
                </th>
              ))}
              <th className="px-3.5 py-2.5 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="p-5 text-center text-xs text-[var(--text-secondary)]">
                  No line items added yet.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className="border-t border-[var(--border-hairline)]">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3.5 py-2.5">
                      {r[c.key]}
                    </td>
                  ))}
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onRemove(i)}
                      className="text-xs font-medium text-rose-500 hover:underline"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

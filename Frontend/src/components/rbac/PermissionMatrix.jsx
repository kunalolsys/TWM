import { Check, Minus, Ban } from "lucide-react";

const ACTION_LABELS = {
  read: "Read",
  create: "Create",
  update: "Update",
  delete: "Delete",
  import: "Import",
  export: "Export",
};

/**
 * mode="role": boolean checkboxes (true / false)
 * mode="override": 3-state toggle
 *   - undefined (Inherit from Role)
 *   - true (Force Allow)
 *   - false (Force Deny)
 */
export function PermissionMatrix({
  modules = [],
  actions = ["read", "create", "update", "delete", "import", "export"],
  value = [], // [{ module, actions: { read, create, ... } }]
  onChange,
  mode = "role",
  rolePermissions = [], // override mode mein role ki base value dikhane ke liye
  disabled = false,
}) {
  const getModuleEntry = (list, modKey) =>
    (Array.isArray(list) ? list : []).find((p) => p.module === modKey)
      ?.actions || {};

  const getRoleBaseValue = (modKey, act) =>
    Boolean(getModuleEntry(rolePermissions, modKey)?.[act]);

  const setAction = (modKey, act, nextVal) => {
    if (disabled) return;
    const list = Array.isArray(value) ? [...value] : [];
    const idx = list.findIndex((p) => p.module === modKey);

    if (idx === -1) {
      list.push({
        module: modKey,
        actions: { [act]: nextVal },
      });
    } else {
      const nextActions = { ...(list[idx].actions || {}) };
      if (nextVal === undefined) delete nextActions[act];
      else nextActions[act] = nextVal;
      list[idx] = { ...list[idx], actions: nextActions };
    }

    onChange?.(list);
  };

  const toggleRowAll = (modKey) => {
    if (disabled || mode !== "role") return;
    const current = getModuleEntry(value, modKey);
    const allChecked = actions.every((a) => Boolean(current[a]));
    const nextActions = {};
    actions.forEach((a) => {
      nextActions[a] = !allChecked;
    });

    const list = Array.isArray(value) ? [...value] : [];
    const idx = list.findIndex((p) => p.module === modKey);
    if (idx === -1) list.push({ module: modKey, actions: nextActions });
    else list[idx] = { ...list[idx], actions: nextActions };
    onChange?.(list);
  };

  const cycleOverride = (modKey, act) => {
    if (disabled) return;
    const current = getModuleEntry(value, modKey)[act];
    // undefined -> true (Allow) -> false (Deny) -> undefined (Inherit)
    const nextVal =
      current === undefined ? true : current === true ? false : undefined;
    setAction(modKey, act, nextVal);
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <th className="px-4 py-3 text-left text-[10.5px] font-bold uppercase tracking-wider border-b border-[var(--border-hairline)]">
              Module
            </th>
            {actions.map((act) => (
              <th
                key={act}
                className="px-3 py-3 text-center text-[10.5px] font-bold uppercase tracking-wider border-b border-[var(--border-hairline)] whitespace-nowrap"
              >
                {ACTION_LABELS[act] || act}
              </th>
            ))}
            {mode === "role" && (
              <th className="px-3 py-3 text-center text-[10.5px] font-bold uppercase tracking-wider border-b border-[var(--border-hairline)]">
                All
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {modules.map((mod) => {
            const current = getModuleEntry(value, mod.key);
            const allChecked = actions.every((a) => Boolean(current[a]));

            return (
              <tr
                key={mod.key}
                className="border-b last:border-b-0 border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]/30 transition"
              >
                <td className="px-4 py-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                  {mod.label}
                  <span className="ml-1.5 text-[10px] font-normal text-[var(--text-secondary)]">
                    ({mod.key})
                  </span>
                </td>

                {actions.map((act) => {
                  if (mode === "role") {
                    const checked = Boolean(current[act]);
                    return (
                      <td key={act} className="px-3 py-3 text-center">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => setAction(mod.key, act, !checked)}
                          className={`w-6 h-6 rounded-lg border inline-grid place-items-center transition ${
                            checked
                              ? "bg-[#1b4332] border-[#1b4332] text-white"
                              : "border-[var(--border-hairline)] hover:border-[#1b4332]/60"
                          } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                    );
                  }

                  // Override 3-state mode
                  const overrideVal = current[act];
                  const baseVal = getRoleBaseValue(mod.key, act);
                  const isAllow = overrideVal === true;
                  const isDeny = overrideVal === false;

                  return (
                    <td key={act} className="px-3 py-3 text-center">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => cycleOverride(mod.key, act)}
                        title={
                          isAllow
                            ? "Forced Allow (click to Deny)"
                            : isDeny
                              ? "Forced Deny (click to Inherit)"
                              : `Inherit from Role: ${baseVal ? "Allow" : "Deny"} (click to Override)`
                        }
                        className={`w-7 h-7 rounded-lg border inline-grid place-items-center transition ${
                          isAllow
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : isDeny
                              ? "bg-rose-600 border-rose-600 text-white"
                              : baseVal
                                ? "bg-[#eef6f2] border-[#1b4332]/30 text-[#1b4332] dark:bg-[#1b4332]/25 dark:text-[#74c69d]"
                                : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        {isAllow ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : isDeny ? (
                          <Ban className="w-3.5 h-3.5" />
                        ) : (
                          <Minus className="w-3 h-3 opacity-60" />
                        )}
                      </button>
                    </td>
                  );
                })}

                {mode === "role" && (
                  <td className="px-3 py-3 text-center">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleRowAll(mod.key)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${
                        allChecked
                          ? "bg-[#1b4332]/15 text-[#1b4332] dark:text-[#74c69d]"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {allChecked ? "Clear" : "All"}
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {mode === "override" && (
        <div className="px-4 py-2.5 bg-[var(--bg-subtle)]/40 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-emerald-600 text-white grid place-items-center">
              <Check className="w-2.5 h-2.5" />
            </span>
            Force Allow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-rose-600 text-white grid place-items-center">
              <Ban className="w-2.5 h-2.5" />
            </span>
            Force Deny
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-[#eef6f2] border border-[#1b4332]/30 text-[#1b4332] grid place-items-center">
              <Minus className="w-2.5 h-2.5" />
            </span>
            Inherit (Role Allowed)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)] grid place-items-center">
              <Minus className="w-2.5 h-2.5 opacity-60" />
            </span>
            Inherit (Role Denied)
          </span>
        </div>
      )}
    </div>
  );
}

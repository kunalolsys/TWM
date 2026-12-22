import { useState } from "react";
import { toast } from "sonner";
import { Cpu, Play } from "lucide-react";
import { apiClient } from "../../api/apiClient";
import {
  FormField,
  FormInput,
  FormSelect,
} from "../../components/form/FormKit";

const RESOURCES = [
  "manual-bills",
  "tailoring",
  "alterations",
  "gate-passes",
  "returns",
  "compare-bills",
  "locations",
  "terms",
  "expense-heads",
  "users",
];

export function MediatorConsolePage() {
  const [resource, setResource] = useState("manual-bills");
  const [action, setAction] = useState("list");
  const [target, setTarget] = useState("mongodb");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(10);
  const [latency, setLatency] = useState(null);
  const [output, setOutput] = useState(null);
  const [running, setRunning] = useState(false);

  const runQuery = async (e) => {
    e?.preventDefault();
    setRunning(true);
    const t0 = performance.now();
    try {
      const res = await apiClient.post("/query", {
        resource,
        action,
        target,
        search: search.trim(),
        limit: Number(limit || 10),
      });
      setLatency(Math.round(performance.now() - t0));
      setOutput(res);
      toast.success(`Mediated ${resource} → ${res?.target || target}`);
    } catch (err) {
      setLatency(Math.round(performance.now() - t0));
      setOutput({ ok: false, error: err?.message || "Query failed" });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eef6f2] dark:bg-indigo-500/15 text-[#1b4332] dark:text-[#52b788] grid place-items-center">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold">
              Universal API Query Mediator Console
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Test live mediated queries across MongoDB, MySQL, Postgres, SQL &
              REST dialects via POST /api/query
            </p>
          </div>
        </div>
        {latency !== null && (
          <span className="apex-pill bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 tabular-nums">
            Round-trip: {latency} ms
          </span>
        )}
      </div>

      <form
        onSubmit={runQuery}
        className="apex-card p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
      >
        <FormField label="Resource">
          <FormSelect
            value={resource}
            onChange={(e) => setResource(e.target.value)}
            options={RESOURCES.map((r) => ({ value: r, label: r }))}
          />
        </FormField>
        <FormField label="Action">
          <FormSelect
            value={action}
            onChange={(e) => setAction(e.target.value)}
            options={[
              { value: "list", label: "list" },
              { value: "count", label: "count" },
            ]}
          />
        </FormField>
        <FormField label="Target Dialect">
          <FormSelect
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            options={["mongodb", "mysql", "postgres", "sql", "rest"].map(
              (t) => ({
                value: t,
                label: t,
              }),
            )}
          />
        </FormField>
        <FormField label="Search Keyword">
          <FormInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Optional search..."
          />
        </FormField>
        <FormField label="Limit">
          <FormInput
            type="number"
            min={1}
            max={100}
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />
        </FormField>
        <button
          type="submit"
          disabled={running}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#1b4332] to-[#2d6a4f] text-white shadow-apex-lg hover:opacity-95 disabled:opacity-60 transition"
        >
          <Play className="w-3.5 h-3.5" /> {running ? "Running..." : "Execute"}
        </button>
      </form>

      <div className="apex-card p-5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Mediated Response Payload
        </div>
        <pre className="text-xs rounded-xl bg-[var(--bg-subtle)] p-4 overflow-x-auto font-mono leading-relaxed max-h-[460px]">
          {output
            ? JSON.stringify(output, null, 2)
            : "Click Execute above to inspect the live response from /api/query."}
        </pre>
      </div>
    </div>
  );
}

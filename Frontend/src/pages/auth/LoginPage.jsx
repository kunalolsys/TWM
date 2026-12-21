import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { useAuth } from "../../auth/AuthContext";
import { FormField, FormInput } from "../../components/form/FormKit";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(form);
      toast.success("Signed in to HIMAIRA ERP");
      navigate("/", { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center p-4 bg-[var(--bg-canvas)]">
      <form
        onSubmit={onSubmit}
        className="card-surface w-full max-w-md rounded-2xl p-7 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-teal-400 grid place-items-center text-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">HIMAIRA ERP</h1>
            <p className="text-xs text-[var(--text-secondary)]">Sign in to branch-scoped workspace</p>
          </div>
        </div>

        <FormField label="Username or Email" required>
          <FormInput
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="superadmin"
            required
          />
        </FormField>

        <FormField label="Password" required>
          <FormInput
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
            required
          />
        </FormField>

        <button
          disabled={submitting}
          className="w-full py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-white hover:opacity-95 disabled:opacity-60 transition"
        >
          {submitting ? "Signing in..." : "Log in"}
        </button>
      </form>
    </div>
  );
}

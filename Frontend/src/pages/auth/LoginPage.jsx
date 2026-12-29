import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import {
  Leaf,
  ArrowRight,
  User,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Loader2,
  Building2,
  Scissors,
  Receipt,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../../auth/AuthContext";
import {
  FormField,
  FormInput,
  FormToggle,
} from "../../components/form/FormKit";

const loginSchema = Yup.object({
  username: Yup.string().trim().required("Username or email is required"),
  password: Yup.string()
    .min(4, "Password must be at least 4 characters")
    .required("Password is required"),
});

const FEATURES = [
  {
    icon: Receipt,
    title: "Manual Billing & Ginesys Sync",
    desc: "Real-time item attributes, discounts, HO issues & reconciliation",
  },
  {
    icon: Scissors,
    title: "6-Stage Tailoring & Alterations",
    desc: "Track garments from booking through trial, QC, and delivery",
  },
  {
    icon: Building2,
    title: "Multi-Branch RBAC Control",
    desc: "Location-scoped access with role permissions, gate passes & reports",
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState("");

  const formik = useFormik({
    initialValues: { username: "", password: "", remember: true },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setAuthError("");
      try {
        await login({
          username: values.username.trim(),
          password: values.password,
        });
        toast.success("Welcome back to HIMAIRA Atelier");
        navigate("/", { replace: true });
      } catch (err) {
        setAuthError(
          err?.message || "Invalid username or password. Please try again.",
        );
      } finally {
        setSubmitting(false);
      }
    },
  });

  const fillDemo = () => {
    setAuthError("");
    formik.setValues({
      username: "superadmin",
      password: "Admin@123",
      remember: true,
    });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Left Brand Editorial Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-12 xl:p-16 bg-[#1b4332] text-[#f8f7f3] relative overflow-hidden">
        {/* Ambient lighting & subtle editorial grid */}
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, #f8f7f3 1px, transparent 1px), linear-gradient(to bottom, #f8f7f3 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute -right-28 -top-28 w-[420px] h-[420px] rounded-full bg-[#2d6a4f]/50 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 bottom-0 w-[340px] h-[340px] rounded-full bg-[#b45309]/25 blur-3xl pointer-events-none" />

        {/* Brand Mark */}
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/12 border border-white/15 backdrop-blur-md grid place-items-center shadow-lg">
              <Leaf className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <div className="font-display font-bold text-xl leading-none tracking-tight">
                HIMAIRA
              </div>
              <div className="text-[10.5px] uppercase tracking-[0.24em] text-emerald-100/75 mt-1">
                Atelier ERP
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-emerald-50 backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
            System Operational
          </span>
        </div>

        {/* Hero Copy & Feature Cards */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-8 max-w-xl relative z-10"
        >
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#b45309]/25 border border-amber-300/30 text-[11px] font-semibold text-amber-100">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
              Enterprise Security &amp; RBAC Active
            </span>
            <h1 className="text-4xl xl:text-5xl font-display font-semibold leading-[1.12] tracking-tight">
              Crafted control for retail billing &amp; tailoring studios.
            </h1>
            <p className="text-sm text-emerald-100/75 leading-relaxed max-w-md">
              One calm, unified ledger for manual billing, bespoke tailoring
              queues, alterations, gate passes, and multi-store reconciliation.
            </p>
          </div>

          <div className="space-y-3">
            {FEATURES.map((f, idx) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + idx * 0.08, duration: 0.35 }}
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-sm"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/10 text-amber-200 grid place-items-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {f.title}
                    </div>
                    <div className="text-xs text-emerald-100/70 mt-0.5">
                      {f.desc}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom Stats Bar */}
        <div className="relative z-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-emerald-100/70">
          <div className="flex items-center gap-6 tabular-nums">
            <div>
              <div className="text-base font-display font-semibold text-white">
                5+
              </div>
              <div className="text-[10.5px] uppercase tracking-wider opacity-75">
                Branches
              </div>
            </div>
            <div className="w-px h-7 bg-white/15" />
            <div>
              <div className="text-base font-display font-semibold text-white">
                6-Stage
              </div>
              <div className="text-[10.5px] uppercase tracking-wider opacity-75">
                Workflow
              </div>
            </div>
            <div className="w-px h-7 bg-white/15" />
            <div>
              <div className="text-base font-display font-semibold text-white">
                JWT
              </div>
              <div className="text-[10.5px] uppercase tracking-wider opacity-75">
                Protected
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>HIMAIRA Enterprise Cloud • Agra HQ</span>
          </div>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center justify-center p-6 sm:p-10 relative">
        {/* Mobile Brand Header */}
        <div className="flex lg:hidden items-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#1b4332] text-[#f8f7f3] grid place-items-center shadow-sm">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-lg leading-none">
              HIMAIRA
            </div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)] mt-0.5">
              Atelier ERP
            </div>
          </div>
        </div>

        <motion.form
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          onSubmit={formik.handleSubmit}
          noValidate
          className="apex-card w-full max-w-md p-7 sm:p-9 space-y-6"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b45309]">
              Workspace Access
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight">
              Welcome back
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Sign in with your registered credentials to continue to HIMAIRA
              Atelier.
            </p>
          </div>

          {authError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </motion.div>
          )}

          <div className="space-y-4">
            <FormField
              label="Username or Email"
              required
              error={formik.touched.username && formik.errors.username}
            >
              <FormInput
                icon={User}
                name="username"
                value={formik.values.username}
                onChange={(e) => {
                  if (authError) setAuthError("");
                  formik.handleChange(e);
                }}
                onBlur={formik.handleBlur}
                placeholder="superadmin"
                autoComplete="username"
                autoFocus
              />
            </FormField>

            <FormField
              label="Password"
              required
              error={formik.touched.password && formik.errors.password}
            >
              <FormInput
                icon={Lock}
                name="password"
                type="password"
                value={formik.values.password}
                onChange={(e) => {
                  if (authError) setAuthError("");
                  formik.handleChange(e);
                }}
                onBlur={formik.handleBlur}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </FormField>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <FormToggle
              checked={formik.values.remember}
              onChange={(val) => formik.setFieldValue("remember", val)}
              label="Keep me signed in"
            />
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#b45309]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              JWT Secured
            </span>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.99 }}
            disabled={formik.isSubmitting}
            className="btn-pine w-full py-3 rounded-xl text-sm shadow-sm"
          >
            {formik.isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>Sign in to HIMAIRA</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </motion.button>

          {/* Demo Credentials Helper */}
          <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="text-[var(--text-secondary)]">
              Demo access:{" "}
              <span className="font-mono text-[var(--text-primary)] font-medium">
                superadmin
              </span>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="px-2.5 py-1 rounded-lg bg-[#eef6f2] dark:bg-[#1b4332]/30 text-[#1b4332] dark:text-[#74c69d] font-semibold hover:bg-[#d6e9df] dark:hover:bg-[#1b4332]/50 transition"
            >
              Fill Demo Credentials
            </button>
          </div>
        </motion.form>

        <p className="mt-6 text-[11px] text-[var(--text-secondary)] text-center">
          &copy; {new Date().getFullYear()} HIMAIRA Atelier. Authorized
          personnel only.
        </p>
      </div>
    </div>
  );
}

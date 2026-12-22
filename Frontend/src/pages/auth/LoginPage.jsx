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

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: { username: "", password: "", remember: true },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        await login({
          username: values.username.trim(),
          password: values.password,
        });
        toast.success("Welcome back to HIMAIRA Atelier");
        navigate("/", { replace: true });
      } catch {
        // handled by apiClient interceptor
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[var(--bg-canvas)]">
      {/* Left Brand Editorial Panel */}
      <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-12 bg-[#1b4332] text-[#f8f7f3] relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-[#2d6a4f]/40 blur-3xl" />
        <div className="absolute -left-20 bottom-10 w-72 h-72 rounded-full bg-[#b45309]/25 blur-3xl" />

        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur grid place-items-center">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-lg leading-none">
              HIMAIRA
            </div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-emerald-100/80 mt-1">
              Atelier ERP v11
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6 max-w-lg relative z-10"
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-emerald-50">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" /> Enterprise
            Security & RBAC Active
          </span>
          <h1 className="text-4xl xl:text-5xl font-display font-semibold leading-tight">
            Crafted control for retail billing & tailoring studios.
          </h1>
          <div className="space-y-3 text-sm text-emerald-50/90">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Real-time Manual Billing & Ginesys reconciliation</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>6-Stage Tailoring & Alteration workflow tracking</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Formik + Yup validation & persisted table preferences</span>
            </div>
          </div>
        </motion.div>

        <div className="text-xs text-emerald-100/60 relative z-10 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          HIMAIRA Enterprise Cloud • Agra HQ
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:col-span-6 grid place-items-center p-6 sm:p-12">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={formik.handleSubmit}
          noValidate
          className="apex-card w-full max-w-md p-8 sm:p-10 space-y-6"
        >
          <div className="space-y-1.5">
            <h2 className="text-2xl font-display font-semibold">
              Sign in to workspace
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter your registered credentials to access the ERP dashboard.
            </p>
          </div>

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
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="superadmin"
                autoComplete="username"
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
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </FormField>
          </div>

          <div className="flex items-center justify-between pt-1">
            <FormToggle
              checked={formik.values.remember}
              onChange={(val) => formik.setFieldValue("remember", val)}
              label="Keep me signed in"
            />
            <span className="text-[11px] font-medium text-[#b45309]">
              Protected by JWT
            </span>
          </div>

          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="btn-pine w-full py-3 rounded-xl text-sm shadow-sm"
          >
            <span>
              {formik.isSubmitting ? "Authenticating..." : "Sign in to HIMAIRA"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Demo Admin Credentials:</span>
            <button
              type="button"
              onClick={() => {
                formik.setFieldValue("username", "superadmin");
                formik.setFieldValue("password", "Admin@123");
              }}
              className="font-semibold text-[#1b4332] dark:text-[#52b788] hover:underline"
            >
              Fill superadmin / Admin@123
            </button>
          </div>
        </motion.form>
      </div>
    </div>
  );
}

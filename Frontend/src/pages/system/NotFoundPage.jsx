import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Compass, Home } from "lucide-react";

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-[70vh] grid place-items-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="apex-card max-w-md w-full p-8 text-center space-y-5"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#fdf4ed] text-[#b45309] grid place-items-center mx-auto">
          <Compass className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b45309]">
            Error 404
          </p>
          <h1 className="text-3xl font-display font-semibold">
            Page not found
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Ye route ya module abhi exist nahi karta ya move ho gaya hai.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-ghost px-4 py-2 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Go Back
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="btn-pine px-4 py-2 text-xs"
          >
            <Home className="w-3.5 h-3.5" /> Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );
}

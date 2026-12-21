import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { useTheme } from "./hooks/useTheme";
import { AppWrapper } from "./components/common/AppWrapper";
import { ProtectedRoute } from "./components/common/ProtectedRoute";
import { AppShell } from "./components/common/AppShell";
import { LoginPage } from "./pages/auth/LoginPage";
import { OverviewPage } from "./pages/dashboard/OverviewPage";
import { ManualBillPage } from "./pages/operations/ManualBillPage";
import { TailoringBookingPage } from "./pages/operations/TailoringBookingPage";
import { AlterationBookingPage } from "./pages/operations/AlterationBookingPage";
import { GatePassPage } from "./pages/operations/GatePassPage";
import { ReturnScanPage } from "./pages/operations/ReturnScanPage";
import { AddressesPage } from "./pages/masters/AddressesPage";
import { TermsPage } from "./pages/masters/TermsPage";
import { ExpenseHeadsPage } from "./pages/masters/ExpenseHeadsPage";
import { UsersPage } from "./pages/users/UsersPage";
import { ReportPage } from "./pages/reports/ReportPage";
import {
  BILL_COLS,
  TAILORING_COLS,
  ALTERATION_COLS,
  COMPARE_COLS,
  GATEPASS_COLS,
  ORDER_ITEM_COLS,
  RETURN_COLS,
} from "./config/reportColumns";
import "./theme/tokens.css";

export default function App() {
  const { theme, toggleTheme } = useTheme();

  return (
    <AuthProvider>
      <BrowserRouter>
        <AppWrapper theme={theme}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell theme={theme} onToggleTheme={toggleTheme} />}>
                <Route index element={<OverviewPage />} />
                <Route path="/billing/new" element={<ManualBillPage />} />
                <Route path="/tailoring/new" element={<TailoringBookingPage />} />
                <Route path="/alteration/new" element={<AlterationBookingPage />} />
                <Route path="/gate-passes/new" element={<GatePassPage />} />
                <Route path="/returns/scan" element={<ReturnScanPage />} />
                <Route path="/tailoring/queues/:stage" element={<ReportPage type="tailoring" title="Tailoring Queue" columns={TAILORING_COLS} />} />
                <Route path="/alteration/queues/:stage" element={<ReportPage type="alterations" title="Alteration Queue" columns={ALTERATION_COLS} />} />
                <Route path="/gate-passes/items" element={<ReportPage type="gate-passes" title="Gate Pass Items" columns={GATEPASS_COLS} />} />
                <Route path="/reports/manual-bills" element={<ReportPage type="manual-bills" title="Manual Bill Report" columns={BILL_COLS} />} />
                <Route path="/reports/order-items" element={<ReportPage type="order-items" title="Order Items Report" columns={ORDER_ITEM_COLS} />} />
                <Route path="/reports/tailoring" element={<ReportPage type="tailoring" title="Tailoring Report" columns={TAILORING_COLS} />} />
                <Route path="/reports/alterations" element={<ReportPage type="alterations" title="Alteration Report" columns={ALTERATION_COLS} />} />
                <Route path="/reports/gate-passes" element={<ReportPage type="gate-passes" title="Gate Pass Report" columns={GATEPASS_COLS} />} />
                <Route path="/reports/returns" element={<ReportPage type="returns" title="Return Article List" columns={RETURN_COLS} />} />
                <Route path="/reports/compare-bills" element={<ReportPage type="compare-bills" title="Compare Bill Report" columns={COMPARE_COLS} />} />
                <Route path="/masters/addresses" element={<AddressesPage />} />
                <Route path="/masters/terms" element={<TermsPage />} />
                <Route path="/masters/expense-heads" element={<ExpenseHeadsPage />} />
                <Route path="/users" element={<UsersPage />} />
              </Route>
            </Route>
          </Routes>
        </AppWrapper>
      </BrowserRouter>
    </AuthProvider>
  );
}

import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { useTheme } from "./hooks/useTheme";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { AppWrapper } from "./components/common/AppWrapper";
import { ProtectedRoute } from "./components/common/ProtectedRoute";
import { PermissionRoute } from "./components/common/PermissionRoute";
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
import { RolesPage } from "./pages/roles/RolesPage";
import { ReportPage } from "./pages/reports/ReportPage";
import { MediatorConsolePage } from "./pages/system/MediatorConsolePage";
import { NotFoundPage } from "./pages/system/NotFoundPage";
import { UnauthorizedPage } from "./pages/system/UnauthorizedPage";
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
        <ErrorBoundary>
          <AppWrapper theme={theme}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route
                  element={
                    <AppShell theme={theme} onToggleTheme={toggleTheme} />
                  }
                >
                  <Route index element={<OverviewPage />} />

                  {/* Operations */}
                  <Route
                    element={
                      <PermissionRoute module="billing" action="create" />
                    }
                  >
                    <Route path="/billing/new" element={<ManualBillPage />} />
                  </Route>
                  <Route
                    element={
                      <PermissionRoute module="tailoring" action="create" />
                    }
                  >
                    <Route
                      path="/tailoring/new"
                      element={<TailoringBookingPage />}
                    />
                  </Route>
                  <Route
                    element={
                      <PermissionRoute module="alterations" action="create" />
                    }
                  >
                    <Route
                      path="/alteration/new"
                      element={<AlterationBookingPage />}
                    />
                  </Route>
                  <Route
                    element={
                      <PermissionRoute module="gatepass" action="create" />
                    }
                  >
                    <Route path="/gate-passes/new" element={<GatePassPage />} />
                  </Route>
                  <Route
                    element={
                      <PermissionRoute module="returns" action="create" />
                    }
                  >
                    <Route path="/returns/scan" element={<ReturnScanPage />} />
                  </Route>

                  {/* Stage Queues */}
                  <Route
                    element={
                      <PermissionRoute module="tailoring" action="read" />
                    }
                  >
                    <Route
                      path="/tailoring/queues/:stage"
                      element={
                        <ReportPage
                          type="tailoring"
                          title="Tailoring Studio Queue"
                          columns={TAILORING_COLS}
                        />
                      }
                    />
                  </Route>
                  <Route
                    element={
                      <PermissionRoute module="alterations" action="read" />
                    }
                  >
                    <Route
                      path="/alteration/queues/:stage"
                      element={
                        <ReportPage
                          type="alterations"
                          title="Alteration Hub Queue"
                          columns={ALTERATION_COLS}
                        />
                      }
                    />
                  </Route>
                  <Route
                    element={
                      <PermissionRoute module="gatepass" action="read" />
                    }
                  >
                    <Route
                      path="/gate-passes/items"
                      element={
                        <ReportPage
                          type="gate-passes"
                          title="Gate Pass Items & Dispatch"
                          columns={GATEPASS_COLS}
                        />
                      }
                    />
                  </Route>

                  {/* Analytics & Reports */}
                  <Route
                    element={<PermissionRoute module="reports" action="read" />}
                  >
                    <Route
                      path="/reports/manual-bills"
                      element={
                        <ReportPage
                          type="manual-bills"
                          title="Manual Bill Report"
                          columns={BILL_COLS}
                        />
                      }
                    />
                    <Route
                      path="/reports/order-items"
                      element={
                        <ReportPage
                          type="order-items"
                          title="Order Items Report"
                          columns={ORDER_ITEM_COLS}
                        />
                      }
                    />
                    <Route
                      path="/reports/tailoring"
                      element={
                        <ReportPage
                          type="tailoring"
                          title="Tailoring Studio Report"
                          columns={TAILORING_COLS}
                        />
                      }
                    />
                    <Route
                      path="/reports/alterations"
                      element={
                        <ReportPage
                          type="alterations"
                          title="Alteration Hub Report"
                          columns={ALTERATION_COLS}
                        />
                      }
                    />
                    <Route
                      path="/reports/gate-passes"
                      element={
                        <ReportPage
                          type="gate-passes"
                          title="Gate Pass Report"
                          columns={GATEPASS_COLS}
                        />
                      }
                    />
                    <Route
                      path="/reports/returns"
                      element={
                        <ReportPage
                          type="returns"
                          title="Return Article Register"
                          columns={RETURN_COLS}
                        />
                      }
                    />
                    <Route
                      path="/reports/compare-bills"
                      element={
                        <ReportPage
                          type="compare-bills"
                          title="Compare Bill Reconciliation"
                          columns={COMPARE_COLS}
                        />
                      }
                    />
                  </Route>

                  {/* Masters */}
                  <Route
                    element={<PermissionRoute module="masters" action="read" />}
                  >
                    <Route
                      path="/masters/addresses"
                      element={<AddressesPage />}
                    />
                    <Route path="/masters/terms" element={<TermsPage />} />
                    <Route
                      path="/masters/expense-heads"
                      element={<ExpenseHeadsPage />}
                    />
                  </Route>

                  {/* Users & Roles */}
                  <Route
                    element={<PermissionRoute module="users" action="read" />}
                  >
                    <Route path="/users" element={<UsersPage />} />
                  </Route>
                  <Route
                    element={<PermissionRoute module="roles" action="read" />}
                  >
                    <Route path="/roles" element={<RolesPage />} />
                  </Route>

                  {/* System Mediator */}
                  <Route
                    element={<PermissionRoute module="roles" action="read" />}
                  >
                    <Route
                      path="/system/mediator"
                      element={<MediatorConsolePage />}
                    />
                  </Route>

                  <Route path="/unauthorized" element={<UnauthorizedPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </AppWrapper>
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}

import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from './components/layout/app-shell';
import { ProtectedRoute, RequireRole } from './components/layout/protected-route';
import { ApprovalsPage } from './pages/approvals-page';
import { ChildrenPage } from './pages/children-page';
import { DashboardRouter } from './pages/dashboard-router';
import { ForgotPasswordPage } from './pages/forgot-password-page';
import { LoginPage } from './pages/login-page';
import { ProfilePage } from './pages/profile-page';
import { RegisterPage } from './pages/register-page';
import { SettingsPage } from './pages/settings-page';
import { StatementsPage } from './pages/statements-page';
import { TasksPage } from './pages/tasks-page';
import { WalletPage } from './pages/wallet-page';

export function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppShell />}>
            <Route path="dashboard" element={<DashboardRouter />} />
            <Route
              path="children"
              element={
                <RequireRole roles={['ADMIN']}>
                  <ChildrenPage />
                </RequireRole>
              }
            />
            <Route path="tasks" element={<TasksPage />} />
            <Route
              path="approvals"
              element={
                <RequireRole roles={['ADMIN']}>
                  <ApprovalsPage />
                </RequireRole>
              }
            />
            <Route path="wallet" element={<WalletPage />} />
            <Route
              path="statements"
              element={
                <RequireRole roles={['ADMIN']}>
                  <StatementsPage />
                </RequireRole>
              }
            />
            <Route
              path="settings"
              element={
                <RequireRole roles={['ADMIN']}>
                  <SettingsPage />
                </RequireRole>
              }
            />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
      </Routes>
      <Toaster richColors position="top-right" />
    </>
  );
}

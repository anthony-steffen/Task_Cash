import { useAuthStore } from '../store/auth-store';
import { ChildDashboardPage } from './child-dashboard-page';
import { GuardianDashboardPage } from './guardian-dashboard-page';

export function DashboardRouter() {
  const role = useAuthStore((state) => state.session?.user.role);
  return role === 'ADMIN' ? <GuardianDashboardPage /> : <ChildDashboardPage />;
}

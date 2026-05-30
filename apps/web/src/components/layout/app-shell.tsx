import {
  BadgeDollarSign,
  BarChart3,
  CheckCheck,
  ClipboardList,
  CreditCard,
  LogOut,
  Settings,
  Shield,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../store/auth-store';
import { Button } from '../ui/button';
import { ThemeToggle } from './theme-toggle';

const guardianNav = [
  { to: '/app/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/app/children', label: 'Dependentes', icon: UsersRound },
  { to: '/app/tasks', label: 'Tarefas', icon: ClipboardList },
  { to: '/app/approvals', label: 'Aprovacoes', icon: CheckCheck },
  { to: '/app/wallet', label: 'Carteira', icon: BadgeDollarSign },
  { to: '/app/statements', label: 'Pagamentos', icon: CreditCard },
  { to: '/app/settings', label: 'Familia', icon: Settings },
  { to: '/app/profile', label: 'Perfil', icon: UserRound },
];

const childNav = [
  { to: '/app/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/app/tasks', label: 'Tarefas', icon: ClipboardList },
  { to: '/app/wallet', label: 'Carteira', icon: BadgeDollarSign },
  { to: '/app/profile', label: 'Perfil', icon: UserRound },
];

export function AppShell() {
  const navigate = useNavigate();
  const { session, logout } = useAuthStore();
  const nav = session?.user.role === 'ADMIN' ? guardianNav : childNav;

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // Local logout still protects the device when the API is unavailable.
    } finally {
      logout();
      toast.success('Sessao encerrada');
      navigate('/login');
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r bg-card/95 px-4 py-5 lg:block">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold leading-tight">Task_Cash</p>
            <p className="text-xs text-muted-foreground">Familia recompensada</p>
          </div>
        </div>

        <nav className="mt-8 space-y-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground',
                  isActive && 'bg-primary/10 text-primary',
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm text-muted-foreground">
                {session?.user.role === 'ADMIN' ? 'Responsavel' : 'Dependente'}
              </p>
              <h1 className="truncate text-lg font-semibold">{session?.user.name}</h1>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button variant="secondary" size="icon" title="Sair" aria-label="Sair" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-5 pb-24 md:px-6 lg:pb-8">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid border-t bg-card lg:hidden" style={{ gridTemplateColumns: `repeat(${Math.min(nav.length, 5)}, minmax(0, 1fr))` }}>
        {nav.slice(0, 5).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground',
                isActive && 'text-primary',
              )
            }
          >
            <item.icon className="h-5 w-5" />
            <span className="max-w-full truncate px-1">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

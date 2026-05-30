import { ShieldCheck, UserRound } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { useAuthStore } from '../store/auth-store';

export function ProfilePage() {
  const user = useAuthStore((state) => state.session?.user);

  return (
    <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
          <Badge tone="info">{user?.role === 'ADMIN' ? 'Responsavel' : 'Dependente'}</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UserRound className="h-9 w-9" />
          </div>
          <div>
            <p className="text-xl font-semibold">{user?.name}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Seguranca</CardTitle>
          <ShieldCheck className="h-5 w-5 text-success" />
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border p-4">
            <p className="font-semibold">JWT</p>
            <p className="mt-1 text-sm text-muted-foreground">Sessao protegida por token de acesso.</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="font-semibold">RBAC</p>
            <p className="mt-1 text-sm text-muted-foreground">Permissoes por perfil.</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="font-semibold">Auditoria</p>
            <p className="mt-1 text-sm text-muted-foreground">Eventos financeiros rastreados.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

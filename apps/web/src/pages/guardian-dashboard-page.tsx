import { useQuery } from '@tanstack/react-query';
import { Award, CalendarCheck, CheckCircle2, CreditCard } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatCard } from '../components/dashboard/stat-card';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { LoadingRows } from '../components/ui/loading';
import { Progress } from '../components/ui/progress';
import { api } from '../lib/api';
import { currency, dateShort, statusLabel, statusTone } from '../lib/utils';

export function GuardianDashboardPage() {
  const dashboard = useQuery({
    queryKey: ['dashboard', 'guardian'],
    queryFn: api.guardianDashboard,
  });

  if (dashboard.isLoading) {
    return <LoadingRows rows={6} />;
  }

  const data = dashboard.data;
  if (!data) {
    return <EmptyState icon={Award} title="Dashboard indisponivel" description="Tente novamente em instantes." />;
  }

  const weeklyData = data.weeklyPerformance.map((item) => ({
    ...item,
    label: new Date(item.day).toLocaleDateString('pt-BR', { weekday: 'short' }),
  }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CreditCard} label="Previsto no mes" value={currency(data.totalProjectedCents)} />
        <StatCard
          icon={CheckCircle2}
          label="Aprovacoes pendentes"
          value={String(data.pendingApprovals.length)}
          accent="coral"
        />
        <StatCard
          icon={CalendarCheck}
          label="Concluidas hoje"
          value={String(data.completedToday)}
          accent="success"
        />
        <StatCard icon={Award} label="Dependentes ativos" value={String(data.totalsByChild.length)} accent="amber" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Desempenho semanal</CardTitle>
            <Badge tone="info">{data.monthKey}</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="total" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Saldo por dependente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.totalsByChild.length === 0 ? (
              <EmptyState icon={Award} title="Sem dependentes" description="Adicione o primeiro perfil da familia." />
            ) : (
              data.totalsByChild.map((child) => {
                const progress = child.goalCents ? Math.min(100, (child.balanceCents / child.goalCents) * 100) : 100;
                return (
                  <div key={child.childId} className="rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{child.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Nivel {child.level} | Sequencia {child.streakDays} dias
                        </p>
                      </div>
                      <p className="font-semibold">{currency(child.balanceCents)}</p>
                    </div>
                    <Progress value={progress} className="mt-3" />
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Fila de aprovacao</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.pendingApprovals.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Fila limpa" description="Nenhuma tarefa aguardando revisao." />
            ) : (
              data.pendingApprovals.map((assignment) => (
                <div key={assignment.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{assignment.task.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {assignment.child?.name} | {dateShort(assignment.submittedAt)}
                    </p>
                  </div>
                  <Badge tone={statusTone[assignment.status]}>{statusLabel[assignment.status]}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Historico de pagamentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.paymentHistory.length === 0 ? (
              <EmptyState icon={CreditCard} title="Sem pagamentos" description="Fechamentos pagos aparecerao aqui." />
            ) : (
              data.paymentHistory.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{payment.child.name}</p>
                    <p className="text-sm text-muted-foreground">{dateShort(payment.paidAt)}</p>
                  </div>
                  <p className="font-semibold">{currency(payment.amountCents)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

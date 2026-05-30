import { useQuery } from '@tanstack/react-query';
import { Award, BadgeDollarSign, CheckCircle2, Flame, Target } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { StatCard } from '../components/dashboard/stat-card';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { LoadingRows } from '../components/ui/loading';
import { Progress } from '../components/ui/progress';
import { api } from '../lib/api';
import { currency, dateShort, statusLabel, statusTone } from '../lib/utils';

export function ChildDashboardPage() {
  const dashboard = useQuery({
    queryKey: ['dashboard', 'child'],
    queryFn: api.childDashboard,
  });

  if (dashboard.isLoading) {
    return <LoadingRows rows={6} />;
  }

  const data = dashboard.data;
  if (!data) {
    return <EmptyState icon={Award} title="Dashboard indisponivel" description="Tente novamente em instantes." />;
  }

  const progressData = [
    { name: 'Conquistado', value: data.goalProgress },
    { name: 'Restante', value: Math.max(0, 100 - data.goalProgress) },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BadgeDollarSign} label="Saldo atual" value={currency(data.balanceCents)} />
        <StatCard icon={Target} label="Meta mensal" value={`${data.goalProgress}%`} accent="coral" />
        <StatCard icon={Flame} label="Sequencia" value={`${data.child.streakDays} dias`} accent="amber" />
        <StatCard icon={Award} label="Nivel" value={String(data.child.level)} accent="success" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Progresso do mes</CardTitle>
            <Badge tone="info">{data.monthKey}</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={progressData} dataKey="value" innerRadius={68} outerRadius={92} paddingAngle={3}>
                    <Cell fill="hsl(var(--primary))" />
                    <Cell fill="hsl(var(--muted))" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <Progress value={data.goalProgress} />
            <p className="mt-3 text-sm text-muted-foreground">{data.motivation}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Proximas tarefas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.upcomingTasks.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Tudo em dia" description="Novas tarefas aparecerao aqui." />
            ) : (
              data.upcomingTasks.map((assignment) => (
                <div key={assignment.id} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{assignment.task.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {dateShort(assignment.task.dueAt)} | {currency(assignment.task.rewardCents)}
                    </p>
                  </div>
                  <Badge tone={statusTone[assignment.status]}>{statusLabel[assignment.status]}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Conquistas</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {data.child.badges?.length ? (
              data.child.badges.map((badge) => (
                <div key={badge.id} className="rounded-lg border p-4">
                  <Award className="h-5 w-5 text-amber-foreground" />
                  <p className="mt-3 font-semibold">{badge.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{badge.description}</p>
                </div>
              ))
            ) : (
              <EmptyState icon={Award} title="Sem medalhas" description="A proxima tarefa pode liberar uma." className="sm:col-span-2" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recompensas recentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.transactions.length === 0 ? (
              <EmptyState icon={BadgeDollarSign} title="Sem recompensas" description="Tarefas aprovadas somam aqui." />
            ) : (
              data.transactions.map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{transaction.description}</p>
                    <p className="text-sm text-muted-foreground">{dateShort(transaction.occurredAt)}</p>
                  </div>
                  <p className="font-semibold">{currency(transaction.amountCents)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

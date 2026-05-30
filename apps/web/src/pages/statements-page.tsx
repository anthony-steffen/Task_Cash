import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Lock, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { LoadingRows } from '../components/ui/loading';
import { api } from '../lib/api';
import { currency, dateShort } from '../lib/utils';

export function StatementsPage() {
  const queryClient = useQueryClient();
  const statements = useQuery({ queryKey: ['statements'], queryFn: api.statements });
  const children = useQuery({ queryKey: ['children'], queryFn: api.children });

  const closeMonth = useMutation({
    mutationFn: (childId: string) => api.closeMonth(childId, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['statements'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      toast.success('Mes fechado');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Erro ao fechar mes'),
  });

  const reopen = useMutation({
    mutationFn: api.reopenStatement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['statements'] });
      toast.success('Mes reaberto');
    },
  });

  const markPaid = useMutation({
    mutationFn: (statementId: string) => api.markPaid(statementId, { method: 'Dinheiro' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['statements'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      toast.success('Pagamento registrado');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Erro ao pagar'),
  });

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Fechamento mensal</CardTitle>
          <Badge tone="info">Atual</Badge>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {children.data?.map((child) => (
              <div key={child.id} className="rounded-lg border p-4">
                <p className="font-semibold">{child.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">Meta {currency(child.monthlyGoalCents)}</p>
                <Button className="mt-4 w-full" variant="secondary" onClick={() => closeMonth.mutate(child.id)}>
                  <Lock className="h-4 w-4" />
                  Fechar mes
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {statements.isLoading ? (
        <LoadingRows rows={5} />
      ) : statements.data?.length ? (
        <div className="space-y-4">
          {statements.data.map((statement) => (
            <Card key={statement.id}>
              <CardContent className="grid gap-4 pt-5 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">
                      {statement.child.name} | {statement.monthKey}
                    </p>
                    <Badge
                      tone={
                        statement.status === 'PAID'
                          ? 'success'
                          : statement.status === 'CLOSED'
                            ? 'warning'
                            : 'info'
                      }
                    >
                      {statement.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Total congelado {currency(statement.totalApprovedCents)}
                    {statement.paidAt ? ` | pago em ${dateShort(statement.paidAt)}` : ''}
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:w-72">
                  <Button
                    variant="outline"
                    disabled={statement.status !== 'CLOSED'}
                    onClick={() => markPaid.mutate(statement.id)}
                  >
                    <CreditCard className="h-4 w-4" />
                    Pagar
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={statement.status !== 'CLOSED'}
                    onClick={() => reopen.mutate(statement.id)}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reabrir
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={CreditCard} title="Sem extratos" description="Feche um mes para criar o primeiro resumo." />
      )}
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { BadgeDollarSign, Crown, Medal } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { LoadingRows } from '../components/ui/loading';
import { Progress } from '../components/ui/progress';
import { api } from '../lib/api';
import { currency, dateShort } from '../lib/utils';

export function WalletPage() {
  const wallet = useQuery({ queryKey: ['wallet'], queryFn: () => api.wallet() });

  if (wallet.isLoading) {
    return <LoadingRows rows={6} />;
  }

  if (!wallet.data) {
    return <EmptyState icon={BadgeDollarSign} title="Carteira indisponivel" description="Tente novamente em instantes." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Carteira</h2>
          <p className="text-sm text-muted-foreground">Saldos, previsao de pagamento e ranking familiar.</p>
        </div>
        <Badge tone="info">{wallet.data.monthKey}</Badge>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {wallet.data.wallets.length ? (
            wallet.data.wallets.map((item) => (
              <Card key={item.child.id}>
                <CardHeader>
                  <div>
                    <CardTitle>{item.child.name}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.completed} feitas | {item.pending} pendentes | {item.rejected} rejeitadas
                    </p>
                  </div>
                  <Badge tone={item.statementStatus === 'PAID' ? 'success' : 'info'}>
                    {item.statementStatus}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-lg border p-4">
                      <p className="text-sm text-muted-foreground">Saldo atual</p>
                      <p className="mt-2 text-2xl font-semibold">{currency(item.balanceCents)}</p>
                    </div>
                    <div className="rounded-lg border p-4">
                      <p className="text-sm text-muted-foreground">Pagamento previsto</p>
                      <p className="mt-2 text-2xl font-semibold">{currency(item.projectedPaymentCents)}</p>
                    </div>
                    <div className="rounded-lg border p-4">
                      <p className="text-sm text-muted-foreground">Meta mensal</p>
                      <p className="mt-2 text-2xl font-semibold">{item.goalProgress}%</p>
                    </div>
                  </div>
                  <Progress value={item.goalProgress} className="mt-4" />
                  <div className="mt-4 space-y-2">
                    {item.transactions.slice(0, 4).map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
                        <span>{transaction.assignment?.task.title ?? transaction.description}</span>
                        <span className="font-semibold">{currency(transaction.amountCents)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyState icon={BadgeDollarSign} title="Sem saldos" description="As recompensas aprovadas aparecerao aqui." />
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Ranking familiar</CardTitle>
            <Crown className="h-5 w-5 text-amber-foreground" />
          </CardHeader>
          <CardContent className="space-y-3">
            {wallet.data.ranking.length ? (
              wallet.data.ranking.map((item) => (
                <div key={item.childId} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber/20 text-amber-foreground">
                      <Medal className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold">
                        {item.rank}. {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">Atualizado em {dateShort(new Date().toISOString())}</p>
                    </div>
                  </div>
                  <p className="font-semibold">{currency(item.balanceCents)}</p>
                </div>
              ))
            ) : (
              <EmptyState icon={Medal} title="Ranking vazio" description="Aprovacoes criam as primeiras posicoes." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

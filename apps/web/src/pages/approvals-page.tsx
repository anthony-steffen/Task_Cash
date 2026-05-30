import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCheck, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { Input, Textarea } from '../components/ui/input';
import { LoadingRows } from '../components/ui/loading';
import { api } from '../lib/api';
import { currency, dateShort } from '../lib/utils';

export function ApprovalsPage() {
  const queryClient = useQueryClient();
  const approvals = useQuery({ queryKey: ['approvals'], queryFn: api.pendingApprovals });
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const approve = useMutation({
    mutationFn: (assignmentId: string) =>
      api.approveTask(assignmentId, {
        approvedRewardCents: amounts[assignmentId] ? Number(amounts[assignmentId]) : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'guardian'] });
      toast.success('Tarefa aprovada');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Erro ao aprovar'),
  });

  const reject = useMutation({
    mutationFn: (assignmentId: string) =>
      api.rejectTask(assignmentId, { reason: reasons[assignmentId] || 'Nao atende ao combinado' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'guardian'] });
      toast.success('Tarefa rejeitada');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Erro ao rejeitar'),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Aprovacoes</h2>
          <p className="text-sm text-muted-foreground">Revisao manual de tarefas enviadas.</p>
        </div>
        <Badge tone="warning">{approvals.data?.length ?? 0} pendentes</Badge>
      </div>

      {approvals.isLoading ? (
        <LoadingRows rows={5} />
      ) : approvals.data?.length ? (
        approvals.data.map((assignment) => (
          <Card key={assignment.id}>
            <CardHeader>
              <div>
                <CardTitle>{assignment.task.title}</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {assignment.child?.name} | enviado {dateShort(assignment.submittedAt)}
                </p>
              </div>
              <Badge tone="info">{currency(assignment.task.rewardCents)}</Badge>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-[1fr_320px]">
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Observacao</p>
                <p className="mt-2 text-sm">{assignment.completion?.observation ?? assignment.note ?? 'Sem observacao.'}</p>
                {assignment.completion?.proofPhotoUrl && (
                  <a
                    className="mt-3 inline-flex text-sm font-medium text-primary hover:underline"
                    href={assignment.completion.proofPhotoUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver prova anexada
                  </a>
                )}
              </div>
              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Valor aprovado em centavos</span>
                  <Input
                    type="number"
                    placeholder={String(assignment.task.rewardCents)}
                    value={amounts[assignment.id] ?? ''}
                    onChange={(event) =>
                      setAmounts((current) => ({ ...current, [assignment.id]: event.target.value }))
                    }
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Motivo da rejeicao</span>
                  <Textarea
                    value={reasons[assignment.id] ?? ''}
                    onChange={(event) =>
                      setReasons((current) => ({ ...current, [assignment.id]: event.target.value }))
                    }
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => approve.mutate(assignment.id)}>
                    <Check className="h-4 w-4" />
                    Aprovar
                  </Button>
                  <Button variant="danger" onClick={() => reject.mutate(assignment.id)}>
                    <X className="h-4 w-4" />
                    Rejeitar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      ) : (
        <EmptyState icon={CheckCheck} title="Fila limpa" description="Tudo revisado por enquanto." />
      )}
    </div>
  );
}

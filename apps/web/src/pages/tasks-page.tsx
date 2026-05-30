import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { Input, Select, Textarea } from '../components/ui/input';
import { LoadingRows } from '../components/ui/loading';
import { api } from '../lib/api';
import {
  categoryLabel,
  currency,
  dateShort,
  difficultyLabel,
  frequencyLabel,
  statusLabel,
  statusTone,
} from '../lib/utils';
import { useAuthStore } from '../store/auth-store';
import type { Task, TaskAssignment } from '../types/domain';

const schema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  rewardCents: z.coerce.number().min(0),
  frequency: z.enum(['ONCE', 'DAILY', 'WEEKLY', 'MONTHLY']),
  category: z.enum(['HOUSE', 'STUDIES', 'BEHAVIOR', 'HEALTH', 'RESPONSIBILITY', 'EXTRA']),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'EPIC']),
  dueAt: z.string().optional(),
  requiresApproval: z.coerce.boolean(),
  allowPhotoProof: z.coerce.boolean(),
  childIds: z.array(z.string()).min(1),
});

type FormValues = z.infer<typeof schema>;

function isAssignment(item: Task | TaskAssignment): item is TaskAssignment {
  return 'task' in item && 'status' in item;
}

export function TasksPage() {
  const role = useAuthStore((state) => state.session?.user.role);
  return role === 'ADMIN' ? <GuardianTasks /> : <ChildTasks />;
}

function GuardianTasks() {
  const queryClient = useQueryClient();
  const children = useQuery({ queryKey: ['children'], queryFn: api.children });
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: api.tasks });
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      rewardCents: 500,
      frequency: 'DAILY',
      category: 'RESPONSIBILITY',
      difficulty: 'EASY',
      dueAt: '',
      requiresApproval: true,
      allowPhotoProof: false,
      childIds: [],
    },
  });

  const createTask = useMutation({
    mutationFn: (values: FormValues) =>
      api.createTask({
        ...values,
        dueAt: values.dueAt ? new Date(values.dueAt).toISOString() : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      form.reset();
      toast.success('Tarefa criada');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Erro ao criar tarefa'),
  });

  const deleteTask = useMutation({
    mutationFn: api.deleteTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Tarefa arquivada');
    },
  });

  return (
    <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
      <Card>
        <CardHeader>
          <CardTitle>Criar tarefa</CardTitle>
          <Badge tone="info">Recompensa</Badge>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit((values) => createTask.mutate(values))}>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Titulo</span>
              <Input {...form.register('title')} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Descricao</span>
              <Textarea {...form.register('description')} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Valor em centavos</span>
                <Input type="number" {...form.register('rewardCents')} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Prazo</span>
                <Input type="datetime-local" {...form.register('dueAt')} />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Frequencia</span>
                <Select {...form.register('frequency')}>
                  {Object.entries(frequencyLabel).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Categoria</span>
                <Select {...form.register('category')}>
                  {Object.entries(categoryLabel).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Dificuldade</span>
                <Select {...form.register('difficulty')}>
                  {Object.entries(difficultyLabel).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-medium">Dependentes</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {children.data?.map((child) => (
                  <label key={child.id} className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                    <input type="checkbox" value={child.id} {...form.register('childIds')} />
                    {child.name}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                <input type="checkbox" {...form.register('requiresApproval')} />
                Exige aprovacao
              </label>
              <label className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                <input type="checkbox" {...form.register('allowPhotoProof')} />
                Aceita foto
              </label>
            </div>
            <Button className="w-full" disabled={createTask.isPending}>
              <Plus className="h-4 w-4" />
              Criar
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {tasks.isLoading ? (
          <LoadingRows rows={4} />
        ) : tasks.data?.length ? (
          tasks.data.filter((item): item is Task => !isAssignment(item)).map((task) => (
            <Card key={task.id}>
              <CardContent className="grid gap-4 pt-5 lg:grid-cols-[1fr_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{task.title}</p>
                    <Badge tone="info">{categoryLabel[task.category]}</Badge>
                    <Badge>{frequencyLabel[task.frequency]}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {currency(task.rewardCents)} | {difficultyLabel[task.difficulty]} | {dateShort(task.dueAt)}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {task.assignments?.length ?? 0} atribuicoes
                  </p>
                </div>
                <Button variant="outline" size="icon" title="Arquivar" onClick={() => deleteTask.mutate(task.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <EmptyState icon={ClipboardCheck} title="Sem tarefas" description="Crie a primeira tarefa remunerada." />
        )}
      </div>
    </div>
  );
}

function ChildTasks() {
  const queryClient = useQueryClient();
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: api.tasks });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const submitTask = useMutation({
    mutationFn: (assignmentId: string) =>
      api.submitTask(assignmentId, {
        observation: notes[assignmentId],
        proofPhotoUrl: proofs[assignmentId] || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'child'] });
      toast.success('Tarefa enviada');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Erro ao enviar tarefa'),
  });

  const assignments = tasks.data?.filter(isAssignment) ?? [];

  return (
    <div className="space-y-4">
      {tasks.isLoading ? (
        <LoadingRows rows={5} />
      ) : assignments.length ? (
        assignments.map((assignment) => (
          <Card key={assignment.id}>
            <CardContent className="grid gap-4 pt-5 lg:grid-cols-[1fr_280px]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{assignment.task.title}</p>
                  <Badge tone={statusTone[assignment.status]}>{statusLabel[assignment.status]}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {currency(assignment.task.rewardCents)} | {categoryLabel[assignment.task.category]} |{' '}
                  {dateShort(assignment.task.dueAt)}
                </p>
                {assignment.rejectionReason && (
                  <p className="mt-2 text-sm text-red-600">{assignment.rejectionReason}</p>
                )}
              </div>

              {['PENDING', 'REJECTED'].includes(assignment.status) ? (
                <div className="space-y-2">
                  <Input
                    placeholder="Observacao"
                    value={notes[assignment.id] ?? ''}
                    onChange={(event) =>
                      setNotes((current) => ({ ...current, [assignment.id]: event.target.value }))
                    }
                  />
                  {assignment.task.allowPhotoProof && (
                    <Input
                      placeholder="URL da foto"
                      value={proofs[assignment.id] ?? ''}
                      onChange={(event) =>
                        setProofs((current) => ({ ...current, [assignment.id]: event.target.value }))
                      }
                    />
                  )}
                  <Button className="w-full" onClick={() => submitTask.mutate(assignment.id)}>
                    <ClipboardCheck className="h-4 w-4" />
                    Concluir
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-end">
                  <Badge tone={statusTone[assignment.status]}>{statusLabel[assignment.status]}</Badge>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      ) : (
        <EmptyState icon={ClipboardCheck} title="Sem tarefas" description="Novas tarefas aparecerao aqui." />
      )}
    </div>
  );
}

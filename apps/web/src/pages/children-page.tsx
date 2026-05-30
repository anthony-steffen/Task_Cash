import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, UserRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { Input } from '../components/ui/input';
import { LoadingRows } from '../components/ui/loading';
import { api } from '../lib/api';
import { currency } from '../lib/utils';

const schema = z.object({
  name: z.string().min(2),
  age: z.coerce.number().min(0),
  monthlyGoalCents: z.coerce.number().min(0),
  email: z.string().email().optional().or(z.literal('')),
  password: z.string().min(8).optional().or(z.literal('')),
});

type FormValues = z.infer<typeof schema>;

export function ChildrenPage() {
  const queryClient = useQueryClient();
  const children = useQuery({ queryKey: ['children'], queryFn: api.children });
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', age: 8, monthlyGoalCents: 10000, email: '', password: '' },
  });

  const createChild = useMutation({
    mutationFn: (values: FormValues) =>
      api.createChild({
        name: values.name,
        age: values.age,
        monthlyGoalCents: values.monthlyGoalCents,
        email: values.email || undefined,
        password: values.password || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['children'] });
      form.reset({ name: '', age: 8, monthlyGoalCents: 10000, email: '', password: '' });
      toast.success('Dependente adicionado');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Erro ao adicionar'),
  });

  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <Card>
        <CardHeader>
          <CardTitle>Novo dependente</CardTitle>
          <Badge tone="info">Perfil</Badge>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit((values) => createChild.mutate(values))}>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Nome</span>
              <Input {...form.register('name')} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Idade</span>
                <Input type="number" {...form.register('age')} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Meta mensal em centavos</span>
                <Input type="number" {...form.register('monthlyGoalCents')} />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Email de login</span>
              <Input type="email" {...form.register('email')} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Senha inicial</span>
              <Input type="password" {...form.register('password')} />
            </label>
            <Button className="w-full" disabled={createChild.isPending}>
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {children.isLoading ? (
          <LoadingRows rows={4} />
        ) : children.data?.length ? (
          children.data.map((child) => (
            <Card key={child.id}>
              <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <UserRound className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">{child.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {child.age} anos | Meta {currency(child.monthlyGoalCents)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="success">Nivel {child.level}</Badge>
                  <Badge tone="warning">{child.streakDays} dias</Badge>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <EmptyState icon={UserRound} title="Nenhum dependente" description="Cadastre o primeiro perfil para criar tarefas." />
        )}
      </div>
    </div>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Settings, UsersRound } from 'lucide-react';
import { useEffect } from 'react';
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

const schema = z.object({ name: z.string().min(2) });
type FormValues = z.infer<typeof schema>;

export function SettingsPage() {
  const queryClient = useQueryClient();
  const family = useQuery({ queryKey: ['family'], queryFn: api.family });
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { name: '' } });

  useEffect(() => {
    if (family.data) {
      form.reset({ name: family.data.name });
    }
  }, [family.data, form]);

  const updateFamily = useMutation({
    mutationFn: api.updateFamily,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family'] });
      toast.success('Familia atualizada');
    },
  });

  if (family.isLoading) {
    return <LoadingRows rows={4} />;
  }

  if (!family.data) {
    return <EmptyState icon={Settings} title="Configuracoes indisponiveis" description="Tente novamente." />;
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <Card>
        <CardHeader>
          <CardTitle>Familia</CardTitle>
          <Badge tone="info">{family.data.inviteCode}</Badge>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit((values) => updateFamily.mutate(values))}>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Nome da familia</span>
              <Input {...form.register('name')} />
            </label>
            <Button disabled={updateFamily.isPending}>Salvar</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dependentes vinculados</CardTitle>
          <UsersRound className="h-5 w-5 text-primary" />
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {family.data.children.map((child) => (
            <div key={child.id} className="rounded-lg border p-4">
              <p className="font-semibold">{child.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{child.age} anos</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { api } from '../lib/api';
import { useAuthStore } from '../store/auth-store';

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  familyName: z.string().min(2),
});

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', familyName: '' },
  });

  async function onSubmit(values: FormValues) {
    try {
      const session = await api.register(values);
      setSession(session);
      toast.success('Familia criada');
      navigate('/app/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel cadastrar');
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-5">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-coral/10 text-coral">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-2xl">Criar familia</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Primeiro responsavel e grupo familiar.</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Seu nome</span>
              <Input {...form.register('name')} />
            </label>
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Nome da familia</span>
              <Input {...form.register('familyName')} />
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium">Email</span>
              <Input type="email" {...form.register('email')} />
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium">Senha</span>
              <Input type="password" {...form.register('password')} />
            </label>
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Cadastrar
              </Button>
              <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" to="/login">
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

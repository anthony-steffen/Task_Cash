import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, ShieldCheck } from 'lucide-react';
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
  email: z.string().email('Email invalido'),
  password: z.string().min(8, 'Senha com pelo menos 8 caracteres'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: 'responsavel@taskcash.dev', password: 'TaskCash123!' },
  });

  async function onSubmit(values: FormValues) {
    try {
      const session = await api.login(values);
      setSession(session);
      toast.success('Bem-vindo ao Task_Cash');
      navigate('/app/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel entrar');
    }
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_0.9fr]">
      <section className="flex min-h-[42vh] items-end bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(var(--coral)))] p-6 text-white lg:min-h-screen lg:p-12">
        <div className="max-w-2xl">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-white/20">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-4xl font-bold leading-tight md:text-6xl">Task_Cash</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/88 md:text-lg">
            Tarefas, recompensas e pagamentos mensais em um fluxo simples para familias.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center p-5">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div>
              <p className="text-sm text-muted-foreground">Acesso seguro</p>
              <CardTitle className="mt-1 text-2xl">Entrar</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Email</span>
                <Input type="email" autoComplete="email" {...form.register('email')} />
                {form.formState.errors.email && (
                  <span className="text-xs text-red-600">{form.formState.errors.email.message}</span>
                )}
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Senha</span>
                <Input type="password" autoComplete="current-password" {...form.register('password')} />
                {form.formState.errors.password && (
                  <span className="text-xs text-red-600">{form.formState.errors.password.message}</span>
                )}
              </label>
              <Button className="w-full" disabled={form.formState.isSubmitting}>
                Entrar
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
            <div className="mt-5 flex items-center justify-between text-sm">
              <Link className="text-primary hover:underline" to="/register">
                Criar conta
              </Link>
              <Link className="text-muted-foreground hover:text-foreground" to="/forgot-password">
                Recuperar senha
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

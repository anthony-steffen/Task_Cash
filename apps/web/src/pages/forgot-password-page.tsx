import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { api } from '../lib/api';

const schema = z.object({ email: z.string().email() });
type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: FormValues) {
    try {
      const result = await api.forgotPassword(values);
      toast.success(result.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel solicitar recuperacao');
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-5">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <MailCheck className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-2xl">Recuperar senha</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Solicitacao protegida contra enumeracao.</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Email</span>
              <Input type="email" {...form.register('email')} />
            </label>
            <Button className="w-full" disabled={form.formState.isSubmitting}>
              Enviar
            </Button>
          </form>
          <Link className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" to="/login">
            <ArrowLeft className="h-4 w-4" />
            Voltar ao login
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}

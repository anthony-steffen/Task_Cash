import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

export function StatCard({
  icon: Icon,
  label,
  value,
  accent = 'primary',
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  accent?: 'primary' | 'coral' | 'amber' | 'success';
}) {
  const color = {
    primary: 'bg-primary/10 text-primary',
    coral: 'bg-coral/10 text-coral',
    amber: 'bg-amber/20 text-amber-foreground',
    success: 'bg-success/10 text-success',
  }[accent];

  return (
    <Card>
      <CardContent className="flex items-center gap-4 pt-5">
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold leading-none">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

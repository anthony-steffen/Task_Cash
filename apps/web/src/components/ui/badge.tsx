import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
};

const tones = {
  neutral: 'bg-muted text-muted-foreground',
  success: 'bg-success/10 text-success',
  warning: 'bg-amber/20 text-amber-foreground',
  danger: 'bg-red-500/10 text-red-600 dark:text-red-300',
  info: 'bg-primary/10 text-primary',
};

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-7 items-center rounded-md px-2.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

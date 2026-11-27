import { cn } from '@/lib/cn';

const variants = {
  default: 'bg-surface border border-border shadow-card',
  practice: 'bg-practice text-on-practice',
  soft: 'bg-surface-muted',
} as const;

export function Card({
  variant = 'default',
  className,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { variant?: keyof typeof variants }) {
  return <div className={cn('rounded-lg p-5', variants[variant], className)} {...rest} />;
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-start gap-2 p-6">
      <h2 className="text-lg">{title}</h2>
      {children && <div className="text-sm text-text-muted">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}

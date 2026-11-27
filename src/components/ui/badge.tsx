import { cn } from '@/lib/cn';

const levelClass: Record<number, string> = {
  1: 'bg-level-n1 text-on-level-n1',
  2: 'bg-level-n2 text-on-level-n2',
  3: 'bg-level-n3 text-on-level-n3',
  4: 'bg-level-n4 text-on-level-n4',
  5: 'bg-level-n5 text-on-level-n5',
};

export function LevelBadge({ level, className }: { level: number; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-bold', levelClass[level], className)}>N{level}</span>;
}

export function Badge({ className, ...rest }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-md border border-border bg-surface-muted px-1.5 py-0.5 text-xs text-text-muted', className)}
      {...rest}
    />
  );
}

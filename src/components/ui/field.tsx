import { cn } from '@/lib/cn';

export const inputClass = (className?: string) =>
  cn(
    'w-full rounded-md border border-border-input bg-surface px-3 py-2 text-sm text-text',
    'placeholder:text-text-subtle focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus',
    className,
  );

export function Field({ label, hint, htmlFor, children, className }: {
  label: string;
  hint?: React.ReactNode;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-text">{label}</label>
      {children}
      {hint && <p className="text-xs text-text-subtle">{hint}</p>}
    </div>
  );
}

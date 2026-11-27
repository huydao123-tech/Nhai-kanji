import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

const variants = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  cta: 'bg-cta text-on-cta hover:bg-cta-hover',
  highlight: 'bg-highlight text-on-highlight hover:brightness-95',
  outline: 'bg-surface text-text border border-border-strong hover:bg-surface-muted',
  ghost: 'text-text hover:bg-surface-muted',
  danger: 'bg-danger text-on-danger hover:brightness-110',
} as const;

const sizes = { sm: 'h-8 px-3 gap-1.5', md: 'h-10 px-4 gap-2', lg: 'h-12 px-6 gap-2 text-base' } as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center rounded-md text-sm font-semibold whitespace-nowrap select-none',
    'transition-[background-color,filter,transform] duration-[120ms] active:scale-[.98]',
    'disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
    variants[variant],
    sizes[size],
    className,
  );
}

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

export function Button({ variant, size, loading, className, children, disabled, ...rest }: Props) {
  return (
    <button className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

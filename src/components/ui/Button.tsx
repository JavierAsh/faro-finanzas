import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'danger-soft';
type Size = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children?: ReactNode;
}

const variantCls: Record<Variant, string> = {
  primary:
    'bg-primary text-primary-fg hover:bg-primary-hover shadow-[0_8px_20px_-10px_var(--primary)]',
  secondary:
    'bg-surface text-text border border-border hover:border-primary/50 hover:bg-primary-soft',
  ghost: 'text-muted hover:bg-surface-2 hover:text-text',
  soft: 'bg-primary-soft text-primary hover:bg-primary hover:text-primary-fg',
  danger:
    'bg-danger text-white dark:text-bg hover:opacity-90 shadow-[0_8px_20px_-10px_var(--danger)]',
  'danger-soft': 'bg-danger-soft text-danger hover:bg-danger hover:text-white dark:hover:text-bg',
};

const sizeCls: Record<Size, string> = {
  sm: 'min-h-10 px-3 text-[13px] rounded-xl sm:min-h-0 sm:h-9',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-12 px-5 text-[15px] rounded-xl',
  icon: 'h-10 w-10 rounded-xl',
  'icon-sm': 'min-h-10 min-w-10 rounded-xl sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8 sm:rounded-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'focus-ring inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap font-bold transition duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        variantCls[variant],
        sizeCls[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

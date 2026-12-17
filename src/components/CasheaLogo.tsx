import { cn } from '../lib/utils';

export function CasheaLogo({
  size = 'md',
  className,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    xs: 'size-5 rounded-md',
    sm: 'size-8 rounded-lg',
    md: 'size-10 rounded-xl',
    lg: 'size-12 rounded-2xl',
  }[size];

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden shadow-xs ring-1 ring-black/10 dark:ring-white/15',
        sizes,
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="size-full" aria-hidden="true">
        <title>Cashea</title>
        <rect width="64" height="64" rx="14" fill="#FEF438" />
        <path d="M 32 13 A 19 19 0 1 0 51 32 L 41.7 32 A 9.7 9.7 0 1 1 32 22.3 Z" fill="#111111" />
      </svg>
    </span>
  );
}

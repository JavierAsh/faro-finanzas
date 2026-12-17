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
        <rect width="64" height="64" rx="14" fill="#FFE600" />
        <path
          d="M42.8 22.8A13.8 13.8 0 0 0 32.5 18c-8.1 0-14.5 6.1-14.5 14s6.4 14 14.5 14c4.3 0 8-1.8 10.6-4.8"
          fill="none"
          stroke="#111827"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <circle cx="43.5" cy="32" r="4" fill="#111827" />
      </svg>
    </span>
  );
}

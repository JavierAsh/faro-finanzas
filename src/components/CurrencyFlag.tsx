import { useId } from 'react';
import { cn } from '../lib/utils';

const EU_ANGLES = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

/** Iconos vectoriales adaptados para USD (EE. UU.), EUR (UE) y USDT (Tether). */
export function CurrencyFlag({ code, className }: { code: string; className?: string }) {
  const clipId = useId();

  if (code === 'USD') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={cn('size-4 shrink-0 rounded-full ring-1 ring-white/25', className)}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="12" cy="12" r="12" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect width="24" height="24" fill="#fff" />
          <rect y="0" width="24" height="3.4" fill="#D9383A" />
          <rect y="6.8" width="24" height="3.4" fill="#D9383A" />
          <rect y="13.6" width="24" height="3.4" fill="#D9383A" />
          <rect y="20.4" width="24" height="3.6" fill="#D9383A" />
          <rect width="12.5" height="13.6" fill="#1E3A8A" />
          <circle cx="3.2" cy="3.4" r="0.9" fill="#fff" />
          <circle cx="6.4" cy="3.4" r="0.9" fill="#fff" />
          <circle cx="9.6" cy="3.4" r="0.9" fill="#fff" />
          <circle cx="4.8" cy="6.8" r="0.9" fill="#fff" />
          <circle cx="8" cy="6.8" r="0.9" fill="#fff" />
          <circle cx="3.2" cy="10.2" r="0.9" fill="#fff" />
          <circle cx="6.4" cy="10.2" r="0.9" fill="#fff" />
          <circle cx="9.6" cy="10.2" r="0.9" fill="#fff" />
        </g>
      </svg>
    );
  }

  if (code === 'EUR') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={cn('size-4 shrink-0 rounded-full ring-1 ring-white/25', className)}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="12" fill="#0B3B99" />
        {EU_ANGLES.map((angle) => (
          <circle
            key={angle}
            cx={12 + Math.cos(angle) * 7.2}
            cy={12 + Math.sin(angle) * 7.2}
            r="1.05"
            fill="#FACC15"
          />
        ))}
      </svg>
    );
  }

  if (code === 'USDT') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={cn('size-4 shrink-0 rounded-full ring-1 ring-white/25', className)}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="12" fill="#26A17B" />
        <path fill="#fff" d="M6.8 6.4h10.4v2.3h-3.9v1.8h-2.6V8.7H6.8V6.4Z" />
        <ellipse
          cx="12"
          cy="11.8"
          rx="6.1"
          ry="1.65"
          fill="none"
          stroke="#fff"
          strokeWidth="1.45"
        />
        <rect x="10.7" y="10.5" width="2.6" height="7.4" rx="0.6" fill="#fff" />
      </svg>
    );
  }

  if (code === 'VES') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={cn('size-4 shrink-0 rounded-full ring-1 ring-white/25', className)}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="12" cy="12" r="12" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect width="24" height="8" y="0" fill="#FACC15" />
          <rect width="24" height="8" y="8" fill="#00247D" />
          <rect width="24" height="8" y="16" fill="#CF142B" />
          <circle cx="7.5" cy="12.8" r="0.65" fill="#fff" />
          <circle cx="9.3" cy="11.4" r="0.65" fill="#fff" />
          <circle cx="11.2" cy="10.7" r="0.65" fill="#fff" />
          <circle cx="12.8" cy="10.7" r="0.65" fill="#fff" />
          <circle cx="14.7" cy="11.4" r="0.65" fill="#fff" />
          <circle cx="16.5" cy="12.8" r="0.65" fill="#fff" />
        </g>
      </svg>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[9px] font-extrabold text-primary ring-1 ring-border',
        className,
      )}
      aria-hidden="true"
    >
      {code.slice(0, 1)}
    </span>
  );
}

import { Banknote } from 'lucide-react';
import { useState } from 'react';
import { getBankPreset } from '../lib/banks';
import { cn } from '../lib/utils';

const LOGO_PADDING_IDS = new Set([
  'agricola',
  '100banco',
  'bofa',
  'bfc',
  'bnc',
  'plaza',
  'tesoro',
  'airtm',
  'meru',
  'revolut',
  'r4',
  'bancrecer',
  'banplus',
  'delsur',
  'movistar',
]);

export function BankLogo({
  bankId,
  color,
  size = 'md',
  className,
}: {
  bankId: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const bank = getBankPreset(bankId);
  const [failed, setFailed] = useState(false);
  const bg = color ?? bank?.color ?? '#1552DC';
  const sizes = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-10 w-10 rounded-xl',
    lg: 'h-12 w-12 rounded-2xl',
  }[size];

  if (bank?.isCash) {
    const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
    return (
      <span
        className={cn(
          'flex shrink-0 items-center justify-center text-white shadow-xs',
          sizes,
          className,
        )}
        style={{ backgroundColor: bg }}
      >
        <Banknote className={iconSize} strokeWidth={2.2} aria-hidden="true" />
      </span>
    );
  }

  if (bank && !failed) {
    const needsInset = LOGO_PADDING_IDS.has(bankId);
    const showCustomRing = Boolean(color && color.toLowerCase() !== bank.color.toLowerCase());
    return (
      <span
        className={cn(
          'relative flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-xs ring-1 ring-black/10 dark:ring-white/15',
          sizes,
          needsInset && (size === 'sm' ? 'p-0.5' : 'p-1'),
          className,
        )}
        style={showCustomRing ? { boxShadow: `0 0 0 2px ${color}` } : undefined}
      >
        <img
          src={`/banks/${bankId}.png`}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={cn(
            'h-full w-full select-none',
            needsInset ? 'object-contain' : 'object-cover',
          )}
        />
      </span>
    );
  }

  const text = bank?.short ?? bankId.slice(0, 3).toUpperCase();
  const fontSize = text.length >= 4 ? 7.5 : text.length === 3 ? 9 : 11;
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center p-1 shadow-xs', sizes, className)}
      style={{ backgroundColor: bg }}
    >
      <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
        <text
          x="16"
          y="19.5"
          textAnchor="middle"
          fill="#fff"
          fontSize={fontSize}
          fontWeight="900"
          fontFamily="system-ui, sans-serif"
          letterSpacing="-0.3"
        >
          {text}
        </text>
      </svg>
    </span>
  );
}

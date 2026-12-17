import { useEffect, useState } from 'react';
import { cn } from '../lib/utils';
import { EmojiBadge } from './AccountIcon';

export function normalizeDomain(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .trim();
  if (!cleaned || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleaned)) return null;
  return cleaned;
}

export function RecurringLogo({
  domain,
  fallbackEmoji,
  fallbackColor,
  size = 'md',
  className,
}: {
  domain?: string;
  fallbackEmoji: string;
  fallbackColor: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const cleanDomain = normalizeDomain(domain);
  const [failed, setFailed] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reiniciar error cuando cambia el dominio
  useEffect(() => {
    setFailed(false);
  }, [cleanDomain]);

  if (!cleanDomain || failed) {
    return (
      <EmojiBadge emoji={fallbackEmoji} color={fallbackColor} size={size} className={className} />
    );
  }

  const boxSizes = {
    sm: 'h-8 w-8 rounded-lg p-1.5',
    md: 'h-10 w-10 rounded-xl p-1.5',
    lg: 'h-12 w-12 rounded-2xl p-2',
  }[size];

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden border border-border bg-surface',
        boxSizes,
        className,
      )}
    >
      <img
        src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=64`}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full rounded-sm object-contain"
      />
    </span>
  );
}

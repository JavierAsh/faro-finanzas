import { cn } from '../lib/utils';

export function Logo({
  className,
  compact = false,
  imgClassName,
}: {
  className?: string;
  compact?: boolean;
  imgClassName?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)} translate="no">
      <img
        src="/favicon.svg"
        alt={compact ? 'Marea' : ''}
        width="40"
        height="40"
        className={imgClassName ?? 'size-10'}
      />
      {!compact && (
        <span className="text-[26px] leading-none font-extrabold tracking-[-0.05em]">Marea</span>
      )}
    </div>
  );
}

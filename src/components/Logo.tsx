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
    <div className={cn('flex items-center gap-2.5', className)}>
      <img
        src="/favicon.svg"
        alt="Marea"
        className={cn(
          'h-9 w-9 rounded-[11px] shadow-[0_4px_12px_-4px_rgba(11,19,43,0.5)]',
          imgClassName,
        )}
      />
      {!compact && (
        <span className="text-[22px] leading-none font-extrabold tracking-[-0.03em] text-text">
          Marea
        </span>
      )}
    </div>
  );
}

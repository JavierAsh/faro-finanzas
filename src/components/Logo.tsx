import { cn } from '../lib/utils';

export function Logo({
  className,
  compact = false,
  framed = false,
  imgClassName,
}: {
  className?: string;
  compact?: boolean;
  framed?: boolean;
  imgClassName?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)} translate="no">
      {framed ? (
        <span
          className={cn(
            'block shrink-0 overflow-hidden rounded-xl bg-[linear-gradient(162deg,#3280ff,#1047dc)] shadow-[0_6px_16px_rgb(4_18_64/0.28)] ring-1 ring-white/35',
            imgClassName ?? 'size-10',
          )}
        >
          <svg
            viewBox="0 0 100 100"
            fill="none"
            className="size-full"
            aria-hidden={compact ? undefined : true}
            role={compact ? 'img' : undefined}
            aria-label={compact ? 'Marea' : undefined}
          >
            {compact && <title>Marea</title>}
            <path
              fill="#fff"
              d="M12 61c12 0 13-34 29-34 10 0 12 12 13 20 5-10 9-20 19-20 13 0 10 25 16 34-17 5-17-10-19-19-6 8-10 23-21 23-10 0-11-12-12-21-5 12-9 25-25 17Z"
            />
            <path
              fill="#88e4ff"
              d="M17 73c15-9 25-1 37-4 9-2 12-11 14-15 2 6 5 12 13 12-7 10-20 13-32 11-11-2-20-6-32-4Z"
            />
          </svg>
        </span>
      ) : (
        <img
          src="/favicon.svg"
          alt={compact ? 'Marea' : ''}
          width="40"
          height="40"
          className={imgClassName ?? 'size-10'}
        />
      )}
      {!compact && (
        <span className="text-[26px] leading-none font-extrabold tracking-[-0.05em]">Marea</span>
      )}
    </div>
  );
}

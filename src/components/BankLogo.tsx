import { Banknote } from 'lucide-react';
import { getBankPreset } from '../lib/banks';
import { cn } from '../lib/utils';

function BankEmblem({ id }: { id: string }) {
  switch (id) {
    case 'banesco':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path fill="#fff" d="M6 12.5 19.5 6v6L6 18.5v-6Z" />
          <path fill="#7DD3FC" d="M12.5 20 26 13.5v6L12.5 26v-6Z" />
        </svg>
      );
    case 'mercantil':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#fff"
            d="M7 23V10l5.5 5.5L16 12l3.5 3.5L25 10v13h-3.6v-6.6L16 21.3l-5.4-4.9V23H7Z"
          />
          <circle cx="16" cy="8.2" r="2.2" fill="#F97316" />
        </svg>
      );
    case 'bdv':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path fill="#fff" d="M6.5 9h5.2l4.3 10.6L20.3 9h5.2L17.8 25h-3.6L6.5 9Z" />
          <circle cx="16" cy="7.5" r="1.7" fill="#93C5FD" />
        </svg>
      );
    case 'provincial':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <text
            x="16"
            y="19.5"
            textAnchor="middle"
            fill="#fff"
            fontSize="8.8"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
            letterSpacing="-0.5"
          >
            BBVA
          </text>
          <rect x="7" y="22.5" width="18" height="2" rx="1" fill="#2DCCCD" />
        </svg>
      );
    case 'bancamiga':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" fill="none" stroke="#fff" strokeWidth="2.8" />
          <path fill="#86EFAC" d="M10.5 18.5c2.2 2.8 8.8 2.8 11 0-2.5 1-8.5 1-11 0Z" />
          <circle cx="16" cy="13" r="2.4" fill="#fff" />
        </svg>
      );
    case 'bnc':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <rect x="5.5" y="10" width="21" height="12" rx="3" fill="#fff" fillOpacity="0.16" />
          <text
            x="16"
            y="19.2"
            textAnchor="middle"
            fill="#fff"
            fontSize="9.4"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            BNC
          </text>
        </svg>
      );
    case 'bancaribe':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#fff"
            d="M6 19c4-5 8-5 12 0s8 5 10 0v3.8c-3.5 3.5-7 3.5-10 0s-8-3.5-12 0V19Z"
          />
          <circle cx="16" cy="10.5" r="3" fill="#CCFBF1" />
        </svg>
      );
    case 'banplus':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path fill="#fff" d="M14 7h4v7h7v4h-7v7h-4v-7H7v-4h7V7Z" />
        </svg>
      );
    case '100banco':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <text
            x="16"
            y="19"
            textAnchor="middle"
            fill="#fff"
            fontSize="8.8"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            100%
          </text>
        </svg>
      );
    case 'r4':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <text
            x="16"
            y="20.5"
            textAnchor="middle"
            fill="#fff"
            fontSize="13.5"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            R4
          </text>
        </svg>
      );
    case 'binance':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#fff"
            d="m16 6.2 4.1 4.1-4.1 4.1-4.1-4.1L16 6.2Zm0 11.4 4.1 4.1-4.1 4.1-4.1-4.1 4.1-4.1ZM6.2 16l3.3-3.3 3.3 3.3-3.3 3.3L6.2 16Zm13 0 3.3-3.3 3.3 3.3-3.3 3.3-3.3-3.3Z"
          />
        </svg>
      );
    case 'paypal':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#fff"
            d="M11 8h6.4c3 0 4.8 1.5 4.3 4.2-.5 2.9-2.8 4.4-5.9 4.4h-2.5l-1 5.4H9l2-14Z"
          />
          <path
            fill="#7DD3FC"
            d="M14.2 11.6h5.1c2.4 0 3.9 1.2 3.5 3.4-.4 2.4-2.3 3.6-4.8 3.6h-2l-.9 4.8h-2.8l1.9-11.8Z"
            fillOpacity="0.9"
          />
        </svg>
      );
    case 'bofa':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path fill="#fff" d="M6 12.5h13l2.5-2.5H8.5L6 12.5Zm4 4h15l-2.5 2.5H7.5l2.5-2.5Z" />
          <path fill="#93C5FD" d="M9 21h14l2.5 2.5h-14L9 21Z" />
        </svg>
      );
    case 'wise':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#9FE870"
            d="M9 8.5h14.5l-4 5.5H13l6.5 4-4.2 6.5H11l3.6-5.2L8.5 14l4.2-3H9V8.5Z"
          />
        </svg>
      );
    case 'zinli':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path fill="#fff" d="M8.5 9h15v3.4l-9.2 8.2h9.2V24h-15v-3.4l9.2-8.2H8.5V9Z" />
        </svg>
      );
    case 'wally':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="none"
            stroke="#fff"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m7.2 10 3.4 12 5.4-8.2 5.4 8.2 3.4-12"
          />
        </svg>
      );
    case 'revolut':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#fff"
            d="M10 8h7.2c3.2 0 5.3 1.7 5.3 4.5 0 2.1-1.2 3.6-3.2 4.2L23 24h-3.8l-3.2-6.8h-2.5V24H10V8Zm3.5 3v3.6h3.4c1.3 0 2.1-.7 2.1-1.8 0-1.1-.8-1.8-2.1-1.8h-3.4Z"
          />
        </svg>
      );
    case 'okx':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <rect x="7" y="7" width="5.2" height="5.2" rx="1" fill="#fff" />
          <rect x="19.8" y="7" width="5.2" height="5.2" rx="1" fill="#fff" />
          <rect x="13.4" y="13.4" width="5.2" height="5.2" rx="1" fill="#fff" />
          <rect x="7" y="19.8" width="5.2" height="5.2" rx="1" fill="#fff" />
          <rect x="19.8" y="19.8" width="5.2" height="5.2" rx="1" fill="#fff" />
        </svg>
      );
    case 'airtm':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#fff"
            d="M16 7.5c-4.5 0-8 3.3-8 7.6 0 2.6 1.3 4.8 3.4 6.2l4.6 3.2 4.6-3.2c2.1-1.4 3.4-3.6 3.4-6.2 0-4.3-3.5-7.6-8-7.6Zm0 4.3a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6Z"
          />
        </svg>
      );
    case 'facebank':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path fill="#fff" d="M10 8h12v3.3h-8.3v3.3h6.8v3.2h-6.8V24H10V8Z" />
        </svg>
      );
    case 'movistar':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <path
            fill="#fff"
            d="M6.8 20.5c1-7 4.2-10 6.8-10 2.1 0 2.5 3.6 3.4 3.6 1 0 2-3.8 4.4-3.8 2.4 0 3.7 3.8 3.8 10.2-1.8 1-3.1-.3-3.4-3-.3-2.5-.9-3-1.4-3-.7 0-1.4 2.8-3.4 2.8-2 0-2.5-3-3.3-3-.7 0-1.7 1.8-2.2 4.8-.4 2-3.2 2.4-4.7 1.4Z"
          />
        </svg>
      );
    case 'digitel':
      return (
        <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
          <text
            x="16"
            y="20"
            textAnchor="middle"
            fill="#fff"
            fontSize="10.5"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            412
          </text>
        </svg>
      );
    default: {
      const bank = getBankPreset(id);
      const text = bank?.short ?? id.slice(0, 3).toUpperCase();
      const fontSize = text.length >= 4 ? 7.5 : text.length === 3 ? 9 : 11;
      return (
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
      );
    }
  }
}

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
  const bg = color ?? bank?.color ?? '#1552DC';
  const sizes = {
    sm: 'h-8 w-8 rounded-lg p-1',
    md: 'h-10 w-10 rounded-xl p-1',
    lg: 'h-12 w-12 rounded-2xl p-1.5',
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

  return (
    <span
      className={cn('flex shrink-0 items-center justify-center shadow-xs', sizes, className)}
      style={{ backgroundColor: bg }}
    >
      <BankEmblem id={bankId} />
    </span>
  );
}

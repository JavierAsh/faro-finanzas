import type { Currency } from '../types';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Acepta montos escritos como "1.234,56", "1234.56", "12,5" o "1,234.56".
 */
export function parseAmount(input: string): number {
  if (!input) return 0;
  let s = input.replace(/\s/g, '').replace(/[^\d.,-]/g, '');
  const negative = s.trim().startsWith('-');
  s = s.replace(/-/g, '');
  if (!s) return 0;
  if (s.includes(',') && s.includes('.')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(/,/g, '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (s.includes(',')) {
    s = s.replace(/,/g, '.');
  } else if ((s.match(/\./g) || []).length > 1) {
    s = s.replace(/\./g, '');
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return negative ? -n : n;
}

export function getCurrency(code: string, currencies: Currency[]): Currency {
  return (
    currencies.find((c) => c.code === code) ?? {
      code,
      name: code,
      symbol: code,
      usdRate: 1,
      enabled: true,
      decimals: 2,
    }
  );
}

export function convert(
  amount: number,
  fromCode: string,
  toCode: string,
  currencies: Currency[],
): number {
  if (fromCode === toCode || amount === 0) return amount;
  const from = getCurrency(fromCode, currencies);
  const to = getCurrency(toCode, currencies);
  // Los bolívares se adaptan directamente a la tasa en Bs. de la moneda elegida (ej. USDT paralelo),
  // mientras las monedas internacionales mantienen su paridad relativa al dólar (1 USD = 1 USDT).
  if (fromCode === 'VES' && to.vesRate && to.vesRate > 0) {
    return amount / to.vesRate;
  }
  if (toCode === 'VES' && from.vesRate && from.vesRate > 0) {
    return amount * from.vesRate;
  }
  const fromRate = from.usdRate > 0 ? from.usdRate : 1;
  const toRate = to.usdRate > 0 ? to.usdRate : 1;
  return (amount / fromRate) * toRate;
}

export function rateBetween(fromCode: string, toCode: string, currencies: Currency[]): number {
  return convert(1, fromCode, toCode, currencies);
}

const numberFormatters = new Map<string, Intl.NumberFormat>();

function getNumberFormatter(decimals: number): Intl.NumberFormat {
  const key = `std:${decimals}`;
  let f = numberFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    numberFormatters.set(key, f);
  }
  return f;
}

function getCompactFormatter(decimals: number): Intl.NumberFormat {
  const key = `cmp:${decimals}`;
  let f = numberFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('es-VE', {
      notation: 'compact',
      maximumFractionDigits: decimals,
    });
    numberFormatters.set(key, f);
  }
  return f;
}

export function formatNumber(value: number, decimals = 2): string {
  return getNumberFormatter(decimals).format(value);
}

export function formatCompact(value: number): string {
  if (Math.abs(value) < 10000) return formatNumber(value, 0);
  return getCompactFormatter(1).format(value);
}

export interface FormatMoneyOptions {
  /** Fuerza decimales (por defecto los de la moneda) */
  decimals?: number;
  compact?: boolean;
  /** Muestra "+" para positivos */
  signed?: boolean;
  abs?: boolean;
  showSymbol?: boolean;
}

export function formatMoney(
  amount: number,
  currencyCode: string,
  currencies: Currency[],
  opts: FormatMoneyOptions = {},
): string {
  const currency = getCurrency(currencyCode, currencies);
  const decimals = opts.decimals ?? currency.decimals ?? 2;
  const value = opts.abs ? Math.abs(amount) : amount;
  const numberStr = opts.compact
    ? getCompactFormatter(1).format(value)
    : getNumberFormatter(decimals).format(value);

  if (opts.showSymbol === false) {
    const sign = opts.signed && value > 0 ? '+' : '';
    return `${sign}${numberStr}`;
  }

  const symbol = currency.symbol || currency.code;
  const sign = opts.signed && value > 0 ? '+' : '';
  if (currency.suffix) {
    return `${sign}${numberStr} ${symbol}`;
  }
  const noSpace = symbol === '$' || symbol === '€' || symbol.endsWith('$');
  return `${sign}${symbol}${noSpace ? '' : ' '}${numberStr}`;
}

/** Formatea una tasa: 1 USD = Bs. 939,56 */
export function formatRate(rate: number): string {
  if (rate >= 100) {
    return getNumberFormatter(2).format(rate);
  }
  if (rate >= 1) {
    return getNumberFormatter(4).format(rate);
  }
  return getNumberFormatter(6).format(rate);
}

export function formatPercent(value: number, decimals = 0): string {
  const f = getNumberFormatter(decimals);
  return `${f.format(value)}%`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Convierte #RRGGBB + alfa a rgba() */
export function colorAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num) || full.length !== 6) return hex;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeJsonParse<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

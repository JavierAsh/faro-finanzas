import { describe, expect, it } from 'vitest';
import type { Currency } from '../types';
import {
  colorAlpha,
  convert,
  formatMoney,
  formatNumber,
  formatPercent,
  getCurrency,
  initials,
  parseAmount,
  roundTo,
  safeJsonParse,
} from './utils';

const currencies: Currency[] = [
  { code: 'USD', name: 'Dólar', symbol: '$', usdRate: 1, enabled: true, decimals: 2 },
  { code: 'VES', name: 'Bolívar', symbol: 'Bs.', usdRate: 939.5581, enabled: true, decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', usdRate: 0.927, enabled: true, decimals: 2 },
  {
    code: 'USDT',
    name: 'Tether',
    symbol: 'USDT',
    usdRate: 1,
    vesRate: 1061.31,
    enabled: true,
    suffix: true,
    decimals: 2,
  },
];

describe('parseAmount', () => {
  it('acepta formato venezolano con miles y decimales', () => {
    expect(parseAmount('1.234,56')).toBe(1234.56);
    expect(parseAmount('12,5')).toBe(12.5);
  });

  it('acepta formato con punto decimal', () => {
    expect(parseAmount('1234.56')).toBe(1234.56);
    expect(parseAmount('1500')).toBe(1500);
    expect(parseAmount('1,234.56')).toBe(1234.56);
  });

  it('maneja negativos, espacios y valores vacíos', () => {
    expect(parseAmount('-50,25')).toBe(-50.25);
    expect(parseAmount(' 1 500 ')).toBe(1500);
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('abc')).toBe(0);
  });
});

describe('roundTo y formatos numéricos', () => {
  it('redondea a los decimales indicados', () => {
    expect(roundTo(10.556, 2)).toBe(10.56);
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(939.55814, 4)).toBe(939.5581);
  });

  it('formatea números y porcentajes en es-VE', () => {
    expect(formatNumber(1234.5)).toContain('1.234,50');
    expect(formatPercent(38.4)).toBe('38%');
    expect(formatPercent(12.34, 1)).toBe('12,3%');
  });
});

describe('convert', () => {
  it('convierte entre monedas usando tasas relativas al USD y vesRate para Bs.', () => {
    expect(convert(100, 'USD', 'VES', currencies)).toBeCloseTo(93955.81, 2);
    expect(convert(939.5581, 'VES', 'USD', currencies)).toBeCloseTo(1, 6);
    expect(convert(100, 'EUR', 'USD', currencies)).toBeCloseTo(107.8749, 3);
    expect(convert(100, 'USDT', 'USD', currencies)).toBe(100);
    expect(convert(1061.31, 'VES', 'USDT', currencies)).toBeCloseTo(1, 6);
    expect(convert(10, 'USDT', 'VES', currencies)).toBeCloseTo(10613.1, 2);
  });

  it('devuelve el mismo monto si la moneda coincide', () => {
    expect(convert(250, 'USD', 'USD', currencies)).toBe(250);
  });
});

describe('formatMoney', () => {
  it('muestra símbolo y separadores localizados', () => {
    expect(formatMoney(1234.56, 'USD', currencies)).toBe('$1.234,56');
    expect(formatMoney(1234.56, 'VES', currencies)).toBe('Bs. 1.234,56');
    expect(formatMoney(12.5, 'USDT', currencies)).toBe('12,50 USDT');
  });

  it('soporta signo, valores absolutos y modo compacto', () => {
    expect(formatMoney(1250, 'USD', currencies, { signed: true, decimals: 0 })).toBe('+$1.250');
    expect(formatMoney(-10, 'USD', currencies, { abs: true })).toBe('$10,00');
    expect(formatMoney(1500000, 'VES', currencies, { compact: true })).toMatch(/1,5/);
  });
});

describe('utilidades varias', () => {
  it('getCurrency usa un fallback seguro', () => {
    expect(getCurrency('USD', currencies).symbol).toBe('$');
    expect(getCurrency('XXX', currencies)).toMatchObject({
      code: 'XXX',
      symbol: 'XXX',
      usdRate: 1,
    });
  });

  it('initials, colorAlpha y safeJsonParse', () => {
    expect(initials('Javier Nuñez')).toBe('JN');
    expect(initials('Ana')).toBe('AN');
    expect(initials('  ')).toBe('?');
    expect(colorAlpha('#0E9F6E', 0.5)).toBe('rgba(14, 159, 110, 0.5)');
    expect(safeJsonParse<{ a: number }>('{"a":1}')).toEqual({ a: 1 });
    expect(safeJsonParse('no-json')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import type { Account, Category, Currency } from '../types';
import { parseVoiceShoppingItem, parseVoiceTransaction } from './voice';

const currencies: Currency[] = [
  { code: 'USD', name: 'Dólar', symbol: '$', usdRate: 1, enabled: true, decimals: 2 },
  { code: 'VES', name: 'Bolívar', symbol: 'Bs.', usdRate: 940, enabled: true, decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', usdRate: 0.92, enabled: true, decimals: 2 },
  {
    code: 'USDT',
    name: 'Tether',
    symbol: 'USDT',
    usdRate: 0.9,
    enabled: true,
    suffix: true,
    decimals: 2,
  },
];

const accounts: Account[] = [
  {
    id: 'acc-banesco',
    name: 'Banesco',
    type: 'bank',
    bankId: 'banesco',
    currency: 'VES',
    initialBalance: 10000,
    color: '#007A4B',
    icon: 'landmark',
    includeInNetWorth: true,
    archived: false,
    createdAt: '',
  },
  {
    id: 'acc-zinli',
    name: 'Zinli',
    type: 'wallet',
    bankId: 'zinli',
    currency: 'USD',
    initialBalance: 100,
    color: '#6D28D9',
    icon: 'smartphone',
    includeInNetWorth: true,
    archived: false,
    createdAt: '',
  },
  {
    id: 'acc-cash',
    name: 'Efectivo',
    type: 'cash',
    bankId: 'cash-ves',
    currency: 'VES',
    initialBalance: 5000,
    color: '#F59E0B',
    icon: 'banknote',
    includeInNetWorth: true,
    archived: false,
    createdAt: '',
  },
];

const categories: Category[] = [
  {
    id: 'cat-food',
    name: 'Alimentación',
    type: 'expense',
    emoji: 'shopping-cart',
    color: '#F59E0B',
  },
  {
    id: 'cat-delivery',
    name: 'Cafés y delivery',
    type: 'expense',
    emoji: 'coffee',
    color: '#D97706',
  },
  { id: 'cat-transport', name: 'Transporte', type: 'expense', emoji: 'car', color: '#3B82F6' },
  { id: 'cat-other', name: 'Otros', type: 'expense', emoji: 'package', color: '#94A3B8' },
  { id: 'cat-salary', name: 'Salario', type: 'income', emoji: 'briefcase', color: '#0E9F6E' },
  {
    id: 'cat-other-income',
    name: 'Otros ingresos',
    type: 'income',
    emoji: 'plus-circle',
    color: '#94A3B8',
  },
];

const today = new Date(2026, 11, 17);

describe('dictado por voz', () => {
  it('interpreta un gasto en dólares sobre una cuenta en bolívares y convierte el monto', () => {
    const parsed = parseVoiceTransaction('Gasté 10 dólares en café con Banesco ayer', {
      accounts,
      categories,
      currencies,
      today,
    });
    expect(parsed.type).toBe('expense');
    expect(parsed.rawAmount).toBe(10);
    expect(parsed.spokenCurrency).toBe('USD');
    expect(parsed.accountId).toBe('acc-banesco');
    expect(parsed.amount).toBe(9400);
    expect(parsed.convertedFromSpoken).toBe(true);
    expect(parsed.categoryId).toBe('cat-delivery');
    expect(parsed.date).toBe('2026-12-16');
    expect(parsed.note).toBe('Café');
  });

  it('interpreta números en palabras y montos con "con"', () => {
    const parsed = parseVoiceTransaction('Pagué doce con cincuenta dólares en almuerzo por Zinli', {
      accounts,
      categories,
      currencies,
      today,
    });
    expect(parsed.type).toBe('expense');
    expect(parsed.rawAmount).toBe(12.5);
    expect(parsed.amount).toBe(12.5);
    expect(parsed.accountId).toBe('acc-zinli');
    expect(parsed.categoryId).toBe('cat-food');
    expect(parsed.convertedFromSpoken).toBe(false);
  });

  it('interpreta un ingreso por voz', () => {
    const parsed = parseVoiceTransaction('Recibí 200 dólares de sueldo en Zinli', {
      accounts,
      categories,
      currencies,
      today,
    });
    expect(parsed.type).toBe('income');
    expect(parsed.amount).toBe(200);
    expect(parsed.accountId).toBe('acc-zinli');
    expect(parsed.categoryId).toBe('cat-salary');
    expect(parsed.date).toBe('2026-12-17');
  });

  it('interpreta una transferencia entre dos cuentas con conversión', () => {
    const parsed = parseVoiceTransaction('Transferí 50 dólares de Zinli a Banesco', {
      accounts,
      categories,
      currencies,
      today,
    });
    expect(parsed.type).toBe('transfer');
    expect(parsed.accountId).toBe('acc-zinli');
    expect(parsed.toAccountId).toBe('acc-banesco');
    expect(parsed.amount).toBe(50);
    expect(parsed.toAmount).toBe(47000);
  });

  it('interpreta ítems de lista de compras por voz', () => {
    const item = parseVoiceShoppingItem('2 kilos de harina pan a 1,40');
    expect(item).toEqual({
      name: 'Harina pan',
      qty: 2,
      unit: 'kg',
      price: 1.4,
    });
  });
});

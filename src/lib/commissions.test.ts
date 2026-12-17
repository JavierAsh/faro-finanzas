import { describe, expect, it } from 'vitest';
import type { Currency } from '../types';
import {
  COMMISSION_MIN_VES,
  computePresetCommission,
  getCommissionMethodLabel,
} from './commissions';

const currencies: Currency[] = [
  { code: 'USD', name: 'Dólar', symbol: '$', usdRate: 1, enabled: true, decimals: 2 },
  { code: 'VES', name: 'Bolívar', symbol: 'Bs.', usdRate: 939.56, enabled: true, decimals: 2 },
];

describe('comisiones bancarias Venezuela', () => {
  it('aplica la comisión mínima en Bs. para Pago Móvil P2P cuando el 0,30% es menor al mínimo', () => {
    const res = computePresetCommission({
      amount: 500,
      currencyCode: 'VES',
      method: 'pago_movil_p2p',
      currencies,
    });
    expect(res.minInCurrency).toBe(COMMISSION_MIN_VES);
    expect(res.fee).toBe(14);
    expect(res.usesMinimum).toBe(true);
  });

  it('prefija la comisión mínima incluso cuando el monto aún está vacío', () => {
    const res = computePresetCommission({
      amount: 0,
      currencyCode: 'VES',
      method: 'pago_movil_p2p',
      currencies,
    });
    expect(res.fee).toBe(COMMISSION_MIN_VES);
    expect(res.usesMinimum).toBe(true);
  });

  it('calcula el porcentaje real cuando supera el mínimo regulado BCV', () => {
    const p2p = computePresetCommission({
      amount: 10000,
      currencyCode: 'VES',
      method: 'pago_movil_p2p',
      currencies,
    });
    expect(p2p.fee).toBe(30);
    expect(p2p.usesMinimum).toBe(false);

    const p2c = computePresetCommission({
      amount: 2000,
      currencyCode: 'VES',
      method: 'pago_movil_p2c',
      currencies,
    });
    expect(p2c.fee).toBe(30);

    const transferOther = computePresetCommission({
      amount: 5000,
      currencyCode: 'VES',
      method: 'transfer_other',
      currencies,
    });
    expect(transferOther.fee).toBe(20);
  });

  it('devuelve cero en mismo banco y convierte el mínimo al operar en divisas', () => {
    const same = computePresetCommission({
      amount: 5000,
      currencyCode: 'VES',
      method: 'transfer_same',
      currencies,
    });
    expect(same.fee).toBe(0);

    const usd = computePresetCommission({
      amount: 100,
      currencyCode: 'USD',
      method: 'c2p',
      currencies,
    });
    expect(usd.fee).toBe(2);
    expect(usd.minInCurrency).toBe(0.01);
    expect(getCommissionMethodLabel('pago_movil_p2p')).toBe('Pago Móvil P2P');
  });
});

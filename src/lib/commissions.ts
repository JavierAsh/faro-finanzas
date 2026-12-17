import type { CommissionMethod, Currency } from '../types';
import { convert, roundTo } from './utils';

/** Tarifa mínima de referencia BCV vigente en Venezuela para operaciones electrónicas en Bs. */
export const COMMISSION_MIN_VES = 14;

export interface CommissionPreset {
  id: CommissionMethod;
  label: string;
  shortLabel: string;
  description: string;
  ratePct: number;
  minVes: number;
}

export const COMMISSION_PRESETS: CommissionPreset[] = [
  {
    id: 'pago_movil_p2p',
    label: 'Pago Móvil P2P',
    shortLabel: 'Pago Móvil P2P',
    description: 'Persona a persona · 0,30 % (mín. Bs. 14,00)',
    ratePct: 0.3,
    minVes: COMMISSION_MIN_VES,
  },
  {
    id: 'pago_movil_p2c',
    label: 'Pago Móvil P2C',
    shortLabel: 'Pago Móvil P2C',
    description: 'Persona a comercio · 1,50 % (mín. Bs. 14,00)',
    ratePct: 1.5,
    minVes: COMMISSION_MIN_VES,
  },
  {
    id: 'c2p',
    label: 'C2P / Débito inmediato',
    shortLabel: 'C2P / Débito',
    description: 'Cobro autorizado · 2,00 % (mín. Bs. 14,00)',
    ratePct: 2.0,
    minVes: COMMISSION_MIN_VES,
  },
  {
    id: 'transfer_other',
    label: 'Transferencia otros bancos',
    shortLabel: 'Otros bancos',
    description: 'Crédito inmediato / interbancaria · 0,40 % (mín. Bs. 14,00)',
    ratePct: 0.4,
    minVes: COMMISSION_MIN_VES,
  },
  {
    id: 'transfer_same',
    label: 'Mismo banco',
    shortLabel: 'Mismo banco',
    description: 'Entre cuentas del mismo banco (sin recargo)',
    ratePct: 0,
    minVes: 0,
  },
  {
    id: 'custom',
    label: 'Personalizada',
    shortLabel: 'Personalizada',
    description: 'Escribe manualmente la comisión cobrada',
    ratePct: 0,
    minVes: 0,
  },
];

export function getCommissionPreset(method: CommissionMethod): CommissionPreset {
  return COMMISSION_PRESETS.find((p) => p.id === method) ?? COMMISSION_PRESETS[0];
}

export function getCommissionMethodLabel(method?: CommissionMethod): string | null {
  if (!method) return null;
  return COMMISSION_PRESETS.find((p) => p.id === method)?.label ?? null;
}

export function computePresetCommission({
  amount,
  currencyCode,
  method,
  currencies,
}: {
  amount: number;
  currencyCode: string;
  method: CommissionMethod;
  currencies: Currency[];
}): {
  fee: number;
  minInCurrency: number;
  ratePct: number;
  usesMinimum: boolean;
} {
  const preset = getCommissionPreset(method);
  if (preset.ratePct <= 0 && preset.minVes <= 0) {
    return { fee: 0, minInCurrency: 0, ratePct: 0, usesMinimum: false };
  }

  let minInCurrency = 0;
  if (preset.minVes > 0) {
    if (currencyCode === 'VES') {
      minInCurrency = preset.minVes;
    } else {
      const converted = roundTo(convert(preset.minVes, 'VES', currencyCode, currencies), 2);
      minInCurrency = converted > 0 ? converted : 0.01;
    }
  }

  const pctFee = amount > 0 && preset.ratePct > 0 ? roundTo((amount * preset.ratePct) / 100, 2) : 0;
  const fee = roundTo(Math.max(pctFee, minInCurrency), 2);
  const usesMinimum = minInCurrency > 0 && minInCurrency >= pctFee;

  return {
    fee,
    minInCurrency,
    ratePct: preset.ratePct,
    usesMinimum,
  };
}

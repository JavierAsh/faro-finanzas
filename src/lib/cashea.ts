import { addDays } from 'date-fns';
import type { CasheaData, CasheaInstallment, CasheaPurchase, Currency } from '../types';
import { daysUntil, parseDateSafe, toISO } from './finance';
import { convert, roundTo, uid } from './utils';

export const CASHEA_LEVELS = [
  'Nivel 1',
  'Nivel 2',
  'Nivel 3',
  'Nivel 4',
  'Nivel 5',
  'Nivel 6',
] as const;

export const CASHEA_INSTALLMENT_OPTIONS = [3, 6, 9, 12] as const;
export const CASHEA_INITIAL_PERCENTS = [40, 50, 60] as const;

export const CASHEA_POPULAR_STORES = [
  'Farmatodo',
  'Multimax',
  'Ivoo',
  'Damasco',
  'Excelsior Gama',
  'Beco',
  'Traki',
  'Locatel',
  'Canguro',
] as const;

/**
 * Genera el cronograma quincenal (cada 14 días) de cuotas para una compra en Cashea.
 */
export function buildCasheaSchedule(
  totalAmount: number,
  initialAmount: number,
  installmentCount: number,
  purchaseDate: string,
  opts: {
    firstDueDate?: string;
    paidCount?: number;
  } = {},
): CasheaInstallment[] {
  const count = Math.max(1, Math.min(24, Math.round(installmentCount)));
  const financed = roundTo(Math.max(0, totalAmount - initialAmount), 2);
  if (financed <= 0) return [];

  const purchaseParsed = parseDateSafe(purchaseDate) ?? new Date();
  const firstParsed = opts.firstDueDate ? parseDateSafe(opts.firstDueDate) : null;
  const anchor = firstParsed ?? addDays(purchaseParsed, 14);

  const baseInstallment = roundTo(financed / count, 2);
  const paidCount = Math.max(0, Math.min(count, Math.round(opts.paidCount ?? 0)));

  const items: CasheaInstallment[] = [];
  for (let i = 0; i < count; i++) {
    const isLast = i === count - 1;
    const amount = isLast
      ? roundTo(Math.max(0, financed - baseInstallment * (count - 1)), 2)
      : baseInstallment;
    const dueDate = toISO(addDays(anchor, i * 14));
    const paid = i < paidCount;
    items.push({
      id: uid(),
      number: i + 1,
      dueDate,
      amount,
      paid,
      paidDate: paid ? dueDate : undefined,
    });
  }
  return items;
}

export function casheaPurchaseFinanced(purchase: CasheaPurchase): number {
  if (purchase.installments.length === 0) {
    return roundTo(Math.max(0, purchase.totalAmount - purchase.initialAmount), 2);
  }
  return roundTo(
    purchase.installments.reduce((sum, i) => sum + i.amount, 0),
    2,
  );
}

export function casheaPurchasePaidInstallments(purchase: CasheaPurchase): number {
  return roundTo(
    purchase.installments.filter((i) => i.paid).reduce((sum, i) => sum + i.amount, 0),
    2,
  );
}

export function casheaPurchaseRemaining(purchase: CasheaPurchase): number {
  return roundTo(
    purchase.installments.filter((i) => !i.paid).reduce((sum, i) => sum + i.amount, 0),
    2,
  );
}

export function isCasheaPurchaseCompleted(purchase: CasheaPurchase): boolean {
  if (purchase.installments.length === 0) return true;
  return casheaPurchaseRemaining(purchase) <= 0.005;
}

export function casheaNextInstallment(purchase: CasheaPurchase): CasheaInstallment | undefined {
  return purchase.installments
    .filter((i) => !i.paid)
    .slice()
    .sort((a, b) =>
      a.dueDate !== b.dueDate ? (a.dueDate < b.dueDate ? -1 : 1) : a.number - b.number,
    )[0];
}

export function isCasheaInstallmentOverdue(
  installment: CasheaInstallment,
  now = new Date(),
): boolean {
  return !installment.paid && daysUntil(installment.dueDate, now) < 0;
}

export interface CasheaUpcomingItem {
  purchase: CasheaPurchase;
  installment: CasheaInstallment;
  diff: number;
  amountUsd: number;
}

export interface CasheaSummary {
  creditLimit: number;
  level?: string;
  inUseUsd: number;
  availableUsd: number;
  usagePct: number;
  totalPendingBase: number;
  activeCount: number;
  completedCount: number;
  overdueCount: number;
  dueSoonCount: number;
  nextDue: CasheaUpcomingItem | null;
  upcoming: CasheaUpcomingItem[];
}

export function casheaSummary(
  cashea: CasheaData | undefined,
  currencies: Currency[],
  baseCurrency: string,
  now = new Date(),
): CasheaSummary {
  const purchases = cashea?.purchases ?? [];
  const creditLimit = cashea?.creditLimit ?? 0;

  let inUseUsd = 0;
  let totalPendingBase = 0;
  let activeCount = 0;
  let completedCount = 0;
  let overdueCount = 0;
  let dueSoonCount = 0;
  const upcoming: CasheaUpcomingItem[] = [];

  for (const purchase of purchases) {
    const remaining = casheaPurchaseRemaining(purchase);
    if (isCasheaPurchaseCompleted(purchase)) {
      completedCount++;
      continue;
    }
    activeCount++;
    inUseUsd += convert(remaining, purchase.currency, 'USD', currencies);
    totalPendingBase += convert(remaining, purchase.currency, baseCurrency, currencies);

    for (const inst of purchase.installments) {
      if (inst.paid) continue;
      const diff = daysUntil(inst.dueDate, now);
      if (diff < 0) overdueCount++;
      else if (diff <= 7) dueSoonCount++;
      upcoming.push({
        purchase,
        installment: inst,
        diff,
        amountUsd: roundTo(convert(inst.amount, purchase.currency, 'USD', currencies), 2),
      });
    }
  }

  upcoming.sort((a, b) => {
    if (a.installment.dueDate !== b.installment.dueDate) {
      return a.installment.dueDate < b.installment.dueDate ? -1 : 1;
    }
    return a.installment.number - b.installment.number;
  });

  const roundedInUseUsd = roundTo(inUseUsd, 2);
  const availableUsd = creditLimit > 0 ? roundTo(Math.max(0, creditLimit - roundedInUseUsd), 2) : 0;
  const usagePct =
    creditLimit > 0 ? Math.min(100, Math.max(0, (roundedInUseUsd / creditLimit) * 100)) : 0;

  return {
    creditLimit,
    level: cashea?.level,
    inUseUsd: roundedInUseUsd,
    availableUsd,
    usagePct,
    totalPendingBase: roundTo(totalPendingBase, 2),
    activeCount,
    completedCount,
    overdueCount,
    dueSoonCount,
    nextDue: upcoming[0] ?? null,
    upcoming,
  };
}

import { describe, expect, it } from 'vitest';
import type { CasheaData, Currency } from '../types';
import {
  buildCasheaSchedule,
  CASHEA_INITIAL_PERCENTS,
  casheaNextInstallment,
  casheaPurchaseFinanced,
  casheaPurchasePaidInstallments,
  casheaPurchaseRemaining,
  casheaSummary,
  isCasheaInstallmentOverdue,
  isCasheaPurchaseCompleted,
} from './cashea';

const currencies: Currency[] = [
  { code: 'USD', name: 'Dólar', symbol: '$', usdRate: 1, enabled: true, decimals: 2 },
  { code: 'VES', name: 'Bolívar', symbol: 'Bs.', usdRate: 940, enabled: true, decimals: 2 },
];

describe('cashea', () => {
  it('incluye inicial 0% y genera cronograma quincenal exacto al centavo cada 14 días', () => {
    expect([...CASHEA_INITIAL_PERCENTS]).toEqual([0, 40, 50, 60]);
    const schedule = buildCasheaSchedule(100, 40, 3, '2026-12-01');
    expect(schedule).toHaveLength(3);
    expect(schedule.map((i) => i.dueDate)).toEqual(['2026-12-15', '2026-12-29', '2027-01-12']);
    expect(schedule.map((i) => i.amount)).toEqual([20, 20, 20]);

    // Caso con decimales periódicos: 100 - 0 = 100 / 3 = 33.33 + 33.33 + 33.34
    const odd = buildCasheaSchedule(100, 0, 3, '2026-12-01');
    const sum = odd.reduce((acc, i) => acc + i.amount, 0);
    expect(Math.round(sum * 100) / 100).toBe(100);
    expect(odd[2].amount).toBe(33.34);
  });

  it('permite marcar cuotas previas pagadas y fecha de primera cuota personalizada', () => {
    const schedule = buildCasheaSchedule(120, 60, 3, '2026-11-01', {
      firstDueDate: '2026-11-15',
      paidCount: 2,
    });
    expect(schedule[0].paid).toBe(true);
    expect(schedule[1].paid).toBe(true);
    expect(schedule[2].paid).toBe(false);
    expect(schedule[2].dueDate).toBe('2026-12-13');
  });

  it('calcula montos pendientes, pagados y próxima cuota', () => {
    const schedule = buildCasheaSchedule(150, 60, 3, '2026-12-01', { paidCount: 1 });
    const purchase = {
      id: 'p1',
      store: 'Multimax',
      currency: 'USD',
      totalAmount: 150,
      initialAmount: 60,
      initialPaid: true,
      purchaseDate: '2026-12-01',
      installmentCount: 3,
      installments: schedule,
      createdAt: '',
    };

    expect(casheaPurchaseFinanced(purchase)).toBe(90);
    expect(casheaPurchasePaidInstallments(purchase)).toBe(30);
    expect(casheaPurchaseRemaining(purchase)).toBe(60);
    expect(isCasheaPurchaseCompleted(purchase)).toBe(false);
    expect(casheaNextInstallment(purchase)?.number).toBe(2);
    expect(isCasheaInstallmentOverdue(schedule[1], new Date(2026, 11, 30))).toBe(true);
    expect(isCasheaInstallmentOverdue(schedule[0], new Date(2026, 11, 30))).toBe(false);
  });

  it('resume línea disponible, en uso, vencidas y próximas cuotas', () => {
    const data: CasheaData = {
      creditLimit: 300,
      level: 'Nivel 3',
      purchases: [
        {
          id: 'p1',
          store: 'Farmatodo',
          currency: 'USD',
          totalAmount: 100,
          initialAmount: 40,
          initialPaid: true,
          purchaseDate: '2026-11-20',
          installmentCount: 3,
          installments: buildCasheaSchedule(100, 40, 3, '2026-11-20'),
          createdAt: '',
        },
        {
          id: 'p2',
          store: 'Ivoo',
          currency: 'USD',
          totalAmount: 90,
          initialAmount: 30,
          initialPaid: true,
          purchaseDate: '2026-10-01',
          installmentCount: 3,
          installments: buildCasheaSchedule(90, 30, 3, '2026-10-01', { paidCount: 3 }),
          createdAt: '',
        },
      ],
    };

    const summary = casheaSummary(data, currencies, 'USD', new Date(2026, 11, 15));
    expect(summary.activeCount).toBe(1);
    expect(summary.completedCount).toBe(1);
    expect(summary.inUseUsd).toBe(60);
    expect(summary.availableUsd).toBe(240);
    expect(summary.usagePct).toBe(20);
    expect(summary.overdueCount).toBe(1); // 2026-12-04 ya venció respecto al 2026-12-15
    expect(summary.dueSoonCount).toBe(1); // 2026-12-18 está en 3 días
    expect(summary.nextDue?.purchase.store).toBe('Farmatodo');
    expect(summary.nextDue?.installment.number).toBe(1);
  });
});

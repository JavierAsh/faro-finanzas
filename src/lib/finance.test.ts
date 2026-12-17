import { describe, expect, it } from 'vitest';
import type { AppData, Currency, Transaction } from '../types';
import {
  advanceRecurringDate,
  alertsFor,
  type CategorySlice,
  categoryBreakdown,
  computeWarrantyExpiry,
  debtPaid,
  debtRemaining,
  financialSummary,
  getAccountBalance,
  getBudgetSpent,
  getPeriodInfo,
  goalProgress,
  goalSaved,
  incomeExpenseBetween,
  isDebtPaid,
  monthlyCashflow,
  netWorth,
  processRecurring,
  rateOnDate,
  recordRateSnapshot,
  toBase,
  txFee,
  txLabel,
  vesEvolutionSeries,
  warrantyDaysRemaining,
} from './finance';

const currencies: Currency[] = [
  { code: 'USD', name: 'Dólar', symbol: '$', usdRate: 1, enabled: true, decimals: 2 },
  { code: 'VES', name: 'Bolívar', symbol: 'Bs.', usdRate: 939.5581, enabled: true, decimals: 2 },
];

function makeState(overrides: Partial<AppData> = {}): AppData {
  return {
    schemaVersion: 1,
    profile: { name: 'Test' },
    settings: {
      baseCurrency: 'USD',
      hideBalances: false,
      autoUpdateRates: false,
      lastRatesUpdate: null,
      currencies,
    },
    accounts: [
      {
        id: 'usd',
        name: 'Cuenta USD',
        type: 'bank',
        currency: 'USD',
        initialBalance: 1000,
        color: '#0E9F6E',
        icon: 'landmark',
        includeInNetWorth: true,
        archived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'ves',
        name: 'Efectivo',
        type: 'cash',
        currency: 'VES',
        initialBalance: 50000,
        color: '#F59E0B',
        icon: 'banknote',
        includeInNetWorth: true,
        archived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    categories: [
      { id: 'food', name: 'Alimentación', type: 'expense', emoji: '🛒', color: '#F59E0B' },
      { id: 'salary', name: 'Salario', type: 'income', emoji: '💼', color: '#0E9F6E' },
    ],
    transactions: [],
    budgets: [],
    recurring: [],
    goals: [],
    debts: [],
    shoppingLists: [],
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function tx(
  partial: Partial<Transaction> & Pick<Transaction, 'type' | 'amount' | 'currency' | 'accountId'>,
): Transaction {
  return {
    id: Math.random().toString(36).slice(2),
    date: '2026-12-10',
    createdAt: '2026-12-10T12:00:00.000Z',
    ...partial,
  };
}

describe('saldos y saldo total', () => {
  it('calcula ingresos, gastos y transferencias entre monedas', () => {
    const state = makeState({
      transactions: [
        tx({ type: 'expense', amount: 50, currency: 'USD', accountId: 'usd', categoryId: 'food' }),
        tx({
          type: 'income',
          amount: 200,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'salary',
        }),
        tx({
          type: 'transfer',
          amount: 100,
          currency: 'USD',
          accountId: 'usd',
          toAccountId: 'ves',
          toAmount: 93955.81,
          toCurrency: 'VES',
        }),
        tx({
          type: 'expense',
          amount: 10000,
          currency: 'VES',
          accountId: 'ves',
          categoryId: 'food',
        }),
      ],
    });

    expect(getAccountBalance('usd', state)).toBe(1050);
    expect(getAccountBalance('ves', state)).toBe(133955.81);
    expect(getAccountBalance('inexistente', state)).toBe(0);
    expect(netWorth(state)).toBeCloseTo(1050 + 133955.81 / 939.5581, 2);
  });

  it('excluye cuentas archivadas o fuera del saldo total', () => {
    const state = makeState();
    state.accounts[1].archived = true;
    expect(netWorth(state)).toBe(1000);
    state.accounts[1].archived = false;
    state.accounts[1].includeInNetWorth = false;
    expect(netWorth(state)).toBe(1000);
  });

  it('solo desglosa los activos y deudas incluidos en el saldo total', () => {
    const state = makeState();
    state.accounts[0].initialBalance = -150;
    state.accounts[1].includeInNetWorth = false;
    expect(financialSummary(state)).toMatchObject({ liquid: 0, debt: -150, net: -150 });
    state.accounts[0].archived = true;
    expect(financialSummary(state).net).toBe(0);
  });

  it('convierte montos a la moneda base', () => {
    const state = makeState();
    expect(toBase(939.5581, 'VES', state)).toBeCloseTo(1, 6);
  });
});

describe('ingresos, gastos y presupuestos', () => {
  it('calcula ingresos y gastos del período sin contar transferencias', () => {
    const state = makeState({
      transactions: [
        tx({
          type: 'income',
          amount: 100,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'salary',
          date: '2026-12-01',
        }),
        tx({
          type: 'expense',
          amount: 20000,
          currency: 'VES',
          accountId: 'ves',
          categoryId: 'food',
          date: '2026-12-02',
        }),
        tx({
          type: 'transfer',
          amount: 50,
          currency: 'USD',
          accountId: 'usd',
          toAccountId: 'ves',
          toAmount: 46977.905,
          toCurrency: 'VES',
          date: '2026-12-02',
        }),
        tx({
          type: 'expense',
          amount: 99,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'food',
          date: '2026-11-30',
        }),
      ],
    });
    const result = incomeExpenseBetween(state, '2026-12-01', '2026-12-31');
    expect(result.income).toBe(100);
    expect(result.expense).toBeCloseTo(20000 / 939.5581, 2);
    expect(result.net).toBeCloseTo(100 - 20000 / 939.5581, 2);
  });

  it('calcula gastos de presupuesto por categoría y mes, convirtiendo monedas', () => {
    const state = makeState({
      transactions: [
        tx({
          type: 'expense',
          amount: 30,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'food',
          date: '2026-12-05',
        }),
        tx({
          type: 'expense',
          amount: 18791.162,
          currency: 'VES',
          accountId: 'ves',
          categoryId: 'food',
          date: '2026-12-06',
        }),
        tx({
          type: 'expense',
          amount: 999,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'food',
          date: '2026-11-06',
        }),
        tx({
          type: 'income',
          amount: 100,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'salary',
          date: '2026-12-06',
        }),
      ],
    });
    const budget = { id: 'b', categoryId: 'food', limit: 100, currency: 'USD', createdAt: '' };
    expect(getBudgetSpent(budget, state, new Date(2026, 11, 15))).toBe(50);
  });

  it('genera desglose por categoría ordenado y con porcentajes', () => {
    const state = makeState({
      transactions: [
        tx({ type: 'expense', amount: 75, currency: 'USD', accountId: 'usd', categoryId: 'food' }),
        tx({ type: 'expense', amount: 25, currency: 'USD', accountId: 'usd', categoryId: 'other' }),
      ],
    });
    const slices: CategorySlice[] = categoryBreakdown(state, '2026-12-01', '2026-12-31', 'expense');
    expect(slices).toHaveLength(2);
    expect(slices[0].category.id).toBe('food');
    expect(slices[0].pct).toBe(75);
    expect(slices[1].category.name).toBe('Sin categoría');
  });

  it('genera flujo mensual con la cantidad de puntos pedida', () => {
    const state = makeState({
      transactions: [
        tx({
          type: 'income',
          amount: 100,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'salary',
          date: '2026-12-01',
        }),
      ],
    });
    const points = monthlyCashflow(state, 3, new Date(2026, 11, 15));
    expect(points).toHaveLength(3);
    expect(points.map((p) => p.key)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(points[2].income).toBe(100);
  });

  it('calcula períodos con comparación anterior', () => {
    const now = new Date(2026, 11, 15);
    const month = getPeriodInfo('month', now);
    expect(month.from).toBe('2026-12-01');
    expect(month.to).toBe('2026-12-31');
    expect(month.prevFrom).toBe('2026-11-01');
    expect(month.prevTo).toBe('2026-11-30');
    const quarter = getPeriodInfo('3m', now);
    expect(quarter.monthCount).toBe(3);
    expect(quarter.from).toBe('2026-10-01');
  });
});

describe('fechas y recurrentes', () => {
  it('avanza fechas manteniendo el día ancla en meses cortos', () => {
    expect(advanceRecurringDate('2026-01-31', 'monthly', 31)).toBe('2026-02-28');
    expect(advanceRecurringDate('2026-02-28', 'monthly', 31)).toBe('2026-03-31');
    expect(advanceRecurringDate('2026-12-31', 'yearly', 31)).toBe('2027-12-31');
    expect(advanceRecurringDate('2026-12-15', 'weekly')).toBe('2026-12-22');
    expect(advanceRecurringDate('2026-12-15', 'biweekly')).toBe('2026-12-29');
  });

  it('procesa recurrentes automáticos vencidos y ignora los manuales', () => {
    const base = makeState();
    const state = makeState({
      recurring: [
        {
          id: 'auto',
          name: 'Internet',
          type: 'expense',
          accountId: 'usd',
          categoryId: 'food',
          amount: 30,
          currency: 'USD',
          frequency: 'monthly',
          nextDate: '2026-10-15',
          anchorDay: 15,
          autoPost: true,
          active: true,
          createdAt: '',
        },
        {
          id: 'manual',
          name: 'Freelance',
          type: 'income',
          accountId: 'usd',
          categoryId: 'salary',
          amount: 100,
          currency: 'USD',
          frequency: 'monthly',
          nextDate: '2026-10-15',
          anchorDay: 15,
          autoPost: false,
          active: true,
          createdAt: '',
        },
      ],
    });
    expect(base.recurring).toHaveLength(0);

    const { data, created } = processRecurring(state, '2026-12-15');
    expect(created).toBe(3);
    expect(data.transactions.map((t) => t.date)).toEqual([
      '2026-10-15',
      '2026-11-15',
      '2026-12-15',
    ]);
    expect(data.recurring[0].nextDate).toBe('2027-01-15');
    expect(data.recurring[1].nextDate).toBe('2026-10-15');
    expect(getAccountBalance('usd', data)).toBe(910);
  });
});

describe('metas y deudas', () => {
  it('calcula ahorro y progreso de metas (incluye retiros)', () => {
    const goal = {
      id: 'g',
      name: 'Viaje',
      target: 500,
      currency: 'USD',
      emoji: '🏖️',
      color: '#3B82F6',
      createdAt: '',
      contributions: [
        { id: '1', amount: 100, date: '2026-12-01' },
        { id: '2', amount: -20, date: '2026-12-02' },
      ],
    };
    expect(goalSaved(goal)).toBe(80);
    expect(goalProgress(goal)).toBe(16);
    expect(goalProgress({ ...goal, target: 0 })).toBe(0);
  });

  it('calcula pagos y saldo pendiente de deudas', () => {
    const debt = {
      id: 'd',
      type: 'payable' as const,
      person: 'Luis',
      amount: 100,
      currency: 'USD',
      date: '2026-12-01',
      payments: [{ id: 'p', amount: 40, date: '2026-12-02' }],
      createdAt: '',
    };
    expect(debtPaid(debt)).toBe(40);
    expect(debtRemaining(debt)).toBe(60);
    expect(isDebtPaid(debt)).toBe(false);
    expect(
      isDebtPaid({
        ...debt,
        payments: [...debt.payments, { id: 'q', amount: 60, date: '2026-12-03' }],
      }),
    ).toBe(true);
    expect(
      debtRemaining({ ...debt, payments: [{ id: 'x', amount: 150, date: '2026-12-03' }] }),
    ).toBe(0);
  });
});

describe('alertas', () => {
  it('distingue el límite exacto del exceso y calcula los avisos en la fecha indicada', () => {
    const state = makeState({
      budgets: [{ id: 'b', categoryId: 'food', limit: 25, currency: 'USD', createdAt: '' }],
      transactions: [
        tx({
          type: 'expense',
          amount: 25,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'food',
          date: '2026-12-10',
        }),
      ],
      recurring: [
        {
          id: 'r',
          name: 'Internet',
          type: 'expense',
          accountId: 'usd',
          categoryId: 'food',
          amount: 30,
          currency: 'USD',
          frequency: 'monthly',
          nextDate: '2026-12-16',
          autoPost: false,
          active: true,
          createdAt: '',
        },
      ],
    });
    const alerts = alertsFor(state, new Date(2026, 11, 15, 18));
    expect(alerts.find((a) => a.id === 'budget-b')?.subtitle).toBe('Límite alcanzado (100%)');
    expect(alerts.find((a) => a.id === 'rec-r')?.subtitle).toMatch(/^En 1 día/);
  });

  it('genera alertas de deudas vencidas y presupuestos excedidos', () => {
    const state = makeState({
      budgets: [{ id: 'b', categoryId: 'food', limit: 10, currency: 'USD', createdAt: '' }],
      transactions: [
        tx({
          type: 'expense',
          amount: 25,
          currency: 'USD',
          accountId: 'usd',
          categoryId: 'food',
          date: '2026-12-10',
        }),
      ],
      debts: [
        {
          id: 'd',
          type: 'payable',
          person: 'Luis',
          amount: 100,
          currency: 'USD',
          date: '2020-01-01',
          dueDate: '2020-02-01',
          payments: [],
          createdAt: '',
        },
      ],
      cashea: {
        creditLimit: 200,
        purchases: [
          {
            id: 'c1',
            store: 'Farmatodo',
            currency: 'USD',
            totalAmount: 100,
            initialAmount: 40,
            initialPaid: true,
            purchaseDate: '2026-12-01',
            installmentCount: 3,
            installments: [
              {
                id: 'i1',
                number: 1,
                dueDate: '2026-12-17',
                amount: 20,
                paid: false,
              },
            ],
            createdAt: '',
          },
        ],
      },
    });
    const alerts = alertsFor(state, new Date(2026, 11, 15));
    expect(alerts.some((a) => a.id === 'budget-b' && a.tone === 'danger')).toBe(true);
    expect(alerts.some((a) => a.id === 'debt-d' && a.tone === 'danger')).toBe(true);
    expect(alerts.some((a) => a.id === 'cashea-c1' && a.to === '/cashea')).toBe(true);

    state.settings.hideBalances = true;
    const masked = alertsFor(state, new Date(2026, 11, 15));
    expect(masked).toHaveLength(alerts.length);
    for (const item of masked) {
      expect(item.subtitle).toContain('••••••');
      expect(item.subtitle).not.toMatch(/\$|100,00|15,00/);
    }
  });
});

describe('egresos, tasas históricas en bolívares y garantías', () => {
  it('etiqueta los movimientos de salida como Egreso', () => {
    expect(txLabel('expense')).toBe('Egreso');
    expect(txLabel('income')).toBe('Ingreso');
    expect(txLabel('transfer')).toBe('Transferencia');
  });

  it('registra instantáneas diarias de tasa y calcula evolución de bolívares por día', () => {
    const baseState = makeState({
      accounts: [
        {
          id: 'ves-1',
          name: 'Banco en Bs',
          type: 'bank',
          currency: 'VES',
          initialBalance: 10000,
          color: '#000',
          icon: 'landmark',
          includeInNetWorth: true,
          archived: false,
          createdAt: '',
        },
      ],
      transactions: [
        {
          id: 'tx-1',
          type: 'income',
          amount: 5000,
          currency: 'VES',
          accountId: 'ves-1',
          date: '2026-12-03',
          createdAt: '',
        },
      ],
    });

    let history = recordRateSnapshot(
      [],
      currencies.map((c) => (c.code === 'VES' ? { ...c, usdRate: 40 } : c)),
      '2026-12-01',
    );
    history = recordRateSnapshot(
      history,
      currencies.map((c) => (c.code === 'VES' ? { ...c, usdRate: 50 } : c)),
      '2026-12-03',
    );
    baseState.rateHistory = history;

    expect(rateOnDate(baseState, 'USD', '2026-12-02')).toBe(40);
    expect(rateOnDate(baseState, 'USD', '2026-12-04')).toBe(50);

    const series = vesEvolutionSeries(
      baseState,
      'USD',
      '2026-12-01',
      '2026-12-04',
      new Date(2026, 11, 10),
    );
    expect(series).toHaveLength(4);
    expect(series[0].vesBalance).toBe(10000);
    expect(series[0].convertedValue).toBe(250); // 10000 / 40
    expect(series[2].vesBalance).toBe(15000);
    expect(series[2].convertedValue).toBe(300); // 15000 / 50
  });

  it('calcula vencimientos de garantía y genera alerta dentro de 15 días', () => {
    expect(computeWarrantyExpiry('2026-01-15', 12)).toBe('2027-01-15');
    const warranty = {
      id: 'w-1',
      product: 'Licuadora Oster',
      purchaseDate: '2026-06-20',
      expiresAt: '2026-12-20',
      months: 6,
      createdAt: '',
    };
    const farWarranty = {
      ...warranty,
      id: 'w-2',
      product: 'Televisor',
      expiresAt: '2027-06-01',
    };

    const now = new Date(2026, 11, 15);
    expect(warrantyDaysRemaining(warranty, now)).toBe(5);

    const state = makeState({ warranties: [warranty, farWarranty] });
    const alerts = alertsFor(state, now);
    expect(alerts.some((a) => a.id === 'warranty-w-1' && a.to === '/warranties')).toBe(true);
    expect(alerts.some((a) => a.id === 'warranty-w-2')).toBe(false);
  });

  it('mantiene paridad $1 = 1 USDT entre cuentas internacionales y adapta Bs. según tasa elegida', () => {
    const customCurrencies: Currency[] = [
      { code: 'USD', name: 'Dólar', symbol: '$', usdRate: 1, enabled: true, decimals: 2 },
      { code: 'VES', name: 'Bolívar', symbol: 'Bs.', usdRate: 500, enabled: true, decimals: 2 },
      {
        code: 'USDT',
        name: 'Tether',
        symbol: 'USDT',
        usdRate: 1,
        vesRate: 600,
        enabled: true,
        decimals: 2,
      },
    ];
    const state = makeState({
      settings: {
        baseCurrency: 'USD',
        hideBalances: false,
        autoUpdateRates: false,
        lastRatesUpdate: null,
        currencies: customCurrencies,
      },
      accounts: [
        {
          id: 'a-usd',
          name: 'Zinli',
          type: 'wallet',
          currency: 'USD',
          initialBalance: 100,
          color: '#000',
          icon: 'wallet',
          includeInNetWorth: true,
          archived: false,
          createdAt: '',
        },
        {
          id: 'a-usdt',
          name: 'Binance USDT',
          type: 'crypto',
          currency: 'USDT',
          initialBalance: 100,
          color: '#000',
          icon: 'bitcoin',
          includeInNetWorth: true,
          archived: false,
          createdAt: '',
        },
        {
          id: 'a-ves',
          name: 'Banesco',
          type: 'bank',
          currency: 'VES',
          initialBalance: 60000,
          color: '#000',
          icon: 'landmark',
          includeInNetWorth: true,
          archived: false,
          createdAt: '',
        },
      ],
    });

    // En USD: $100 + $100 + (60000 / 500 = $120) = $320
    expect(financialSummary(state, 'USD').net).toBe(320);
    // En USDT: $100 + 100 USDT + (60000 / 600 = 100 USDT) = 300 USDT
    expect(financialSummary(state, 'USDT').net).toBe(300);

    // Rate snapshot también conserva tasa directa de USDT en bolívares para Analíticas
    state.rateHistory = recordRateSnapshot([], customCurrencies, '2026-12-01');
    expect(rateOnDate(state, 'USDT', '2026-12-01')).toBe(600);
    expect(rateOnDate(state, 'USD', '2026-12-01')).toBe(500);
  });

  it('descuenta comisiones en egresos y transferencias y actualiza saldos y totales', () => {
    const state = makeState({
      budgets: [{ id: 'b-food', categoryId: 'food', limit: 100, currency: 'USD', createdAt: '' }],
      transactions: [
        tx({
          type: 'expense',
          amount: 1000,
          fee: 14,
          feeMethod: 'pago_movil_p2p',
          currency: 'VES',
          accountId: 'ves',
          categoryId: 'food',
          date: '2026-12-10',
        }),
        tx({
          type: 'transfer',
          amount: 2000,
          toAmount: 2000,
          fee: 20,
          feeMethod: 'transfer_other',
          currency: 'VES',
          toCurrency: 'VES',
          accountId: 'ves',
          toAccountId: 'usd',
          date: '2026-12-10',
        }),
      ],
    });

    expect(txFee(state.transactions[0])).toBe(14);
    // 50000 - (1000 + 14) - (2000 + 20) = 46966 Bs.
    expect(getAccountBalance('ves', state)).toBe(46966);
    // Destino recibió 2000 íntegros
    expect(getAccountBalance('usd', state)).toBe(3000);
    // Egreso en resumen = (1014 + 20) / 939.5581
    const summary = incomeExpenseBetween(state, '2026-12-01', '2026-12-31');
    expect(summary.expense).toBeCloseTo(1034 / 939.5581, 2);
    // Presupuesto y categoría reflejan base + comisión del egreso (1014 / 939.5581)
    expect(getBudgetSpent(state.budgets[0], state, new Date('2026-12-15T12:00:00Z'))).toBeCloseTo(
      1014 / 939.5581,
      2,
    );
    const slices = categoryBreakdown(state, '2026-12-01', '2026-12-31', 'expense');
    expect(slices[0].amount).toBeCloseTo(1014 / 939.5581, 2);
  });
});

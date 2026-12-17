import {
  addDays,
  addMonths,
  getDaysInMonth,
  parseISO,
  setDate,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns';
import type {
  Account,
  AppData,
  Budget,
  CasheaData,
  CasheaPurchase,
  Currency,
  Debt,
  Goal,
  HomeCardId,
  PaymentProfile,
  RateSnapshot,
  Recurring,
  ShoppingList,
  Transaction,
  TxType,
  Warranty,
} from '../types';
import { buildCasheaSchedule } from './cashea';
import {
  DATA_SCHEMA_VERSION,
  DEFAULT_CATEGORIES,
  DEFAULT_CURRENCIES,
  EXTRA_CURRENCIES,
  HOME_CARD_DEFAULT,
  HOME_CARD_OPTIONS,
} from './constants';
import { advanceRecurringDate, recordRateSnapshot, todayISO, toISO } from './finance';
import { resolveIconName } from './icons';
import { convert, roundTo, uid } from './utils';

export function cloneDefaultCurrencies(): Currency[] {
  return DEFAULT_CURRENCIES.map((c) => ({ ...c }));
}

export function createEmptyState(name: string, baseCurrency = 'USD'): AppData {
  const currencies = cloneDefaultCurrencies();
  return {
    schemaVersion: DATA_SCHEMA_VERSION,
    profile: { name: name.trim() || 'Bienvenido' },
    settings: {
      baseCurrency,
      hideBalances: false,
      autoUpdateRates: true,
      lastRatesUpdate: null,
      currencies,
      showCasheaInSidebar: true,
      showCalculatorOnHome: true,
      topbarRateFrom: 'USD',
      topbarRateTo: 'VES',
      paymentProfiles: [],
      homeCards: [...HOME_CARD_DEFAULT],
    },
    accounts: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    budgets: [],
    recurring: [],
    goals: [],
    debts: [],
    shoppingLists: [],
    cashea: {
      creditLimit: 0,
      purchases: [],
    },
    warranties: [],
    rateHistory: recordRateSnapshot([], currencies, todayISO()),
    updatedAt: new Date().toISOString(),
  };
}

/* ------------------------------- Demo ------------------------------- */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDemoState(name: string, baseCurrency = 'USD'): AppData {
  const data = createEmptyState(name || 'Javier', baseCurrency);
  const currencies = data.settings.currencies;
  const rng = mulberry32(20261215);
  const now = new Date();
  const todayStr = todayISO();
  const createdISO = toISO(subDays(now, 190));
  const createdStamp = `${createdISO}T09:00:00.000Z`;
  let seq = 0;

  const accounts: Account[] = [
    {
      id: 'acc-banesco',
      name: 'Banesco',
      type: 'bank',
      scope: 'national',
      bankId: 'banesco',
      currency: 'VES',
      initialBalance: 18500,
      color: '#007A4B',
      icon: 'landmark',
      includeInNetWorth: true,
      archived: false,
      createdAt: createdStamp,
    },
    {
      id: 'acc-usd',
      name: 'Cuenta en dólares',
      type: 'bank',
      scope: 'international',
      currency: 'USD',
      initialBalance: 320,
      color: '#3B82F6',
      icon: 'landmark',
      includeInNetWorth: true,
      archived: false,
      createdAt: createdStamp,
    },
    {
      id: 'acc-cash',
      name: 'Efectivo',
      type: 'cash',
      scope: 'national',
      bankId: 'cash-ves',
      currency: 'VES',
      initialBalance: 6200,
      color: '#F59E0B',
      icon: 'banknote',
      includeInNetWorth: true,
      archived: false,
      createdAt: createdStamp,
    },
    {
      id: 'acc-zinli',
      name: 'Zinli',
      type: 'wallet',
      scope: 'international',
      bankId: 'zinli',
      currency: 'USD',
      initialBalance: 75,
      color: '#6D28D9',
      icon: 'smartphone',
      includeInNetWorth: true,
      archived: false,
      createdAt: createdStamp,
    },
    {
      id: 'acc-usdt',
      name: 'Binance USDT',
      type: 'crypto',
      scope: 'international',
      bankId: 'binance',
      currency: 'USDT',
      initialBalance: 280,
      color: '#D97706',
      icon: 'bitcoin',
      includeInNetWorth: true,
      archived: false,
      createdAt: createdStamp,
    },
  ];
  data.accounts = accounts;

  const transactions: Transaction[] = [];
  const push = (
    date: string | null,
    type: TxType,
    amount: number,
    currency: string,
    accountId: string,
    categoryId?: string,
    note?: string,
    extra: Partial<Transaction> = {},
  ) => {
    if (!date || date > todayStr) return;
    seq++;
    transactions.push({
      id: uid(),
      type,
      amount: roundTo(amount, 2),
      currency,
      accountId,
      categoryId,
      date,
      note,
      createdAt: `${date}T${String(10 + (seq % 10)).padStart(2, '0')}:${String(seq % 60).padStart(2, '0')}:00.000Z`,
      ...extra,
    });
  };

  const dateInMonth = (monthStart: Date, day: number): string | null => {
    const last = getDaysInMonth(monthStart);
    if (day > last) return null;
    const d = setDate(monthStart, day);
    const iso = toISO(d);
    return iso > todayStr ? null : iso;
  };

  const vary = (base: number, spread = 0.18) => base * (1 - spread + rng() * spread * 2);
  const roundVes = (n: number) => Math.round(n / 10) * 10;

  for (let i = 5; i >= 0; i--) {
    const monthStart = startOfMonth(subMonths(now, i));

    // Ingresos fijos
    push(
      dateInMonth(monthStart, 1),
      'income',
      450,
      'USD',
      'acc-usd',
      'cat-salary',
      'Sueldo mensual',
    );
    if (i === 2) {
      push(
        dateInMonth(monthStart, 14),
        'income',
        100,
        'USD',
        'acc-usd',
        'cat-bonus',
        'Bono de productividad',
      );
    }
    const remesaDay = 11 + Math.floor(rng() * 8);
    push(
      dateInMonth(monthStart, remesaDay),
      'income',
      roundTo(90 + rng() * 40, 2),
      'USD',
      'acc-zinli',
      'cat-remittances',
      'Remesa de mamá',
    );

    // Gastos fijos en USD
    push(dateInMonth(monthStart, 3), 'expense', 180, 'USD', 'acc-usd', 'cat-housing', 'Alquiler');
    push(
      dateInMonth(monthStart, 5),
      'expense',
      30,
      'USD',
      'acc-usd',
      'cat-services',
      'Internet fibra',
    );
    push(
      dateInMonth(monthStart, 7),
      'expense',
      5.99,
      'USD',
      'acc-zinli',
      'cat-leisure',
      'Streaming',
    );
    push(
      dateInMonth(monthStart, 8),
      'expense',
      8,
      'USD',
      'acc-zinli',
      'cat-services',
      'Plan de teléfono',
    );
    push(dateInMonth(monthStart, 10), 'expense', 25, 'USD', 'acc-usd', 'cat-health', 'Gimnasio');

    // Transferencia mensual USD → VES
    const transferAmount = 180;
    const transferDate = dateInMonth(monthStart, 4);
    if (transferDate) {
      push(
        transferDate,
        'transfer',
        transferAmount,
        'USD',
        'acc-usd',
        undefined,
        'Cambio a bolívares',
        {
          toAccountId: 'acc-banesco',
          toAmount: roundTo(convert(transferAmount, 'USD', 'VES', currencies), 2),
          toCurrency: 'VES',
        },
      );
    }

    // Retiro mensual de efectivo desde Banesco
    push(
      dateInMonth(monthStart, 5),
      'transfer',
      30000,
      'VES',
      'acc-banesco',
      undefined,
      'Retiro para efectivo',
      {
        toAccountId: 'acc-cash',
        toAmount: 30000,
        toCurrency: 'VES',
      },
    );

    // Gastos en bolívares
    push(
      dateInMonth(monthStart, 2),
      'expense',
      roundVes(vary(23000)),
      'VES',
      'acc-banesco',
      'cat-food',
      'Mercado semanal',
    );
    push(
      dateInMonth(monthStart, 9),
      'expense',
      roundVes(vary(19000)),
      'VES',
      'acc-banesco',
      'cat-food',
      'Mercado semanal',
    );
    push(
      dateInMonth(monthStart, 16),
      'expense',
      roundVes(vary(25000)),
      'VES',
      'acc-banesco',
      'cat-food',
      'Mercado y bodega',
    );
    push(
      dateInMonth(monthStart, 23),
      'expense',
      roundVes(vary(21000)),
      'VES',
      'acc-banesco',
      'cat-food',
      'Mercado semanal',
    );
    push(
      dateInMonth(monthStart, 6),
      'expense',
      roundVes(vary(4200)),
      'VES',
      'acc-cash',
      'cat-food',
      'Almuerzo',
    );
    push(
      dateInMonth(monthStart, 18),
      'expense',
      roundVes(vary(4800)),
      'VES',
      'acc-cash',
      'cat-food',
      'Almuerzo',
    );

    push(
      dateInMonth(monthStart, 4),
      'expense',
      roundVes(vary(3200)),
      'VES',
      'acc-cash',
      'cat-transport',
      'Taxi',
    );
    push(
      dateInMonth(monthStart, 12),
      'expense',
      roundVes(vary(2800)),
      'VES',
      'acc-cash',
      'cat-transport',
      'Transporte',
    );
    push(
      dateInMonth(monthStart, 20),
      'expense',
      roundVes(vary(3600)),
      'VES',
      'acc-cash',
      'cat-transport',
      'Taxi',
    );

    push(
      dateInMonth(monthStart, 11),
      'expense',
      roundVes(vary(13500)),
      'VES',
      'acc-banesco',
      'cat-services',
      'Electricidad',
    );
    push(
      dateInMonth(monthStart, 14),
      'expense',
      roundVes(vary(7500)),
      'VES',
      'acc-cash',
      'cat-health',
      'Farmacia',
    );
    push(
      dateInMonth(monthStart, 21),
      'expense',
      roundVes(vary(11000)),
      'VES',
      'acc-banesco',
      'cat-leisure',
      'Cine y salida',
    );
    if (i % 2 === 0) {
      push(
        dateInMonth(monthStart, 17),
        'expense',
        roundVes(vary(19000)),
        'VES',
        'acc-banesco',
        'cat-shopping',
        'Ropa',
      );
    }
    if (i % 3 === 0) {
      push(
        dateInMonth(monthStart, 25),
        'expense',
        roundVes(vary(12000)),
        'VES',
        'acc-banesco',
        'cat-family',
        'Ayuda a la familia',
      );
    }
    push(
      dateInMonth(monthStart, 22),
      'expense',
      roundTo(vary(19, 0.25), 2),
      'USD',
      'acc-zinli',
      'cat-leisure',
      'Cena con amigos',
    );
    if (i === 3 || i === 1) {
      push(
        dateInMonth(monthStart, 12),
        'expense',
        15,
        'USD',
        'acc-usd',
        'cat-education',
        'Curso en línea',
      );
    }
  }

  // Movimientos extra del mes actual para que el dashboard tenga vida
  const currentStart = startOfMonth(now);
  push(
    dateInMonth(currentStart, 13),
    'expense',
    25,
    'USD',
    'acc-zinli',
    'cat-leisure',
    'Entradas concierto',
  );
  push(dateInMonth(currentStart, 13), 'expense', 8, 'USD', 'acc-zinli', 'cat-leisure', 'Cine');

  data.transactions = transactions;

  const upcoming = (day: number): string => {
    const todayDay = now.getDate();
    const base = day > todayDay ? now : addMonths(now, 1);
    return toISO(setDate(startOfMonth(base), Math.min(day, getDaysInMonth(base))));
  };

  const recurring: Recurring[] = [
    {
      id: 'rec-salary',
      name: 'Sueldo',
      type: 'income',
      accountId: 'acc-usd',
      categoryId: 'cat-salary',
      amount: 450,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: upcoming(1),
      anchorDay: 1,
      autoPost: true,
      active: true,
      createdAt: createdStamp,
    },
    {
      id: 'rec-rent',
      name: 'Alquiler',
      type: 'expense',
      accountId: 'acc-usd',
      categoryId: 'cat-housing',
      amount: 180,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: upcoming(3),
      anchorDay: 3,
      autoPost: true,
      active: true,
      createdAt: createdStamp,
    },
    {
      id: 'rec-internet',
      name: 'Internet fibra',
      type: 'expense',
      accountId: 'acc-usd',
      categoryId: 'cat-services',
      amount: 30,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: upcoming(5),
      anchorDay: 5,
      autoPost: true,
      active: true,
      createdAt: createdStamp,
    },
    {
      id: 'rec-streaming',
      name: 'Streaming',
      type: 'expense',
      accountId: 'acc-zinli',
      categoryId: 'cat-leisure',
      amount: 5.99,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: upcoming(7),
      anchorDay: 7,
      autoPost: true,
      active: true,
      createdAt: createdStamp,
    },
    {
      id: 'rec-phone',
      name: 'Plan de teléfono',
      type: 'expense',
      accountId: 'acc-zinli',
      categoryId: 'cat-services',
      amount: 8,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: upcoming(8),
      anchorDay: 8,
      autoPost: true,
      active: true,
      createdAt: createdStamp,
    },
    {
      id: 'rec-gym',
      name: 'Gimnasio',
      type: 'expense',
      accountId: 'acc-usd',
      categoryId: 'cat-health',
      amount: 25,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: upcoming(10),
      anchorDay: 10,
      autoPost: true,
      active: true,
      createdAt: createdStamp,
    },
    {
      id: 'rec-power',
      name: 'Electricidad',
      type: 'expense',
      accountId: 'acc-banesco',
      categoryId: 'cat-services',
      amount: 13500,
      currency: 'VES',
      frequency: 'monthly',
      nextDate: upcoming(11),
      anchorDay: 11,
      autoPost: true,
      active: true,
      createdAt: createdStamp,
    },
    {
      id: 'rec-freelance',
      name: 'Proyecto freelance',
      type: 'income',
      accountId: 'acc-zinli',
      categoryId: 'cat-freelance',
      amount: 150,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: todayStr,
      anchorDay: now.getDate(),
      autoPost: false,
      active: true,
      note: 'Cobro mensual a cliente',
      createdAt: createdStamp,
    },
  ];
  data.recurring = recurring;

  const budgets: Budget[] = [
    {
      id: 'bud-food',
      categoryId: 'cat-food',
      limit: 170,
      currency: 'USD',
      createdAt: createdStamp,
    },
    {
      id: 'bud-transport',
      categoryId: 'cat-transport',
      limit: 25,
      currency: 'USD',
      createdAt: createdStamp,
    },
    {
      id: 'bud-housing',
      categoryId: 'cat-housing',
      limit: 200,
      currency: 'USD',
      createdAt: createdStamp,
    },
    {
      id: 'bud-services',
      categoryId: 'cat-services',
      limit: 60,
      currency: 'USD',
      createdAt: createdStamp,
    },
    {
      id: 'bud-leisure',
      categoryId: 'cat-leisure',
      limit: 35,
      currency: 'USD',
      createdAt: createdStamp,
    },
    {
      id: 'bud-health',
      categoryId: 'cat-health',
      limit: 45,
      currency: 'USD',
      createdAt: createdStamp,
    },
  ];
  data.budgets = budgets;

  const goals: Goal[] = [
    {
      id: 'goal-emergency',
      name: 'Fondo de emergencia',
      target: 1500,
      currency: 'USD',
      emoji: 'shield',
      color: '#14B8A6',
      contributions: [
        { id: uid(), amount: 300, date: toISO(subDays(now, 120)), note: 'Ahorro inicial' },
        { id: uid(), amount: 200, date: toISO(subDays(now, 60)), note: 'Quincena' },
        { id: uid(), amount: 120, date: toISO(subDays(now, 10)), note: 'Bono' },
      ],
      createdAt: createdStamp,
    },
    {
      id: 'goal-trip',
      name: 'Viaje a Margarita',
      target: 400,
      currency: 'USD',
      deadline: toISO(addDays(now, 120)),
      emoji: 'umbrella',
      color: '#3B82F6',
      contributions: [
        { id: uid(), amount: 60, date: toISO(subDays(now, 45)), note: 'Primer abono' },
        { id: uid(), amount: 80, date: toISO(subDays(now, 15)), note: 'Ahorro de la quincena' },
      ],
      createdAt: createdStamp,
    },
    {
      id: 'goal-laptop',
      name: 'Laptop nueva',
      target: 900,
      currency: 'USD',
      deadline: toISO(addDays(now, 200)),
      emoji: 'laptop',
      color: '#8B5CF6',
      contributions: [
        { id: uid(), amount: 150, date: toISO(subDays(now, 90)), note: 'Venta de equipo viejo' },
        { id: uid(), amount: 160, date: toISO(subDays(now, 30)), note: 'Ahorro' },
      ],
      createdAt: createdStamp,
    },
  ];
  data.goals = goals;

  const debts: Debt[] = [
    {
      id: 'debt-andres',
      type: 'receivable',
      person: 'Andrés',
      description: 'Préstamo para la reparación del carro',
      amount: 200,
      currency: 'USD',
      date: toISO(subDays(now, 45)),
      dueDate: toISO(addDays(now, 10)),
      payments: [{ id: uid(), amount: 50, date: toISO(subDays(now, 20)), note: 'Primer abono' }],
      createdAt: createdStamp,
    },
    {
      id: 'debt-maria',
      type: 'receivable',
      person: 'María',
      description: 'Cuota del regalo de mamá',
      amount: 40,
      currency: 'USD',
      date: toISO(subDays(now, 60)),
      dueDate: toISO(subDays(now, 30)),
      payments: [{ id: uid(), amount: 40, date: toISO(subDays(now, 35)), note: 'Pagado completo' }],
      createdAt: createdStamp,
    },
    {
      id: 'debt-carlos',
      type: 'payable',
      person: 'Carlos',
      description: 'Préstamo para la renta',
      amount: 150,
      currency: 'USD',
      date: toISO(subDays(now, 30)),
      dueDate: toISO(subDays(now, 5)),
      payments: [{ id: uid(), amount: 50, date: toISO(subDays(now, 12)), note: 'Abono' }],
      createdAt: createdStamp,
    },
    {
      id: 'debt-store',
      type: 'payable',
      person: 'Tienda Tech',
      description: 'Celular a crédito',
      amount: 300,
      currency: 'USD',
      date: toISO(subDays(now, 50)),
      dueDate: toISO(addDays(now, 20)),
      payments: [{ id: uid(), amount: 100, date: toISO(subDays(now, 10)), note: 'Cuota 1' }],
      createdAt: createdStamp,
    },
  ];
  data.debts = debts;

  const shoppingLists: ShoppingList[] = [
    {
      id: 'shop-weekly',
      name: 'Mercado de la semana',
      currency: 'USD',
      budget: 60,
      items: [
        { id: uid(), name: 'Harina PAN', qty: 3, unit: 'kg', price: 1.4, checked: true },
        { id: uid(), name: 'Queso blanco', qty: 1, unit: 'kg', price: 6.5, checked: true },
        { id: uid(), name: 'Pollo entero', qty: 2, unit: 'kg', price: 4.2, checked: false },
        { id: uid(), name: 'Café molido', qty: 1, unit: '500 g', price: 5.5, checked: false },
        { id: uid(), name: 'Cartón de huevos', qty: 1, unit: '30 u', price: 5.2, checked: false },
      ],
      createdAt: createdStamp,
      updatedAt: createdStamp,
    },
  ];
  data.shoppingLists = shoppingLists;

  const casheaFarmatodoDate = toISO(subDays(now, 12));
  const casheaMultimaxDate = toISO(subDays(now, 26));
  const casheaPurchases: CasheaPurchase[] = [
    {
      id: 'cashea-farmatodo',
      store: 'Farmatodo',
      description: 'Cuidado personal y vitaminas',
      currency: 'USD',
      totalAmount: 90,
      initialAmount: 36,
      initialPaid: true,
      purchaseDate: casheaFarmatodoDate,
      installmentCount: 3,
      installments: buildCasheaSchedule(90, 36, 3, casheaFarmatodoDate),
      categoryId: 'cat-health',
      createdAt: createdStamp,
    },
    {
      id: 'cashea-multimax',
      store: 'Multimax',
      description: 'Cafetera eléctrica',
      currency: 'USD',
      totalAmount: 150,
      initialAmount: 60,
      initialPaid: true,
      purchaseDate: casheaMultimaxDate,
      installmentCount: 3,
      installments: buildCasheaSchedule(150, 60, 3, casheaMultimaxDate, { paidCount: 1 }),
      categoryId: 'cat-shopping',
      createdAt: createdStamp,
    },
  ];
  data.cashea = {
    creditLimit: 400,
    level: 'Nivel 3',
    purchases: casheaPurchases,
  };

  data.warranties = [
    {
      id: 'war-cafetera',
      product: 'Cafetera eléctrica',
      store: 'Multimax',
      purchaseDate: casheaMultimaxDate,
      months: 12,
      expiresAt: toISO(addMonths(subDays(now, 26), 12)),
      serialOrInvoice: 'FAC-40821',
      amount: 150,
      currency: 'USD',
      notes: 'Garantía directa en tienda con caja y factura.',
      createdAt: createdStamp,
    },
    {
      id: 'war-audifonos',
      product: 'Audífonos Bluetooth',
      store: 'Tienda Tech',
      purchaseDate: toISO(subDays(now, 75)),
      months: 3,
      expiresAt: toISO(addDays(now, 12)),
      amount: 45,
      currency: 'USD',
      createdAt: createdStamp,
    },
  ];

  data.settings.paymentProfiles = [
    {
      id: 'pay-banesco',
      label: 'Pago Móvil Banesco',
      bank: 'Banesco',
      documentId: 'V-12345678',
      phone: '0414-0000000',
    },
  ];

  // Historial diario de tasas para la gráfica comparativa de bolívares en Analíticas
  const currentVes = currencies.find((c) => c.code === 'VES')?.usdRate ?? 939.5581;
  const currentEur = currencies.find((c) => c.code === 'EUR')?.usdRate ?? 0.927;
  const currentUsdtVes = currencies.find((c) => c.code === 'USDT')?.vesRate ?? 1061.3053;
  const rateHistory: RateSnapshot[] = [];
  for (let d = 30; d >= 0; d--) {
    const factor = 1 - d * 0.0022;
    rateHistory.push({
      date: toISO(subDays(now, d)),
      rates: {
        USD: 1,
        VES: roundTo(currentVes * factor, 4),
        EUR: roundTo(currentEur, 4),
        USDT: 1,
        USDT_VES: roundTo(currentUsdtVes * factor, 4),
      },
    });
  }
  data.rateHistory = rateHistory;

  data.updatedAt = new Date().toISOString();
  return data;
}

/* ------------------------------- Normalización / importación ------------------------------- */

export function isValidStateShape(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (!v.profile || typeof v.profile !== 'object') return false;
  if (!v.settings || typeof v.settings !== 'object') return false;
  for (const key of [
    'accounts',
    'transactions',
    'categories',
    'budgets',
    'recurring',
    'goals',
    'debts',
  ]) {
    if (!Array.isArray(v[key])) return false;
  }
  return true;
}

/**
 * Completa campos faltantes para datos importados o guardados con versiones anteriores.
 * Devuelve null si el objeto no tiene la forma mínima de un respaldo de Marea.
 */
export function normalizeAppData(input: unknown): AppData | null {
  if (!isValidStateShape(input)) return null;
  const raw = input as AppData;
  const base = createEmptyState(raw.profile?.name ?? '', raw.settings?.baseCurrency ?? 'USD');

  const normalizedCurrenciesRaw = Array.isArray(raw.settings.currencies)
    ? raw.settings.currencies
    : [];
  const currencies: Currency[] = normalizedCurrenciesRaw
    .filter((c) => c && typeof c.code === 'string' && c.code.trim())
    .map((c) => ({
      code: c.code.toUpperCase(),
      name: c.name ?? c.code,
      symbol: c.symbol ?? c.code,
      usdRate: Number(c.usdRate) > 0 ? Number(c.usdRate) : 1,
      vesRate: Number(c.vesRate) > 0 ? Number(c.vesRate) : undefined,
      enabled: c.enabled !== false,
      suffix: !!c.suffix,
      decimals: typeof c.decimals === 'number' ? c.decimals : 2,
    }));

  const mergedCurrencies = currencies.length > 0 ? currencies : cloneDefaultCurrencies();
  // Migra USDT heredado: en cuentas internacionales 1 USDT = $1 USD y su tasa paralelo vive en vesRate.
  const vesInMerged = mergedCurrencies.find((c) => c.code === 'VES');
  const usdtInMerged = mergedCurrencies.find((c) => c.code === 'USDT');
  if (usdtInMerged) {
    if (usdtInMerged.usdRate > 0 && usdtInMerged.usdRate < 0.99 && !usdtInMerged.vesRate) {
      const vesRef = vesInMerged && vesInMerged.usdRate > 0 ? vesInMerged.usdRate : 939.5581;
      usdtInMerged.vesRate = roundTo(vesRef / usdtInMerged.usdRate, 4);
      usdtInMerged.usdRate = 1;
    } else if (!usdtInMerged.vesRate && usdtInMerged.usdRate === 1) {
      usdtInMerged.usdRate = 1;
    }
  }
  // Asegura que la moneda base exista y esté habilitada
  const baseCode = raw.settings.baseCurrency || 'USD';
  if (!mergedCurrencies.some((c) => c.code === baseCode)) {
    const known = [...DEFAULT_CURRENCIES, ...EXTRA_CURRENCIES].find((c) => c.code === baseCode);
    mergedCurrencies.push(
      known
        ? { ...known, enabled: true }
        : {
            code: baseCode,
            name: baseCode,
            symbol: baseCode,
            usdRate: 1,
            enabled: true,
            decimals: 2,
          },
    );
  }
  for (const c of mergedCurrencies) {
    if (c.code === baseCode) c.enabled = true;
  }

  const categories = (raw.categories.length > 0 ? raw.categories : base.categories).map((c) => ({
    id: c.id ?? uid(),
    name: c.name ?? 'Categoría',
    type: c.type === 'income' ? ('income' as const) : ('expense' as const),
    emoji: resolveIconName(c.emoji, 'package'),
    color: c.color ?? '#94A3B8',
    isDefault: c.isDefault,
  }));

  const accounts = raw.accounts.map((a) => ({
    id: a.id ?? uid(),
    name: a.name ?? 'Cuenta',
    type: a.type ?? 'bank',
    scope: a.scope,
    bankId: a.bankId,
    currency: a.currency ?? baseCode,
    initialBalance: Number(a.initialBalance) || 0,
    color: a.color ?? '#3B82F6',
    icon: a.icon ?? 'wallet',
    includeInNetWorth: a.includeInNetWorth !== false,
    archived: !!a.archived,
    createdAt: a.createdAt ?? new Date().toISOString(),
  }));

  const transactions = raw.transactions.map((t) => ({
    ...t,
    id: t.id ?? uid(),
    amount: Number(t.amount) || 0,
    fee:
      typeof t.fee === 'number' && Number.isFinite(t.fee) && t.fee > 0
        ? roundTo(t.fee, 2)
        : undefined,
    feeMethod: t.feeMethod,
    createdAt: t.createdAt ?? new Date().toISOString(),
  }));

  const budgets = raw.budgets.map((b) => ({
    id: b.id ?? uid(),
    categoryId: b.categoryId,
    limit: Number(b.limit) || 0,
    currency: b.currency ?? baseCode,
    createdAt: b.createdAt ?? new Date().toISOString(),
  }));

  const recurring = (raw.recurring ?? []).map((r) => ({
    ...r,
    id: r.id ?? uid(),
    amount: Number(r.amount) || 0,
    currency: r.currency ?? baseCode,
    active: r.active !== false,
    autoPost: r.autoPost !== false,
    domain: typeof r.domain === 'string' && r.domain.trim() ? r.domain.trim() : undefined,
    createdAt: r.createdAt ?? new Date().toISOString(),
  }));

  const goals = (raw.goals ?? []).map((g) => ({
    ...g,
    id: g.id ?? uid(),
    emoji: resolveIconName(g.emoji, 'target'),
    target: Number(g.target) || 0,
    contributions: Array.isArray(g.contributions) ? g.contributions : [],
    createdAt: g.createdAt ?? new Date().toISOString(),
  }));

  const debts = (raw.debts ?? []).map((d) => ({
    ...d,
    id: d.id ?? uid(),
    amount: Number(d.amount) || 0,
    payments: Array.isArray(d.payments) ? d.payments : [],
    createdAt: d.createdAt ?? new Date().toISOString(),
  }));

  const shoppingLists: ShoppingList[] = Array.isArray(raw.shoppingLists)
    ? raw.shoppingLists.map((list) => ({
        id: list.id ?? uid(),
        name: list.name ?? 'Lista de compras',
        currency: list.currency ?? baseCode,
        budget: typeof list.budget === 'number' && list.budget > 0 ? list.budget : undefined,
        items: Array.isArray(list.items)
          ? list.items.map((item) => ({
              id: item.id ?? uid(),
              name: item.name ?? 'Producto',
              qty: Number(item.qty) > 0 ? Number(item.qty) : 1,
              unit: item.unit?.trim() || undefined,
              price: Number(item.price) >= 0 ? Number(item.price) : 0,
              checked: !!item.checked,
            }))
          : [],
        createdAt: list.createdAt ?? new Date().toISOString(),
        updatedAt: list.updatedAt ?? new Date().toISOString(),
      }))
    : [];

  const cashea: CasheaData = {
    creditLimit:
      Number(raw.cashea?.creditLimit) > 0 ? roundTo(Number(raw.cashea?.creditLimit), 2) : 0,
    level:
      typeof raw.cashea?.level === 'string' && raw.cashea.level.trim()
        ? raw.cashea.level.trim()
        : undefined,
    purchases: Array.isArray(raw.cashea?.purchases)
      ? raw.cashea.purchases.map((p) => ({
          id: p.id ?? uid(),
          store: p.store?.trim() || 'Cashea',
          description: p.description?.trim() || undefined,
          currency: p.currency ?? 'USD',
          totalAmount: Number(p.totalAmount) || 0,
          initialAmount: Number(p.initialAmount) || 0,
          initialPaid: p.initialPaid !== false,
          initialAccountId: p.initialAccountId || undefined,
          initialTransactionId: p.initialTransactionId || undefined,
          purchaseDate: p.purchaseDate ?? todayISO(),
          installmentCount: Math.max(1, Number(p.installmentCount) || 3),
          installments: Array.isArray(p.installments)
            ? p.installments.map((inst, idx) => ({
                id: inst.id ?? uid(),
                number: Number(inst.number) || idx + 1,
                dueDate: inst.dueDate ?? todayISO(),
                amount: Number(inst.amount) || 0,
                paid: !!inst.paid,
                paidDate: inst.paidDate || undefined,
                accountId: inst.accountId || undefined,
                accountAmount:
                  typeof inst.accountAmount === 'number' ? Number(inst.accountAmount) : undefined,
                accountCurrency: inst.accountCurrency || undefined,
                transactionId: inst.transactionId || undefined,
                note: inst.note?.trim() || undefined,
              }))
            : [],
          categoryId: p.categoryId || undefined,
          createdAt: p.createdAt ?? new Date().toISOString(),
        }))
      : [],
  };

  const warranties: Warranty[] = Array.isArray(raw.warranties)
    ? raw.warranties.map((w) => ({
        id: w.id ?? uid(),
        product: w.product?.trim() || 'Producto',
        store: w.store?.trim() || undefined,
        purchaseDate: w.purchaseDate ?? todayISO(),
        months: Number(w.months) >= 0 ? Number(w.months) : 0,
        expiresAt: w.expiresAt ?? todayISO(),
        serialOrInvoice: w.serialOrInvoice?.trim() || undefined,
        amount: typeof w.amount === 'number' && w.amount > 0 ? Number(w.amount) : undefined,
        currency: w.currency || undefined,
        notes: w.notes?.trim() || undefined,
        transactionId: w.transactionId || undefined,
        createdAt: w.createdAt ?? new Date().toISOString(),
      }))
    : [];

  const rateHistory: RateSnapshot[] = Array.isArray(raw.rateHistory)
    ? raw.rateHistory
        .filter((r) => r && typeof r.date === 'string' && r.rates && typeof r.rates === 'object')
        .map((r) => ({
          date: r.date,
          rates: { ...r.rates },
        }))
        .slice(-365)
    : recordRateSnapshot([], mergedCurrencies, todayISO());

  const paymentProfiles: PaymentProfile[] = Array.isArray(raw.settings.paymentProfiles)
    ? raw.settings.paymentProfiles
        .filter((p) => p && typeof p.label === 'string' && p.label.trim())
        .map((p) => ({
          id: p.id ?? uid(),
          label: p.label.trim(),
          bank: p.bank?.trim() || undefined,
          documentId: p.documentId?.trim() || undefined,
          phone: p.phone?.trim() || undefined,
          accountNumber: p.accountNumber?.trim() || undefined,
          extraNote: p.extraNote?.trim() || undefined,
        }))
    : [];

  const validHomeCardSet = new Set<HomeCardId>(HOME_CARD_OPTIONS.map((o) => o.id));
  const homeCards: HomeCardId[] = Array.isArray(raw.settings.homeCards)
    ? raw.settings.homeCards.filter((id): id is HomeCardId => validHomeCardSet.has(id))
    : [...HOME_CARD_DEFAULT];

  return {
    schemaVersion: DATA_SCHEMA_VERSION,
    profile: {
      name: raw.profile?.name ?? '',
      email: raw.profile?.email || undefined,
      phone: raw.profile?.phone || undefined,
      birthDate: raw.profile?.birthDate || undefined,
    },
    settings: {
      baseCurrency: baseCode,
      hideBalances: !!raw.settings.hideBalances,
      autoUpdateRates: raw.settings.autoUpdateRates !== false,
      lastRatesUpdate: raw.settings.lastRatesUpdate ?? null,
      currencies: mergedCurrencies,
      showCasheaInSidebar: raw.settings.showCasheaInSidebar !== false,
      showCalculatorOnHome: raw.settings.showCalculatorOnHome !== false,
      topbarRateFrom: raw.settings.topbarRateFrom || 'USD',
      topbarRateTo: raw.settings.topbarRateTo || 'VES',
      paymentProfiles,
      homeCards,
    },
    accounts,
    categories,
    transactions,
    budgets,
    recurring,
    goals,
    debts,
    shoppingLists,
    cashea,
    warranties,
    rateHistory,
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

/** Próxima fecha de un recurrente anclado a un día (para formularios) */
export function initialNextDate(): string {
  return todayISO();
}

export function anchorFromDate(iso: string): number {
  const d = parseISO(iso);
  return Number.isNaN(d.getTime()) ? new Date().getDate() : d.getDate();
}

export { advanceRecurringDate };

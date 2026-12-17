export type ThemeMode = 'light' | 'dark' | 'system';

export type AccountType =
  'bank' | 'cash' | 'wallet' | 'savings' | 'credit' | 'investment' | 'crypto';

export type TxType = 'income' | 'expense' | 'transfer';
export type CommissionMethod =
  'pago_movil_p2p' | 'pago_movil_p2c' | 'c2p' | 'transfer_other' | 'transfer_same' | 'custom';
export type CategoryType = 'income' | 'expense';
export type Frequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';
export type DebtType = 'receivable' | 'payable';

export type HomeCardId =
  'accounts' | 'recent' | 'categories' | 'cashflow' | 'budgets' | 'upcoming' | 'alerts';

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  /** Unidades de esta moneda por 1 USD entre monedas internacionales. USD/USDT = 1. */
  usdRate: number;
  /** Tasa directa en bolívares por 1 unidad de esta moneda (por ejemplo, paralelo en USDT). */
  vesRate?: number;
  enabled: boolean;
  /** Si es true, el símbolo va después del número (ej. 12,50 USDT). */
  suffix?: boolean;
  decimals?: number;
}

export interface PaymentProfile {
  id: string;
  label: string;
  bank?: string;
  documentId?: string;
  phone?: string;
  accountNumber?: string;
  extraNote?: string;
}

export interface Settings {
  baseCurrency: string;
  hideBalances: boolean;
  autoUpdateRates: boolean;
  lastRatesUpdate: string | null;
  currencies: Currency[];
  /** Día del mes en que se muestran los presupuestos (1-28). Reservado. */
  showCasheaInSidebar?: boolean;
  showCalculatorOnHome?: boolean;
  topbarRateFrom?: string;
  topbarRateTo?: string;
  paymentProfiles?: PaymentProfile[];
  homeCards?: HomeCardId[];
}

export type AccountScope = 'national' | 'international';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  scope?: AccountScope;
  bankId?: string;
  currency: string;
  initialBalance: number;
  color: string;
  icon: string;
  includeInNetWorth: boolean;
  archived: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  emoji: string;
  color: string;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  type: TxType;
  /** Monto en la moneda de la cuenta origen (o monto base del egreso/ingreso). */
  amount: number;
  currency: string;
  /** Comisión bancaria adicional (en la moneda de la cuenta origen) para egresos o transferencias. */
  fee?: number;
  /** Método o tarifa usada para calcular/etiquetar la comisión. */
  feeMethod?: CommissionMethod;
  accountId: string;
  /** Solo transferencias */
  toAccountId?: string;
  /** Monto acreditado en la cuenta destino (puede diferir por tasa de cambio) */
  toAmount?: number;
  toCurrency?: string;
  categoryId?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
  recurringId?: string;
  debtId?: string;
  goalId?: string;
  casheaPurchaseId?: string;
  warrantyId?: string;
  /** Indica si existe un comprobante local guardado en IndexedDB */
  hasReceipt?: boolean;
}

export interface Budget {
  id: string;
  categoryId: string;
  limit: number;
  currency: string;
  createdAt: string;
}

export interface Recurring {
  id: string;
  name: string;
  type: 'income' | 'expense';
  accountId: string;
  categoryId?: string;
  amount: number;
  currency: string;
  frequency: Frequency;
  nextDate: string; // YYYY-MM-DD
  /** Día de anclaje para frecuencias mensuales/anuales */
  anchorDay?: number;
  autoPost: boolean;
  active: boolean;
  domain?: string;
  note?: string;
  createdAt: string;
}

export interface GoalContribution {
  id: string;
  amount: number; // negativo = retiro
  date: string;
  note?: string;
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  currency: string;
  deadline?: string;
  emoji: string;
  color: string;
  contributions: GoalContribution[];
  createdAt: string;
}

export interface DebtPayment {
  id: string;
  amount: number;
  date: string;
  note?: string;
  accountId?: string;
  transactionId?: string;
}

export interface Debt {
  id: string;
  type: DebtType;
  person: string;
  description?: string;
  amount: number;
  currency: string;
  date: string;
  dueDate?: string;
  payments: DebtPayment[];
  createdAt: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  qty: number;
  unit?: string;
  price: number;
  checked: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  currency: string;
  budget?: number;
  items: ShoppingItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CasheaInstallment {
  id: string;
  number: number;
  dueDate: string; // YYYY-MM-DD
  amount: number;
  paid: boolean;
  paidDate?: string;
  accountId?: string;
  accountAmount?: number;
  accountCurrency?: string;
  transactionId?: string;
  note?: string;
}

export interface CasheaPurchase {
  id: string;
  store: string;
  description?: string;
  currency: string;
  totalAmount: number;
  initialAmount: number;
  initialPaid: boolean;
  initialAccountId?: string;
  initialTransactionId?: string;
  purchaseDate: string; // YYYY-MM-DD
  installmentCount: number;
  installments: CasheaInstallment[];
  categoryId?: string;
  createdAt: string;
}

export interface CasheaData {
  creditLimit: number;
  level?: string;
  purchases: CasheaPurchase[];
}

export interface Warranty {
  id: string;
  product: string;
  store?: string;
  purchaseDate: string; // YYYY-MM-DD
  months: number;
  expiresAt: string; // YYYY-MM-DD
  serialOrInvoice?: string;
  amount?: number;
  currency?: string;
  notes?: string;
  transactionId?: string;
  createdAt: string;
}

export interface RateSnapshot {
  date: string; // YYYY-MM-DD
  rates: Record<string, number>;
}

export interface AppData {
  schemaVersion: number;
  profile: {
    name: string;
    email?: string;
    phone?: string;
    birthDate?: string; // YYYY-MM-DD
  };
  settings: Settings;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurring: Recurring[];
  goals: Goal[];
  debts: Debt[];
  shoppingLists: ShoppingList[];
  cashea?: CasheaData;
  warranties?: Warranty[];
  rateHistory?: RateSnapshot[];
  updatedAt: string;
}

export type SyncStatus = 'disabled' | 'idle' | 'syncing' | 'synced' | 'error';

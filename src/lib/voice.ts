import { subDays } from 'date-fns';
import type { Account, Category, Currency, TxType } from '../types';
import { getBankPreset } from './banks';
import { todayISO, toISO } from './finance';
import { convert, parseAmount, roundTo } from './utils';

export interface VoiceParseContext {
  accounts: Account[];
  categories: Category[];
  currencies: Currency[];
  today?: Date;
}

export interface ParsedVoiceTransaction {
  transcript: string;
  type: TxType;
  /** Monto detectado en la frase antes de convertir a la moneda de la cuenta */
  rawAmount: number;
  /** Moneda mencionada explícitamente (si hubo) */
  spokenCurrency?: string;
  /** Monto final en la moneda de la cuenta origen */
  amount: number;
  accountId?: string;
  toAccountId?: string;
  toAmount?: number;
  categoryId?: string;
  date: string;
  note: string;
  convertedFromSpoken: boolean;
}

export interface ParsedVoiceShoppingItem {
  name: string;
  qty: number;
  unit?: string;
  price: number;
}

export function normalizeSpeechText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¡!¿?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const NUMBER_WORDS: Record<string, number> = {
  cero: 0,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiun: 21,
  veintiuno: 21,
  veintiuna: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  doscientas: 200,
  trescientos: 300,
  trescientas: 300,
  cuatrocientos: 400,
  cuatrocientas: 400,
  quinientos: 500,
  quinientas: 500,
  seiscientos: 600,
  seiscientas: 600,
  setecientos: 700,
  setecientas: 700,
  ochocientos: 800,
  ochocientas: 800,
  novecientos: 900,
  novecientas: 900,
};

function parseSpanishWordSequence(tokens: string[]): number | null {
  if (tokens.length === 0) return null;
  let total = 0;
  let current = 0;
  let used = false;

  for (const raw of tokens) {
    if (raw === 'y') continue;
    if (raw === 'mil') {
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      used = true;
      continue;
    }
    if (raw === 'millon' || raw === 'millones') {
      total += (current === 0 ? 1 : current) * 1000000;
      current = 0;
      used = true;
      continue;
    }
    const val = NUMBER_WORDS[raw];
    if (val !== undefined) {
      current += val;
      used = true;
    } else {
      break;
    }
  }

  return used ? total + current : null;
}

/**
 * Extrae un monto numérico (dígitos o palabras en español, incluyendo "X con Y") y el fragmento coincidente.
 */
export function extractAmountFromSpeech(normalizedText: string): {
  amount: number;
  matchedText: string;
} {
  // 1) Patrón "<entero> con/coma/punto <decimales>" en dígitos
  const decimalWordsMatch = normalizedText.match(
    /(?:[$€]\s*|bs\.?\s*)?(\d[\d.,]*)\s+(?:con|coma|punto)\s+(\d{1,2})\b/i,
  );
  if (decimalWordsMatch) {
    const intPart = parseAmount(decimalWordsMatch[1].replace(/[.,]/g, ''));
    const decRaw = decimalWordsMatch[2];
    const decPart = decRaw.length === 1 ? Number(decRaw) / 10 : Number(decRaw) / 100;
    const value = roundTo(intPart + decPart, 2);
    if (value > 0) return { amount: value, matchedText: decimalWordsMatch[0] };
  }

  // 2) Número estándar en dígitos (prioriza números con símbolo o junto a moneda)
  const currencyDigitMatch = normalizedText.match(
    /(?:[$€]\s*\d[\d.,]*|bs\.?\s*\d[\d.,]*|\d[\d.,]*(?=\s*(?:dolar|dolares|usd|bolivar|bolivares|bs|ves|euro|euros|eur|usdt|usdc|verdes|bolos)))/i,
  );
  if (currencyDigitMatch) {
    const value = parseAmount(currencyDigitMatch[0]);
    if (value > 0) return { amount: roundTo(value, 2), matchedText: currencyDigitMatch[0] };
  }

  const anyDigitMatch = normalizedText.match(/\b\d+(?:[.,]\d+)?(?:\.\d{3})*(?:,\d{1,2})?\b/);
  if (anyDigitMatch) {
    const value = parseAmount(anyDigitMatch[0]);
    if (value > 0) return { amount: roundTo(value, 2), matchedText: anyDigitMatch[0] };
  }

  // 3) Fracción común "medio/media"
  if (/\bmedi[oa]\s+(?:dolar|euro|bolivar|usdt)/.test(normalizedText)) {
    const m = normalizedText.match(/\bmedi[oa]\b/);
    return { amount: 0.5, matchedText: m?.[0] ?? 'medio' };
  }

  // 4) Números escritos en palabras ("veinticinco", "dos mil quinientos", "doce con cincuenta")
  const tokens = normalizedText.split(' ');
  const isNumToken = (t: string) =>
    t === 'y' || t === 'mil' || t === 'millon' || t === 'millones' || NUMBER_WORDS[t] !== undefined;

  for (let i = 0; i < tokens.length; i++) {
    if (!isNumToken(tokens[i]) || tokens[i] === 'y') continue;
    let end = i;
    while (end < tokens.length && isNumToken(tokens[end])) end++;
    const mainTokens = tokens.slice(i, end);
    const intVal = parseSpanishWordSequence(mainTokens);
    if (intVal !== null && intVal > 0) {
      let total = intVal;
      let consumedEnd = end;
      if (
        end + 1 < tokens.length &&
        (tokens[end] === 'con' || tokens[end] === 'coma' || tokens[end] === 'punto')
      ) {
        let decEnd = end + 1;
        while (decEnd < tokens.length && isNumToken(tokens[decEnd])) decEnd++;
        const decTokens = tokens.slice(end + 1, decEnd);
        const decVal = parseSpanishWordSequence(decTokens);
        if (decVal !== null && decVal >= 0 && decVal < 100) {
          total = roundTo(intVal + decVal / 100, 2);
          consumedEnd = decEnd;
        }
      }
      return {
        amount: total,
        matchedText: tokens.slice(i, consumedEnd).join(' '),
      };
    }
  }

  return { amount: 0, matchedText: '' };
}

function detectCurrency(normalized: string, currencies: Currency[]): string | undefined {
  const isEnabled = (code: string) => currencies.some((c) => c.code === code && c.enabled);

  if (/\b(usdt|tether)\b/.test(normalized) && isEnabled('USDT')) return 'USDT';
  if (/\b(usdc)\b/.test(normalized) && isEnabled('USDC')) return 'USDC';
  if (/\b(euro|euros|eur)\b|€/.test(normalized) && isEnabled('EUR')) return 'EUR';
  if (
    /\b(bolivar|bolivares|bs|ves|bolo|bolos|bsf|soberano|soberanos)\b/.test(normalized) &&
    isEnabled('VES')
  ) {
    return 'VES';
  }
  if (
    /\b(dolar|dolares|usd|verde|verdes|dolarito|dolaritos)\b|\$/.test(normalized) &&
    isEnabled('USD')
  ) {
    return 'USD';
  }

  for (const c of currencies) {
    if (!c.enabled) continue;
    const codeNorm = c.code.toLowerCase();
    if (new RegExp(`\\b${codeNorm}\\b`).test(normalized)) return c.code;
  }

  return undefined;
}

function detectTxType(normalized: string): TxType {
  if (
    /\b(transferi|transferir|transferencia|pase|pasar|movi|mover|cambie|cambiar)\b/.test(
      normalized,
    ) ||
    /\bde\s+.+\s+(?:a|hacia|para)\s+.+/.test(normalized)
  ) {
    // Asegura que no sea un falso positivo como "de comida a domicilio" si no hay verbos de movimiento o cuentas
    if (
      /\b(transferi|transferir|transferencia|pase|pasar|movi|mover|cambie|cambiar)\b/.test(
        normalized,
      )
    ) {
      return 'transfer';
    }
  }

  if (
    /\b(ingrese|ingresar|ingreso|recibi|recibir|cobre|cobrar|gane|ganar|depositaron|deposito|me pagaron|me pago|me transfirieron|sueldo|salario|quincena|nomina|remesa|reembolso|vendi|venta)\b/.test(
      normalized,
    )
  ) {
    return 'income';
  }

  return 'expense';
}

const STOP_ACCOUNT_WORDS = new Set([
  'cuenta',
  'banco',
  'banca',
  'tarjeta',
  'billetera',
  'en',
  'de',
  'la',
  'el',
  'los',
  'las',
  'dolares',
  'dolar',
  'bolivares',
  'bolivar',
]);

interface AccountMatch {
  account: Account;
  index: number;
  phrase: string;
}

function accountAliases(account: Account): string[] {
  const aliases = new Set<string>();
  const full = normalizeSpeechText(account.name);
  if (full) aliases.add(full);

  const preset = getBankPreset(account.bankId);
  if (preset) {
    const presetName = normalizeSpeechText(preset.name)
      .replace(/\s*\([^)]*\)/g, '')
      .trim();
    if (presetName.length >= 2) aliases.add(presetName);
    const short = normalizeSpeechText(preset.short);
    if (short.length >= 2) aliases.add(short);
  }

  for (const word of full.split(' ')) {
    if (word.length >= 3 && !STOP_ACCOUNT_WORDS.has(word)) {
      aliases.add(word);
    }
  }

  if (account.type === 'cash') aliases.add('efectivo');

  return Array.from(aliases).sort((a, b) => b.length - a.length);
}

function findAccountMatches(normalized: string, accounts: Account[]): AccountMatch[] {
  const matches: AccountMatch[] = [];
  const usedIds = new Set<string>();

  const candidates: Array<{ account: Account; alias: string; index: number }> = [];
  for (const acc of accounts) {
    for (const alias of accountAliases(acc)) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      const m = regex.exec(normalized);
      if (m) {
        candidates.push({ account: acc, alias, index: m.index });
      }
    }
  }

  // Prioriza alias más largo y luego aparición más temprana
  candidates.sort((a, b) => {
    if (a.index !== b.index) return a.index - b.index;
    return b.alias.length - a.alias.length;
  });

  for (const c of candidates) {
    if (usedIds.has(c.account.id)) continue;
    usedIds.add(c.account.id);
    matches.push({ account: c.account, index: c.index, phrase: c.alias });
  }

  return matches.sort((a, b) => a.index - b.index);
}

const CATEGORY_KEYWORDS: Array<{ id: string; type: 'expense' | 'income'; keywords: string[] }> = [
  {
    id: 'cat-delivery',
    type: 'expense',
    keywords: ['cafe', 'cafecito', 'delivery', 'pedidosya', 'yummy', 'helado', 'merienda'],
  },
  {
    id: 'cat-food',
    type: 'expense',
    keywords: [
      'mercado',
      'supermercado',
      'comida',
      'almuerzo',
      'cena',
      'desayuno',
      'panaderia',
      'arepa',
      'empanada',
      'pollo',
      'carne',
      'harina',
      'viveres',
      'bodega',
      'restaurante',
      'pizza',
      'hamburguesa',
    ],
  },
  {
    id: 'cat-fuel',
    type: 'expense',
    keywords: ['gasolina', 'combustible', 'bomba', 'estacion de servicio'],
  },
  {
    id: 'cat-transport',
    type: 'expense',
    keywords: [
      'taxi',
      'uber',
      'ridery',
      'pasaje',
      'metro',
      'bus',
      'autobus',
      'transporte',
      'peaje',
      'estacionamiento',
    ],
  },
  {
    id: 'cat-health',
    type: 'expense',
    keywords: [
      'farmacia',
      'medicina',
      'pastilla',
      'pastillas',
      'medico',
      'doctor',
      'consulta',
      'odontologo',
      'clinica',
      'salud',
      'gym',
      'gimnasio',
    ],
  },
  {
    id: 'cat-services',
    type: 'expense',
    keywords: [
      'luz',
      'electricidad',
      'corpoelec',
      'agua',
      'internet',
      'fibra',
      'cantv',
      'telefono',
      'recarga',
      'saldo',
      'digitel',
      'movistar',
      'gas',
      'aseo',
      'condominio',
    ],
  },
  {
    id: 'cat-housing',
    type: 'expense',
    keywords: ['alquiler', 'renta', 'casa', 'apartamento', 'reparacion', 'ferreteria'],
  },
  {
    id: 'cat-subscriptions',
    type: 'expense',
    keywords: [
      'netflix',
      'spotify',
      'disney',
      'youtube',
      'streaming',
      'suscripcion',
      'icloud',
      'chatgpt',
    ],
  },
  {
    id: 'cat-tech',
    type: 'expense',
    keywords: ['tecnologia', 'laptop', 'computadora', 'cargador', 'audifonos', 'celular'],
  },
  {
    id: 'cat-shopping',
    type: 'expense',
    keywords: ['ropa', 'zapatos', 'tienda', 'compras', 'camisa', 'pantalon', 'cashea'],
  },
  {
    id: 'cat-pets',
    type: 'expense',
    keywords: ['perro', 'gato', 'mascota', 'mascotas', 'veterinario', 'perrarina', 'gatarina'],
  },
  {
    id: 'cat-education',
    type: 'expense',
    keywords: [
      'curso',
      'universidad',
      'colegio',
      'escuela',
      'libro',
      'libros',
      'educacion',
      'clase',
    ],
  },
  {
    id: 'cat-leisure',
    type: 'expense',
    keywords: ['cine', 'salida', 'fiesta', 'juego', 'bar', 'regalo', 'ocio'],
  },
  {
    id: 'cat-debt',
    type: 'expense',
    keywords: ['deuda', 'cuota', 'prestamo', 'abono'],
  },
  {
    id: 'cat-salary',
    type: 'income',
    keywords: ['sueldo', 'salario', 'quincena', 'nomina', 'pago mensual'],
  },
  {
    id: 'cat-freelance',
    type: 'income',
    keywords: ['freelance', 'proyecto', 'cliente', 'diseno', 'asesoria', 'consultoria'],
  },
  {
    id: 'cat-remittances',
    type: 'income',
    keywords: ['remesa', 'remesas', 'familiar', 'mama', 'papa'],
  },
  {
    id: 'cat-sales',
    type: 'income',
    keywords: ['venta', 'ventas', 'vendi'],
  },
  {
    id: 'cat-collections',
    type: 'income',
    keywords: ['cobro', 'cobre', 'me pago', 'me devolvio'],
  },
  {
    id: 'cat-bonus',
    type: 'income',
    keywords: ['bono', 'bonificacion', 'aguinaldo', 'utilidades', 'propina'],
  },
  {
    id: 'cat-refunds',
    type: 'income',
    keywords: ['reembolso', 'devolucion', 'cashback'],
  },
];

function matchCategory(
  normalized: string,
  type: 'expense' | 'income',
  categories: Category[],
): string | undefined {
  const sameType = categories.filter((c) => c.type === type);
  if (sameType.length === 0) return undefined;

  for (const cat of sameType) {
    const catNorm = normalizeSpeechText(cat.name);
    if (
      catNorm &&
      new RegExp(`\\b${catNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(normalized)
    ) {
      return cat.id;
    }
  }

  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.type !== type) continue;
    if (rule.keywords.some((kw) => new RegExp(`\\b${kw}\\b`).test(normalized))) {
      const found = sameType.find((c) => c.id === rule.id);
      if (found) return found.id;
    }
  }

  return (
    sameType.find((c) => c.id === (type === 'income' ? 'cat-other-income' : 'cat-other'))?.id ??
    sameType[0]?.id
  );
}

function detectDateISO(normalized: string, today: Date): string {
  if (/\b(antier|anteayer)\b/.test(normalized)) return toISO(subDays(today, 2));
  if (/\bayer\b/.test(normalized)) return toISO(subDays(today, 1));
  return toISO(today);
}

const NOTE_ACTION_WORDS = new Set([
  'gaste',
  'gastar',
  'gasto',
  'pague',
  'pagar',
  'compre',
  'comprar',
  'ingrese',
  'ingresar',
  'ingreso',
  'recibi',
  'recibir',
  'cobre',
  'cobrar',
  'gane',
  'ganar',
  'transferi',
  'transferir',
  'transferencia',
  'pase',
  'pasar',
  'movi',
  'mover',
  'cambie',
  'cambiar',
  'depositaron',
  'deposito',
  'me',
  'pagaron',
  'pago',
  'transfirieron',
]);

const NOTE_CURRENCY_DATE_WORDS = new Set([
  'dolares',
  'dolar',
  'usd',
  'bolivares',
  'bolivar',
  'bs',
  'ves',
  'euros',
  'euro',
  'eur',
  'usdt',
  'usdc',
  'tether',
  'verdes',
  'verde',
  'bolos',
  'bolo',
  'soberanos',
  'hoy',
  'ayer',
  'antier',
  'anteayer',
]);

const NOTE_CONNECTOR_WORDS = new Set([
  'en',
  'de',
  'por',
  'para',
  'con',
  'desde',
  'hacia',
  'a',
  'al',
  'el',
  'la',
  'los',
  'las',
  'un',
  'una',
  'unos',
  'unas',
  'mi',
]);

function buildCleanNote(
  transcript: string,
  matchedAmountText: string,
  accountMatches: AccountMatch[],
): string {
  const amountTokens = new Set(normalizeSpeechText(matchedAmountText).split(' ').filter(Boolean));
  const accountTokens = new Set(
    accountMatches.flatMap((m) => normalizeSpeechText(m.phrase).split(' ').filter(Boolean)),
  );
  if (accountTokens.size > 0) accountTokens.add('cuenta');

  const rawWords = transcript
    .replace(/[¡!¿?$€,:;]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const kept: string[] = [];
  for (const raw of rawWords) {
    const norm = normalizeSpeechText(raw);
    if (!norm) continue;
    if (NOTE_ACTION_WORDS.has(norm)) continue;
    if (NOTE_CURRENCY_DATE_WORDS.has(norm)) continue;
    if (NOTE_CONNECTOR_WORDS.has(norm)) continue;
    if (amountTokens.has(norm)) continue;
    if (accountTokens.has(norm)) continue;
    kept.push(raw.replace(/^\.+|\.+$/g, ''));
  }

  const clean = kept.filter(Boolean).join(' ').trim();
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Interpreta una frase dictada en español para prellenar un movimiento en Marea.
 */
export function parseVoiceTransaction(
  transcript: string,
  context: VoiceParseContext,
): ParsedVoiceTransaction {
  const today = context.today ?? new Date();
  const normalized = normalizeSpeechText(transcript);
  const activeAccounts = context.accounts.filter((a) => !a.archived);

  const type = detectTxType(normalized);
  const { amount: rawAmount, matchedText } = extractAmountFromSpeech(normalized);
  const spokenCurrency = detectCurrency(normalized, context.currencies);
  const accountMatches = findAccountMatches(normalized, activeAccounts);
  const date = detectDateISO(normalized, today);

  let accountId: string | undefined;
  let toAccountId: string | undefined;

  if (type === 'transfer') {
    accountId = accountMatches[0]?.account.id ?? activeAccounts[0]?.id;
    toAccountId =
      accountMatches[1]?.account.id ?? activeAccounts.find((a) => a.id !== accountId)?.id;
  } else {
    accountId =
      accountMatches[0]?.account.id ??
      (spokenCurrency
        ? activeAccounts.find((a) => a.currency === spokenCurrency)?.id
        : undefined) ??
      activeAccounts[0]?.id;
  }

  const fromAcc = activeAccounts.find((a) => a.id === accountId);
  const toAcc = activeAccounts.find((a) => a.id === toAccountId);

  let amount = rawAmount;
  let convertedFromSpoken = false;
  let toAmount: number | undefined;

  if (rawAmount > 0 && fromAcc) {
    if (spokenCurrency && spokenCurrency !== fromAcc.currency) {
      if (type === 'transfer' && toAcc && spokenCurrency === toAcc.currency) {
        toAmount = rawAmount;
        amount = roundTo(
          convert(rawAmount, toAcc.currency, fromAcc.currency, context.currencies),
          2,
        );
      } else {
        amount = roundTo(
          convert(rawAmount, spokenCurrency, fromAcc.currency, context.currencies),
          2,
        );
        convertedFromSpoken = true;
      }
    }

    if (type === 'transfer' && toAcc && toAmount === undefined) {
      toAmount =
        fromAcc.currency === toAcc.currency
          ? amount
          : roundTo(convert(amount, fromAcc.currency, toAcc.currency, context.currencies), 2);
    }
  }

  const categoryId =
    type === 'transfer'
      ? undefined
      : matchCategory(normalized, type === 'income' ? 'income' : 'expense', context.categories);

  const note = buildCleanNote(transcript, matchedText, accountMatches);

  return {
    transcript: transcript.trim(),
    type,
    rawAmount,
    spokenCurrency,
    amount,
    accountId,
    toAccountId,
    toAmount,
    categoryId,
    date,
    note: note.slice(0, 120),
    convertedFromSpoken,
  };
}

/**
 * Interpreta una frase dictada para agregar un ítem a la Lista de compras.
 * Ej: "2 kilos de harina pan a 1,50" -> { name: 'Harina pan', qty: 2, unit: 'kg', price: 1.5 }
 */
export function parseVoiceShoppingItem(transcript: string): ParsedVoiceShoppingItem {
  const trimmed = transcript.trim();
  if (!trimmed) return { name: '', qty: 1, price: 0 };

  let text = normalizeSpeechText(trimmed);
  let qty = 1;
  let unit: string | undefined;
  let price = 0;

  // Precio al final: "... a 1,50", "... por 3 dolares", "... 4.50"
  const priceMatch = text.match(
    /(?:\b(?:a|por|en|de)\s+)?[$€]?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:dolares|dolar|usd|bolivares|bolivar|bs|euros|euro|eur)?\s*$/,
  );
  if (priceMatch && priceMatch.index !== undefined && priceMatch.index > 0) {
    const parsed = parseAmount(priceMatch[1]);
    if (parsed >= 0) {
      price = roundTo(parsed, 2);
      text = text.slice(0, priceMatch.index).trim();
    }
  }

  // Cantidad y unidad al inicio: "2 kilos de ...", "3 unid ..."
  const qtyStart = text.match(
    /^(\d+(?:[.,]\d+)?|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+(kilos?|kg|gramos?|g|litros?|l|ml|paquetes?|paq|cajas?|unidades?|unid)?\s*(?:de\s+)?(.+)$/,
  );
  if (qtyStart) {
    const qRaw = qtyStart[1];
    const qNum = NUMBER_WORDS[qRaw] ?? parseAmount(qRaw);
    if (qNum > 0) qty = roundTo(qNum, 3);
    const uRaw = qtyStart[2];
    if (uRaw) {
      if (uRaw.startsWith('kilo') || uRaw === 'kg') unit = 'kg';
      else if (uRaw.startsWith('gramo') || uRaw === 'g') unit = 'g';
      else if (uRaw.startsWith('litro') || uRaw === 'l') unit = 'L';
      else if (uRaw === 'ml') unit = 'ml';
      else if (uRaw.startsWith('paquete') || uRaw === 'paq') unit = 'paq';
      else if (uRaw.startsWith('caja')) unit = 'caja';
      else if (uRaw.startsWith('unidad') || uRaw === 'unid') unit = 'unid';
    }
    text = qtyStart[3].trim();
  }

  text = text.replace(/^(?:de|un|una|el|la)\s+/, '').trim();
  const name = text ? text.charAt(0).toUpperCase() + text.slice(1) : trimmed;

  return { name, qty, unit, price };
}

export const VOICE_EXAMPLE_PHRASES = [
  'Gasté 15 dólares en almuerzo con Banesco',
  'Pagué 450 bolívares de taxi en efectivo ayer',
  'Recibí 200 dólares de sueldo en Zinli',
  'Transferí 50 dólares de Banesco a Efectivo',
];

export { todayISO };

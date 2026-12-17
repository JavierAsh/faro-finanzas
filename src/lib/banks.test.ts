import { describe, expect, it } from 'vitest';
import { normalizeDomain } from '../components/RecurringLogo';
import { ALL_BANKS, getBankPreset, INTERNATIONAL_BANKS, NATIONAL_BANKS } from './banks';
import { createEmptyState, normalizeAppData } from './seed';

describe('catálogo de bancos nacionales e internacionales', () => {
  it('incluye los 30 bancos/entidades nacionales de Venezuela y efectivo en Bs.', () => {
    const expectedNational = [
      'cash-ves',
      '100banco',
      'agricola',
      'bancamiga',
      'bancaribe',
      'activo',
      'bancrecer',
      'banesco',
      'banfanb',
      'banplus',
      'provincial',
      'bdt',
      'bnc',
      'caroni',
      'cestaticket',
      'delsur',
      'tesoro',
      'digitel',
      'exterior',
      'bfc',
      'mercantil',
      'movistar',
      'pagodirecto',
      'plaza',
      'r4',
      'sofitasa',
      'suve',
      'todoticket',
      'ubii',
      'bvc',
      'bdv',
    ];
    for (const id of expectedNational) {
      const preset = getBankPreset(id);
      expect(preset, `Falta banco nacional: ${id}`).toBeDefined();
      expect(preset?.scope).toBe('national');
      expect(preset?.defaultCurrency).toBe('VES');
    }
    expect(NATIONAL_BANKS.length).toBeGreaterThanOrEqual(31);
  });

  it('incluye las 12 plataformas internacionales y efectivo en USD por defecto', () => {
    const expectedIntl = [
      'cash-usd',
      'airtm',
      'bofa',
      'binance',
      'facebank',
      'kontigo',
      'meru',
      'okx',
      'paypal',
      'revolut',
      'wally',
      'wise',
      'zinli',
    ];
    for (const id of expectedIntl) {
      const preset = getBankPreset(id);
      expect(preset, `Falta plataforma internacional: ${id}`).toBeDefined();
      expect(preset?.scope).toBe('international');
      expect(preset?.defaultCurrency).toBe('USD');
    }
    expect(INTERNATIONAL_BANKS.length).toBeGreaterThanOrEqual(13);
  });

  it('no tiene identificadores duplicados', () => {
    const ids = ALL_BANKS.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('dominios de recurrentes y normalización de listas de compras', () => {
  it('limpia URLs para obtener el dominio base', () => {
    expect(normalizeDomain('https://www.netflix.com/browse?x=1')).toBe('netflix.com');
    expect(normalizeDomain('SPOTIFY.COM')).toBe('spotify.com');
    expect(normalizeDomain('cantv.com.ve')).toBe('cantv.com.ve');
    expect(normalizeDomain('no-valido')).toBeNull();
  });

  it('preserva scope, bankId, domain y shoppingLists al normalizar datos', () => {
    const raw = createEmptyState('Test');
    raw.accounts.push({
      id: 'acc-1',
      name: 'Banesco',
      type: 'bank',
      scope: 'national',
      bankId: 'banesco',
      currency: 'VES',
      initialBalance: 500,
      color: '#007A4B',
      icon: 'landmark',
      includeInNetWorth: true,
      archived: false,
      createdAt: '2026-12-16T00:00:00.000Z',
    });
    raw.recurring.push({
      id: 'rec-1',
      name: 'Netflix',
      type: 'expense',
      accountId: 'acc-1',
      categoryId: 'cat-entertainment',
      amount: 10,
      currency: 'USD',
      frequency: 'monthly',
      nextDate: '2026-12-20',
      domain: 'netflix.com',
      autoPost: true,
      active: true,
      createdAt: '2026-12-16T00:00:00.000Z',
    });
    raw.shoppingLists.push({
      id: 'list-1',
      name: 'Mercado',
      currency: 'USD',
      budget: 50,
      items: [{ id: 'item-1', name: 'Harina PAN', qty: 2, unit: 'kg', price: 1.5, checked: true }],
      createdAt: '2026-12-16T00:00:00.000Z',
      updatedAt: '2026-12-16T00:00:00.000Z',
    });

    const normalized = normalizeAppData(raw);
    expect(normalized).not.toBeNull();
    expect(normalized?.accounts[0].scope).toBe('national');
    expect(normalized?.accounts[0].bankId).toBe('banesco');
    expect(normalized?.recurring[0].domain).toBe('netflix.com');
    expect(normalized?.shoppingLists).toHaveLength(1);
    expect(normalized?.shoppingLists[0].items[0].checked).toBe(true);
  });
});

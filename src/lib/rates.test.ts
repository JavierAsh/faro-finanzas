import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchLiveRates } from './rates';
import { convert } from './utils';

describe('tasas en vivo (USD, EUR y USDT)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('obtiene oficial USD, oficial EUR y paralelo USDT desde ve.dolarapi.com', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (url.includes('/euros/oficial')) {
        return { ok: true, json: async () => ({ promedio: 1009.71 }) };
      }
      if (url.includes('/dolares/paralelo')) {
        return { ok: true, json: async () => ({ promedio: 1061.31 }) };
      }
      return { ok: true, json: async () => ({ promedio: 939.76 }) };
    });
    vi.stubGlobal('fetch', mockFetch);

    const rates = await fetchLiveRates();
    expect(rates).not.toBeNull();
    expect(rates!.VES).toBeCloseTo(939.76, 4);
    expect(rates!.EUR).toBeCloseTo(939.76 / 1009.71, 6);
    expect(rates!.USDT).toBeCloseTo(939.76 / 1061.31, 6);

    const currencies = [
      { code: 'USD', name: 'USD', symbol: '$', usdRate: 1, enabled: true },
      { code: 'VES', name: 'VES', symbol: 'Bs.', usdRate: rates!.VES, enabled: true },
      { code: 'EUR', name: 'EUR', symbol: '€', usdRate: rates!.EUR!, enabled: true },
      { code: 'USDT', name: 'USDT', symbol: 'USDT', usdRate: rates!.USDT!, enabled: true },
    ];
    expect(convert(1, 'EUR', 'VES', currencies)).toBeCloseTo(1009.71, 2);
    expect(convert(1, 'USDT', 'VES', currencies)).toBeCloseTo(1061.31, 2);
  });

  it('devuelve VES aunque falle paralelo o euro', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (url.includes('/dolares/oficial')) {
        return { ok: true, json: async () => ({ promedio: 940 }) };
      }
      return { ok: false, status: 503 };
    });
    vi.stubGlobal('fetch', mockFetch);

    const rates = await fetchLiveRates();
    expect(rates).toEqual({ VES: 940 });
  });
});

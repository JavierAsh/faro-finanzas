export interface LiveRates {
  /** Bolívares por 1 USD (tasa oficial BCV) */
  VES: number;
  /** Euros por 1 USD (calculado con la tasa oficial del euro BCV) */
  EUR?: number;
  /** Tether por 1 USD BCV (calculado con la tasa paralelo en Bs.) */
  USDT?: number;
}

interface DolarApiResponse {
  promedio?: number | null;
  venta?: number | null;
  compra?: number | null;
}

async function fetchJson(url: string): Promise<DolarApiResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as DolarApiResponse;
  } finally {
    clearTimeout(timeout);
  }
}

function pickRate(data: DolarApiResponse): number | null {
  const value = data.promedio ?? data.venta ?? data.compra ?? null;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Obtiene tasas oficiales (USD/EUR BCV) y referencia paralelo (USDT) desde ve.dolarapi.com.
 * Devuelve null si no hay conexión o falla el dólar oficial.
 */
export async function fetchLiveRates(): Promise<LiveRates | null> {
  try {
    const [usd, eur, paralelo] = await Promise.allSettled([
      fetchJson('https://ve.dolarapi.com/v1/dolares/oficial'),
      fetchJson('https://ve.dolarapi.com/v1/euros/oficial'),
      fetchJson('https://ve.dolarapi.com/v1/dolares/paralelo'),
    ]);

    const usdRate = usd.status === 'fulfilled' ? pickRate(usd.value) : null;
    if (!usdRate) return null;

    const result: LiveRates = { VES: usdRate };
    const eurVes = eur.status === 'fulfilled' ? pickRate(eur.value) : null;
    if (eurVes && eurVes > 0) {
      result.EUR = usdRate / eurVes;
    }
    const paraleloVes = paralelo.status === 'fulfilled' ? pickRate(paralelo.value) : null;
    if (paraleloVes && paraleloVes > 0) {
      result.USDT = usdRate / paraleloVes;
    }
    return result;
  } catch {
    return null;
  }
}

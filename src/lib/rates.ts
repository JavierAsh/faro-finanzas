export interface LiveRates {
  /** Bolívares por 1 USD (tasa oficial BCV) */
  VES: number;
  /** Euros por 1 USD (calculado con la tasa oficial del euro BCV) */
  EUR?: number;
  /** Tether por 1 USD BCV (calculado con la tasa paralelo en Bs.) */
  USDT?: number;
}

interface DolarApiResponse {
  fuente?: string;
  promedio?: number | null;
  venta?: number | null;
  compra?: number | null;
}

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

function pickRate(data?: DolarApiResponse | null): number | null {
  if (!data) return null;
  const value = data.promedio ?? data.venta ?? data.compra ?? null;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Obtiene tasas oficiales (USD/EUR BCV) y referencia paralelo (USDT) desde ve.dolarapi.com.
 * Devuelve null si no hay conexión o falla el dólar oficial.
 */
export async function fetchLiveRates(): Promise<LiveRates | null> {
  try {
    const [dolaresRes, eurRes] = await Promise.allSettled([
      fetchJson<DolarApiResponse[]>('https://ve.dolarapi.com/v1/dolares'),
      fetchJson<DolarApiResponse>('https://ve.dolarapi.com/v1/euros/oficial'),
    ]);

    let usdRate: number | null = null;
    let paraleloVes: number | null = null;

    if (dolaresRes.status === 'fulfilled' && Array.isArray(dolaresRes.value)) {
      usdRate = pickRate(dolaresRes.value.find((d) => d.fuente === 'oficial'));
      paraleloVes = pickRate(dolaresRes.value.find((d) => d.fuente === 'paralelo'));
    }

    // Respaldo a endpoints individuales si la lista no devolvió alguno de los dos.
    if (!usdRate || !paraleloVes) {
      const [oficialRes, paraleloRes] = await Promise.allSettled([
        !usdRate
          ? fetchJson<DolarApiResponse>('https://ve.dolarapi.com/v1/dolares/oficial')
          : Promise.resolve(null),
        !paraleloVes
          ? fetchJson<DolarApiResponse>('https://ve.dolarapi.com/v1/dolares/paralelo')
          : Promise.resolve(null),
      ]);
      if (!usdRate && oficialRes.status === 'fulfilled') {
        usdRate = pickRate(oficialRes.value);
      }
      if (!paraleloVes && paraleloRes.status === 'fulfilled') {
        paraleloVes = pickRate(paraleloRes.value);
      }
    }

    if (!usdRate) return null;

    const result: LiveRates = { VES: usdRate };
    const eurVes = eurRes.status === 'fulfilled' ? pickRate(eurRes.value) : null;
    if (eurVes && eurVes > 0) {
      result.EUR = usdRate / eurVes;
    }
    if (paraleloVes && paraleloVes > 0) {
      result.USDT = usdRate / paraleloVes;
    }
    return result;
  } catch {
    return null;
  }
}

import type { AppData, ThemeMode } from '../types';
import { LEGACY_STORAGE_PREFIX, LEGACY_THEME_KEY, STORAGE_PREFIX, THEME_KEY } from './constants';
import { normalizeAppData } from './seed';

export function stateCacheKey(userId?: string | null): string {
  return `${STORAGE_PREFIX}state:${userId ?? 'local'}`;
}

function legacyStateCacheKey(userId?: string | null): string {
  return `${LEGACY_STORAGE_PREFIX}state:${userId ?? 'local'}`;
}

export function loadCachedState(userId?: string | null): AppData | null {
  try {
    const raw = localStorage.getItem(stateCacheKey(userId));
    if (raw) return normalizeAppData(JSON.parse(raw));

    // Migración automática desde las claves de la marca anterior (Faro).
    const legacyRaw = localStorage.getItem(legacyStateCacheKey(userId));
    if (!legacyRaw) return null;
    const migrated = normalizeAppData(JSON.parse(legacyRaw));
    if (migrated) {
      localStorage.setItem(stateCacheKey(userId), JSON.stringify(migrated));
      localStorage.removeItem(legacyStateCacheKey(userId));
    }
    return migrated;
  } catch {
    return null;
  }
}

export function saveCachedState(userId: string | null | undefined, data: AppData): void {
  try {
    localStorage.setItem(stateCacheKey(userId), JSON.stringify(data));
  } catch {
    // Sin espacio o modo privado: seguimos sin caché local
  }
}

export function clearCachedState(userId?: string | null): void {
  try {
    localStorage.removeItem(stateCacheKey(userId));
    localStorage.removeItem(legacyStateCacheKey(userId));
  } catch {
    // ignorar
  }
}

export function loadTheme(): ThemeMode {
  try {
    const t = localStorage.getItem(THEME_KEY) ?? localStorage.getItem(LEGACY_THEME_KEY);
    if (t === 'light' || t === 'dark' || t === 'system') return t;
  } catch {
    // ignorar
  }
  return 'system';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
    localStorage.removeItem(LEGACY_THEME_KEY);
  } catch {
    // ignorar
  }
}

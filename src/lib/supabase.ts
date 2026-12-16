import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

// VITE_FORCE_LOCAL=1 permite usar la app en modo local aunque haya credenciales de Supabase
// (útil para pruebas E2E o para trabajar sin conexión).
export const isSupabaseConfigured =
  Boolean(url && anonKey && url.startsWith('http')) && import.meta.env.VITE_FORCE_LOCAL !== '1';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

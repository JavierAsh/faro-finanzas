import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Supabase puede devolver los errores de confirmación y OAuth en la consulta o el fragmento.
export function authCallbackError(search: string, hash: string) {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  const get = (key: string) => query.get(key) || fragment.get(key);
  const code = get('error_code') || get('error');
  if (code === 'otp_expired')
    return 'El enlace de confirmación venció o ya se utilizó. Solicita otro enlace.';
  if (code === 'access_denied') return 'Acceso cancelado. Puedes volver a intentarlo.';
  if (code || get('error_description'))
    return 'No se pudo completar el acceso. Vuelve a intentarlo.';
  return null;
}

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

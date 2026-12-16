import type { AppData } from '../types';
import { normalizeAppData } from './seed';
import { supabase } from './supabase';

function translateError(message: string, code?: string): string {
  const lower = message.toLowerCase();
  if (code === '42P01' || (lower.includes('relation') && lower.includes('does not exist'))) {
    return 'La tabla "marea_states" no existe en Supabase. Ejecuta el archivo supabase/schema.sql en el SQL Editor.';
  }
  if (code === '42501' || lower.includes('row-level security')) {
    return 'Las políticas de seguridad (RLS) de Supabase bloquearon la operación. Revisa las políticas de marea_states.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'No se pudo conectar con Supabase. Revisa tu conexión a Internet.';
  }
  if (lower.includes('invalid api key') || lower.includes('no api key')) {
    return 'La URL o la anon key de Supabase no son válidas. Revisa tu archivo .env.';
  }
  return message;
}

export interface RemoteState {
  data: AppData | null;
  updatedAt: string | null;
}

export async function pullCloudState(userId: string): Promise<RemoteState> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('marea_states')
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(translateError(error.message, error.code));
  if (!data) return { data: null, updatedAt: null };

  const normalized = normalizeAppData(data.data);
  return { data: normalized, updatedAt: (data.updated_at as string | null) ?? null };
}

export async function pushCloudState(userId: string, state: AppData): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('marea_states').upsert(
    {
      user_id: userId,
      data: state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (error) throw new Error(translateError(error.message, error.code));
}

export async function deleteCloudState(userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { error } = await supabase.from('marea_states').delete().eq('user_id', userId);
  if (error) throw new Error(translateError(error.message, error.code));
}

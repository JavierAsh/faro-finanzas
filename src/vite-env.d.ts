/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** Inyectada por Vite desde package.json (ver vite.config.ts) */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_FORCE_LOCAL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

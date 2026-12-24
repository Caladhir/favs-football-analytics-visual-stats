interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_RANKINGS_URL?: string;
  readonly VITE_API_URL?: string;
}

interface Window {
  __TZ_DBG?: Set<string>;
  lastSortDebug?: number;
}

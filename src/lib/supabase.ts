import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * When hosted Supabase credentials are present we use them. When they are
 * missing (fresh clone, offline demo, Docker without a .env) the app falls
 * back to a local Postgres database persisted in the browser — see local.ts.
 * `isHosted` is false in that case and must be surfaced in the UI.
 */
export const isHosted = Boolean(url && anonKey);
export const supabaseConfigured = isHosted;

export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  anonKey || 'placeholder-anon-key',
  { auth: { persistSession: true, autoRefreshToken: true } }
);

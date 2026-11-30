import { supabase, isHosted } from './supabase';
import { localApi, localAuth } from './local';
import type { CommitmentStatus, Profile, RentalRecord } from './extraction';

export interface NewRecord {
  raw_text: string;
  amount: number | null;
  amount_type: RentalRecord['amount_type'];
  event_date: string | null;
  reason: string | null;
  deduction: number | null;
  is_commitment: boolean;
  commitment_text: string | null;
  promised_refund_date: string | null;
  commitment_status: CommitmentStatus;
  summary: string | null;
}

/**
 * Single data layer used by the UI. Every call routes to hosted Supabase when
 * credentials exist, otherwise to the local PGlite fallback so the app works
 * offline without a .env.
 */

export interface AuthResult {
  error: string | null;
}

export async function signUp(email: string, password: string): Promise<AuthResult> {
  if (!isHosted) {
    try {
      await localAuth.signUp(email, password);
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Sign-up failed.' };
    }
  }
  localAuth.signOut();
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) return { error: friendlyAuthError(error.message) };
  if (!data.session) {
    return { error: 'Check your email to confirm your account, then sign in.' };
  }
  return { error: null };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (!isHosted) {
    try {
      await localAuth.signIn(email, password);
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Sign-in failed.' };
    }
  }
  localAuth.signOut();
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { error: friendlyAuthError(error.message) };
  return { error: null };
}

export async function signInDemo(): Promise<AuthResult> {
  try {
    await localAuth.signInDemo();
    return { error: null };
  } catch (e) {
    return {
      error: e instanceof Error
        ? `The demo account is unavailable: ${e.message}`
        : 'The demo account is unavailable right now. Please try again shortly.',
    };
  }
}

export async function signOut(): Promise<void> {
  localAuth.signOut();
  if (isHosted) await supabase.auth.signOut();
}

export async function isSignedIn(): Promise<boolean> {
  if (localAuth.isSignedIn()) return true;
  if (!isHosted) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

export async function onAuthChange(cb: () => void): Promise<() => void> {
  const handler = (e: StorageEvent) => {
    if (e.key === 'solrecord-local-session') cb();
  };
  window.addEventListener('storage', handler);
  if (!isHosted) return () => window.removeEventListener('storage', handler);

  const { data } = supabase.auth.onAuthStateChange(() => cb());
  return () => {
    window.removeEventListener('storage', handler);
    data.subscription.unsubscribe();
  };
}

export function isLocalMode(): boolean {
  return !isHosted || localAuth.isSignedIn();
}

function friendlyAuthError(message: string): string {
  if (message === 'Invalid login credentials') return 'Wrong email or password. Please try again.';
  if (message.toLowerCase().includes('already registered'))
    return 'An account with this email already exists. Try signing in.';
  return message;
}

export async function getProfile(): Promise<Profile | null> {
  if (isLocalMode()) return localApi.getProfile();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  if (error) throw error;
  return (data as Profile) ?? null;
}

export async function updateProfile(patch: Partial<Profile>): Promise<void> {
  if (isLocalMode()) return localApi.updateProfile(patch);
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;
  const { error } = await supabase.from('profiles').update(patch).eq('id', session.user.id);
  if (error) throw error;
}

export async function getRecords(): Promise<RentalRecord[]> {
  if (isLocalMode()) return localApi.getRecords();
  const { data, error } = await supabase
    .from('rental_records')
    .select('*')
    .order('event_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data as RentalRecord[]) ?? [];
}

export async function createRecord(input: NewRecord): Promise<RentalRecord> {
  if (isLocalMode()) return localApi.createRecord(input);
  const { data, error } = await supabase.from('rental_records').insert(input).select('*').single();
  if (error) throw error;
  return data as RentalRecord;
}

export async function updateCommitmentStatus(id: string, status: CommitmentStatus): Promise<void> {
  if (isLocalMode()) return localApi.updateCommitmentStatus(id, status);
  const { error } = await supabase
    .from('rental_records')
    .update({ commitment_status: status })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteRecord(id: string): Promise<void> {
  if (isLocalMode()) return localApi.deleteRecord(id);
  const { error } = await supabase.from('rental_records').delete().eq('id', id);
  if (error) throw error;
}

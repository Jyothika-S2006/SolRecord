import { useState } from 'react';
import { ShieldCheck, Mic, Landmark, Sparkles, Loader2, AlertTriangle, FileText } from 'lucide-react';
import { Button, Input } from './ui';
import { signIn, signUp, signInDemo, type AuthResult } from '@/lib/api';
import { isHosted } from '@/lib/supabase';

export default function AuthScreen({ onAuthed }: { onAuthed: () => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<null | 'form' | 'demo'>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy('form');
    try {
      const result: AuthResult =
        mode === 'login' ? await signIn(email, password) : await signUp(email, password);
      if (result.error) {
        setError(result.error);
        return;
      }
      onAuthed();
    } finally {
      setBusy(null);
    }
  }

  async function demoLogin() {
    setError(null);
    setBusy('demo');
    try {
      const result = await signInDemo();
      if (result.error) {
        setError(result.error);
        return;
      }
      onAuthed();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-screen bg-surface-light dark:bg-surface-dark">
      {/* Left brand panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-navy-950 p-10 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-400 text-navy-950">
            <Landmark className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold">SolRecord</span>
        </div>
        <div className="relative z-10 max-w-md">
          <h1 className="font-display text-4xl font-bold leading-tight">
            Your deposit story,
            <span className="text-gold-400"> on the record.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-navy-100/80">
            Speak your rental updates out loud. SolRecord keeps the dates, amounts and promises
            straight — and warns you the moment a deduction figure quietly changes.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-navy-100/90">
            <li className="flex items-start gap-3">
              <Mic className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
              Voice-first capture — dictate updates as they happen.
            </li>
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
              Contradiction alerts when amounts conflict with earlier records.
            </li>
            <li className="flex items-start gap-3">
              <FileText className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
              Download a clean, dated rental record report any time.
            </li>
          </ul>
        </div>
        <p className="relative z-10 text-xs text-navy-300/60">
          A personal record-keeping companion for tenants. Not legal evidence or legal advice.
        </p>
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-navy-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl" />
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-600 text-white">
              <Landmark className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-bold text-navy-900 dark:text-white">SolRecord</span>
          </div>

          <div className="rounded-2xl border border-navy-100 bg-white p-8 shadow-card dark:border-white/10 dark:bg-navy-900/70 dark:shadow-card-dark">
            <h2 className="font-display text-2xl font-bold text-navy-900 dark:text-white">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-200/70">
              {mode === 'login'
                ? 'Sign in to your rental record.'
                : 'Start keeping your deposit on the record.'}
            </p>

            {!isHosted && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-navy-50 p-3 text-sm text-navy-600 dark:bg-navy-800/40 dark:text-navy-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Hosted database not configured — running in local mode. Records are saved in this
                browser only.
              </div>
            )}

            <form
              className="mt-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <Input label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required />
              <Input label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" required />
              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={busy !== null} className="w-full">
                {busy === 'form' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wider text-navy-300 dark:text-navy-400">
              <span className="h-px flex-1 bg-navy-100 dark:bg-white/10" />
              or
              <span className="h-px flex-1 bg-navy-100 dark:bg-white/10" />
            </div>

            <Button variant="gold" className="w-full" onClick={demoLogin} disabled={busy !== null}>
              {busy === 'demo' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Try Demo Tenant
            </Button>
            <p className="mt-2 text-center text-xs text-navy-400 dark:text-navy-300/60">
              The demo account uses pre-filled sample data — no sign-up needed.
            </p>

            <p className="mt-6 text-center text-sm text-navy-500 dark:text-navy-200/70">
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                className="font-semibold text-navy-600 underline-offset-2 hover:underline dark:text-navy-300"
                onClick={() => {
                  setMode(mode === 'login' ? 'signup' : 'login');
                  setError(null);
                }}
              >
                {mode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import TopNav, { type View } from './components/TopNav';
import Dashboard from './components/Dashboard';
import RecordCapture from './components/RecordCapture';
import Timeline from './components/Timeline';
import AgentActivity from './components/AgentActivity';
import {
  getProfile,
  getRecords,
  createRecord,
  deleteRecord,
  signOut,
  isSignedIn,
  isLocalMode,
  updateCommitmentStatus,
  onAuthChange,
  type NewRecord,
} from './lib/api';
import type { Profile, RentalRecord } from './lib/extraction';
import type { Contradiction } from './lib/contradiction';
import type { AgentRun } from './lib/agents';
import { useTheme } from './lib/format';
import { AlertTriangle, Cloud, Loader2, HardDrive } from 'lucide-react';

interface Toast {
  kind: 'success' | 'warning';
  text: string;
}

export default function App() {
  const { theme, toggle } = useTheme();
  const [session, setSession] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [records, setRecords] = useState<RentalRecord[]>([]);
  const [view, setView] = useState<View>('dashboard');
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [agentRun, setAgentRun] = useState<AgentRun | null>(null);
  const [captureDraft, setCaptureDraft] = useState('');

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | null = null;
    isSignedIn().then((signedIn) => {
      if (!cancelled) {
        setSession(signedIn);
        if (!signedIn) setLoading(false);
      }
    });
    onAuthChange(() => {
      isSignedIn().then(setSession);
    }).then((unsub) => {
      if (cancelled) unsub();
      else cleanup = unsub;
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const [p, r] = await Promise.all([getProfile(), getRecords()]);
      if (!p) {
        setDbError('Your rental profile could not be found. Try signing in again or contact support.');
        return;
      }
      setProfile(p);
      setRecords(r);
    } catch {
      setDbError('Could not load your records. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) loadData();
  }, [session, loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleConfirm(
    payload: NewRecord,
    contradictions: Contradiction[]
  ) {
    setSaving(true);
    try {
      const created = await createRecord(payload);
      setRecords((prev) =>
        [...prev, created].sort((a, b) =>
          (a.event_date || a.created_at).localeCompare(b.event_date || b.created_at)
        )
      );
      setView('timeline');
      setCaptureDraft('');
      setAgentRun((previous) =>
        previous
          ? {
              ...previous,
              steps: previous.steps.map((step) =>
                step.id === 'evidence'
                  ? {
                      ...step,
                      status: 'completed',
                      summary: 'Tenant reviewed and confirmed this record. It has been saved.',
                    }
                  : step
              ),
            }
          : null
      );
      setToast(
        contradictions.length > 0
          ? { kind: 'warning', text: 'Record saved — it conflicts with an earlier recorded amount.' }
          : { kind: 'success', text: 'Record saved to your timeline.' }
      );
    } catch {
      setToast({ kind: 'warning', text: 'Could not save the record. Please try again.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await deleteRecord(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleCommitmentStatusUpdate(
    id: string,
    status: 'pending' | 'updated' | 'completed'
  ) {
    await updateCommitmentStatus(id, status);
    setRecords((previous) =>
      previous.map((record) =>
        record.id === id ? { ...record, commitment_status: status } : record
      )
    );
  }

  async function handleSignOut() {
    await signOut();
    setProfile(null);
    setRecords([]);
    setSession(false);
  }

  if (session === null || (session && loading && !profile && !dbError)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-light dark:bg-surface-dark">
        <Loader2 className="h-8 w-8 animate-spin text-navy-500" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen onAuthed={() => setSession(true)} />;
  }

  return (
    <div className="min-h-screen bg-surface-light pb-16 dark:bg-surface-dark">
      <TopNav
        view={view}
        setView={setView}
        isDemo={profile?.is_demo ?? false}
        theme={theme}
        onToggleTheme={toggle}
        onSignOut={handleSignOut}
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {isLocalMode() && (
          <div className="mb-5 flex items-center justify-center gap-2 text-xs text-navy-400 dark:text-navy-300/60">
            <HardDrive className="h-3.5 w-3.5" />
            {profile?.is_demo
              ? 'Demo sample data is stored in this browser and kept separate from hosted accounts.'
              : 'Local mode — records are stored in this browser. Configure Supabase for cross-device sync.'}
            {!profile?.is_demo && <Cloud className="h-3.5 w-3.5" />}
          </div>
        )}
        {dbError ? (
          <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-400/30 dark:bg-red-900/20">
            <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-3 text-sm text-red-600 dark:text-red-300">{dbError}</p>
            <button
              onClick={loadData}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
            >
              Retry
            </button>
          </div>
        ) : view === 'agents' ? (
          <AgentActivity
            lastRun={agentRun}
            onTryScenario={(text) => {
              setCaptureDraft(text);
              setView('capture');
            }}
          />
        ) : view === 'capture' ? (
          <RecordCapture
            initialText={captureDraft}
            records={records}
            profile={profile!}
            saving={saving}
            onConfirm={handleConfirm}
            onAgentRun={setAgentRun}
            onOpenAgentActivity={() => setView('agents')}
            onCancel={() => setView('dashboard')}
          />
        ) : view === 'timeline' ? (
          <Timeline
            profile={profile!}
            records={records}
            onDelete={handleDelete}
            onUpdateCommitmentStatus={handleCommitmentStatusUpdate}
          />
        ) : (
          <Dashboard
            profile={profile!}
            records={records}
            onNewRecord={() => setView('capture')}
            onOpenTimeline={() => setView('timeline')}
            onOpenAgents={() => setView('agents')}
          />
        )}
      </main>

      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-30 -translate-x-1/2 animate-fade-up rounded-xl px-4 py-3 text-sm font-medium shadow-card-dark ${
            toast.kind === 'warning'
              ? 'bg-amber-500 text-navy-950'
              : 'bg-navy-600 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

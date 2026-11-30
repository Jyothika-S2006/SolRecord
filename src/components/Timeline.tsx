import { useMemo, useState } from 'react';
import { Download, Trash2, AlertTriangle, History } from 'lucide-react';
import { Badge, Button, Card } from './ui';
import type { Profile, RentalRecord } from '@/lib/extraction';
import { detectContradictions, type Contradiction } from '@/lib/contradiction';
import { downloadReport } from '@/lib/report';
import { formatDate, formatINR } from '@/lib/format';
import type { CommitmentStatus } from '@/lib/extraction';

export default function Timeline({
  profile,
  records,
  onDelete,
  onUpdateCommitmentStatus,
}: {
  profile: Profile;
  records: RentalRecord[];
  onDelete: (id: string) => Promise<void>;
  onUpdateCommitmentStatus: (id: string, status: CommitmentStatus) => Promise<void>;
}) {
  const [deleting, setDeleting] = useState<string | null>(null);
  const [updatingCommitment, setUpdatingCommitment] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const sorted = useMemo(
    () =>
      [...records].sort((a, b) =>
        (a.event_date || a.created_at).localeCompare(b.event_date || b.created_at)
      ),
    [records]
  );

  const conflicts = useMemo(() => {
    const byLaterRecord = new Map<string, Contradiction>();
    sorted.forEach((later, i) => {
      if (later.deduction == null) return;
      const contradictions = detectContradictions(sorted.slice(0, i), {
        deduction: later.deduction,
        reason: later.reason,
      });
      if (contradictions.length > 0) {
        byLaterRecord.set(later.id, contradictions[0]);
      }
    });
    return byLaterRecord;
  }, [sorted]);

  function conflictFor(id: string): Contradiction | undefined {
    return conflicts.get(id);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Timeline</h1>
          <p className="mt-1 text-sm text-navy-500 dark:text-navy-200/70">
            Every confirmed rental update, oldest first.
          </p>
        </div>
        <Button variant="secondary" onClick={() => downloadReport(profile, records)}>
          <Download className="h-4 w-4" /> Download report
        </Button>
      </div>

      {sorted.length === 0 ? (
        <Card className="p-10 text-center">
          <History className="mx-auto h-8 w-8 text-navy-300 dark:text-navy-400" />
          <p className="mt-3 text-sm text-navy-500 dark:text-navy-200/70">
            No confirmed records yet. Recorded updates will appear here in order.
          </p>
        </Card>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-navy-100 pl-6 dark:border-white/10">
          {sorted.map((r, i) => {
            const conflict = conflictFor(r.id);
            return (
              <li key={r.id} className="animate-fade-up relative" style={{ animationDelay: `${i * 40}ms` }}>
                <span
                  className={`absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 ${
                    conflict
                      ? 'border-amber-500 bg-amber-400'
                      : r.is_commitment
                        ? 'border-emerald-500 bg-emerald-400'
                        : 'border-navy-400 bg-navy-300 dark:border-navy-300 dark:bg-navy-500'
                  }`}
                />
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <time className="text-xs font-semibold uppercase tracking-wider text-navy-400 dark:text-navy-300/70">
                      {formatDate(r.event_date)}
                    </time>
                    <div className="flex items-center gap-2">
                      {r.is_commitment && <Badge tone="green">Promise</Badge>}
                      {r.deduction != null && <Badge tone="red">Deduction</Badge>}
                      {conflict && <Badge tone="gold">Conflicting recorded amounts</Badge>}
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-navy-800 dark:text-navy-100">
                    {r.summary || r.raw_text}
                  </p>
                  <p className="mt-2 text-xs italic text-navy-400 dark:text-navy-300/60">“{r.raw_text}”</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-navy-500 dark:text-navy-200/70">
                    {r.amount != null && <span>Amount: {formatINR(r.amount)}</span>}
                    {r.deduction != null && (
                      <span>
                        Deduction: {formatINR(r.deduction)}
                        {r.reason ? ` — ${r.reason}` : ''}
                      </span>
                    )}
                  </div>
                  {r.is_commitment && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-navy-50 p-3 dark:bg-navy-950/50">
                      <div className="text-xs text-navy-600 dark:text-navy-200">
                        <p>
                          Promised refund date: <strong>{formatDate(r.promised_refund_date)}</strong>
                        </p>
                        {r.commitment_text && <p className="mt-1">{r.commitment_text}</p>}
                      </div>
                      <label className="flex items-center gap-2 text-xs font-medium text-navy-700 dark:text-navy-200">
                        Commitment status
                        <select
                          value={r.commitment_status}
                          disabled={updatingCommitment === r.id}
                          onChange={async (event) => {
                            const status = event.target.value;
                            if (status !== 'pending' && status !== 'updated' && status !== 'completed') {
                              return;
                            }
                            setUpdatingCommitment(r.id);
                            setStatusError(null);
                            try {
                              await onUpdateCommitmentStatus(r.id, status);
                            } catch {
                              setStatusError('Could not update commitment status. Please retry.');
                            } finally {
                              setUpdatingCommitment(null);
                            }
                          }}
                          className="rounded-lg border border-navy-200 bg-white px-2 py-1 text-xs dark:border-white/10 dark:bg-navy-900"
                        >
                          <option value="pending">Pending</option>
                          <option value="updated">Updated</option>
                          <option value="completed">Completed</option>
                        </select>
                      </label>
                    </div>
                  )}
                  {statusError && (
                    <p className="mt-2 text-xs text-red-600 dark:text-red-300">{statusError}</p>
                  )}
                  {conflict && (
                    <div className="mt-3 rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-400/30 dark:bg-amber-900/20 dark:text-amber-200">
                      <p className="flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="h-3.5 w-3.5" /> Conflicting recorded amounts
                      </p>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="rounded-lg bg-white/60 p-2 dark:bg-navy-950/40">
                          <p className="font-semibold">Earlier — {formatDate(conflict.earlier.event_date)}</p>
                          <p>{formatINR(conflict.earlierAmount)}</p>
                        </div>
                        <div className="rounded-lg bg-white/60 p-2 dark:bg-navy-950/40">
                          <p className="font-semibold">Later — {formatDate(r.event_date)}</p>
                          <p>{formatINR(conflict.laterAmount)}</p>
                        </div>
                      </div>
                      <p className="mt-2">
                        The reported {conflict.topic.toLowerCase()} deduction has changed from{' '}
                        {formatINR(conflict.earlierAmount)} to {formatINR(conflict.laterAmount)}. These
                        records conflict; no judgement is made about who is right.
                      </p>
                    </div>
                  )}
                  <div className="mt-3 flex justify-end">
                    <button
                      onClick={async () => {
                        setDeleting(r.id);
                        try {
                          await onDelete(r.id);
                        } finally {
                          setDeleting(null);
                        }
                      }}
                      disabled={deleting === r.id}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-500 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deleting === r.id ? 'Removing…' : 'Delete'}
                    </button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

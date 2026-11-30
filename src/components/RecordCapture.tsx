import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Keyboard, Sparkles, Check, X, CalendarDays, IndianRupee, Scissors, Tag, Handshake, Pencil } from 'lucide-react';
import { Badge, Button, Card } from './ui';
import type { ExtractedUpdate, Profile, RentalRecord } from '@/lib/extraction';
import { detectContradictions, type Contradiction } from '@/lib/contradiction';
import { runAgentWorkflow, type AgentRun } from '@/lib/agents';
import { formatDate, formatINR } from '@/lib/format';

const EXAMPLE_PLACEHOLDER =
  'My landlord promised to return ₹30,000 by December 5th, but wants to deduct ₹5,000 for painting.';

const AMOUNT_TYPE_LABELS: Record<string, string> = {
  deposit: 'Deposit',
  refund: 'Refund',
  deduction: 'Deduction',
  commitment: 'Commitment',
  other: 'Other update',
};

export default function RecordCapture({
  initialText,
  records,
  profile,
  onConfirm,
  onAgentRun,
  onOpenAgentActivity,
  onCancel,
  saving,
}: {
  initialText: string;
  records: RentalRecord[];
  profile: Profile;
  onConfirm: (
    payload: {
      raw_text: string;
      amount: number | null;
      amount_type: RentalRecord['amount_type'];
      event_date: string | null;
      reason: string | null;
      deduction: number | null;
      is_commitment: boolean;
      commitment_text: string | null;
      promised_refund_date: string | null;
      commitment_status: RentalRecord['commitment_status'];
      summary: string | null;
    },
    contradictions: Contradiction[]
  ) => Promise<void>;
  onAgentRun: (run: AgentRun) => void;
  onOpenAgentActivity: () => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const [text, setText] = useState(initialText);
  const [review, setReview] = useState<ExtractedUpdate | null>(null);
  const [amountType, setAmountType] = useState<RentalRecord['amount_type']>('other');
  const [commitmentStatus, setCommitmentStatus] = useState<RentalRecord['commitment_status']>('pending');
  const [commitmentText, setCommitmentText] = useState('');
  const [promisedRefundDate, setPromisedRefundDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function runAgents() {
    if (!text.trim()) {
      setError('Type or dictate your update first, then run the agents.');
      return;
    }
    setError(null);
    const run = runAgentWorkflow(text, records, profile);
    setReview(run.extracted);
    setAmountType(run.amountType);
    setCommitmentStatus('pending');
    setCommitmentText(run.extracted.commitment ?? '');
    setPromisedRefundDate(run.extracted.promised_refund_date ?? '');
    onAgentRun(run);
  }

  const contradictions = useMemo(
    () => (review ? detectContradictions(records, review) : []),
    [review, records]
  );

  async function confirm() {
    if (!review) return;
    if (review.amount == null && review.deduction == null && !review.is_commitment && !review.date) {
      setError('Nothing to save yet — fill in at least one detail below.');
      return;
    }
    try {
      await onConfirm(
        {
          raw_text: text.trim(),
          amount: review.amount,
          amount_type: amountType,
          event_date: review.date,
          reason: review.reason,
          deduction: review.deduction,
          is_commitment: review.is_commitment,
          commitment_text: review.is_commitment ? commitmentText.trim() || null : null,
          promised_refund_date: review.is_commitment ? promisedRefundDate || null : null,
          commitment_status: commitmentStatus,
          summary: buildSummary(review, amountType),
        },
        contradictions
      );
    } catch {
      setError('Could not save the record. Please try again.');
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Record an update</h1>
        <p className="mt-1 text-sm text-navy-500 dark:text-navy-200/70">
          Say or type what happened. SolRecord picks out the amount, date, deduction and any promise —
          you review everything before it is saved.
        </p>
      </div>

      {/* Voice-first capture area */}
      <Card className="p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-600 text-white">
            <Mic className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
              Voice-first capture
            </h2>
            <p className="text-sm text-navy-500 dark:text-navy-200/70">
              Click into the box and dictate with your installed Wispr Flow app — or just type.
            </p>
          </div>
        </div>

        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={EXAMPLE_PLACEHOLDER}
          rows={4}
          className="mt-5 w-full resize-none rounded-xl border border-navy-200 bg-white px-4 py-3.5 text-sm leading-relaxed text-navy-900 placeholder-navy-300 transition-colors focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white dark:placeholder-navy-400/60"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-navy-400 dark:text-navy-300/60">
            <Keyboard className="h-3.5 w-3.5" /> Manual typing works exactly the same way. Local rules run without API calls.
          </span>
          <Button onClick={runAgents} disabled={!text.trim()}>
            <Sparkles className="h-4 w-4" /> Run agent workflow
          </Button>
        </div>
      </Card>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </p>
      )}

      {/* Editable confirmation form — nothing is saved automatically */}
      {review && (
        <Card className="animate-fade-up p-6">
          <div className="flex items-center gap-2.5">
            <Pencil className="h-5 w-5 text-gold-500" />
            <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
              Review the extracted details
            </h2>
          </div>
          <p className="mt-1 text-sm text-navy-500 dark:text-navy-200/70">
            Nothing is saved yet. Correct anything that looks off, then confirm.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberField
              icon={IndianRupee}
              label="Amount (₹)"
              value={review.amount?.toString() ?? ''}
              onChange={(v) => setReview({ ...review, amount: v === '' ? null : Number(v) })}
            />
            <NumberField
              icon={Scissors}
              label="Proposed deduction (₹)"
              value={review.deduction?.toString() ?? ''}
              onChange={(v) => setReview({ ...review, deduction: v === '' ? null : Number(v) })}
            />
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-navy-700 dark:text-navy-200">
                <CalendarDays className="h-3.5 w-3.5" /> Event date
              </span>
              <input
                type="date"
                value={review.date ?? ''}
                onChange={(e) => setReview({ ...review, date: e.target.value || null })}
                className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white dark:[color-scheme:dark]"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-navy-700 dark:text-navy-200">
                <Tag className="h-3.5 w-3.5" /> Reason
              </span>
              <input
                value={review.reason ?? ''}
                onChange={(e) => setReview({ ...review, reason: e.target.value || null })}
                placeholder="Painting, cleaning…"
                className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder-navy-300 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white dark:placeholder-navy-400/60"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-navy-700 dark:text-navy-200">
                <Handshake className="h-3.5 w-3.5" /> Record type
              </span>
              <select
                value={amountType}
                onChange={(e) => setAmountType(e.target.value as RentalRecord['amount_type'])}
                className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white"
              >
                {Object.entries(AMOUNT_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2.5 self-end pb-2.5">
              <input
                type="checkbox"
                checked={review.is_commitment}
                onChange={(e) => {
                  setReview({ ...review, is_commitment: e.target.checked });
                  if (e.target.checked && !commitmentText) setCommitmentText(text.trim());
                }}
                className="h-4 w-4 rounded border-navy-300 text-navy-600 focus:ring-navy-400"
              />
              <span className="text-sm text-navy-700 dark:text-navy-200">
                Contains a promise / commitment
              </span>
            </label>
            {review.is_commitment && (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">
                    Commitment details
                  </span>
                  <input
                    value={commitmentText}
                    onChange={(e) => setCommitmentText(e.target.value)}
                    placeholder="What was promised?"
                    className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder-navy-300 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white dark:placeholder-navy-400/60"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-navy-700 dark:text-navy-200">
                    <CalendarDays className="h-3.5 w-3.5" /> Promised refund date
                  </span>
                  <input
                    type="date"
                    value={promisedRefundDate}
                    onChange={(e) => setPromisedRefundDate(e.target.value)}
                    className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white dark:[color-scheme:dark]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">
                    Commitment status
                  </span>
                  <select
                    value={commitmentStatus}
                    onChange={(e) => {
                      const status = e.target.value;
                      if (status === 'pending' || status === 'updated' || status === 'completed') {
                        setCommitmentStatus(status);
                      }
                    }}
                    className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 dark:border-white/10 dark:bg-navy-950/60 dark:text-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="updated">Updated</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>
              </>
            )}
          </div>

          {contradictions.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-300/60 bg-amber-50 p-4 dark:border-amber-400/30 dark:bg-amber-900/20">
              <Badge tone="gold">Conflicting recorded amounts</Badge>
              {contradictions.map((c, i) => (
                <div key={i} className="mt-3">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                    The reported {c.topic.toLowerCase()} deduction has changed from{' '}
                    {formatINR(c.earlierAmount)} to {formatINR(c.laterAmount)}.
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 text-xs text-amber-800/90 dark:text-amber-200/80 sm:grid-cols-2">
                    <div className="rounded-lg bg-white/60 p-2.5 dark:bg-navy-950/40">
                      <p className="font-semibold">Earlier record</p>
                      <p>{formatDate(c.earlier.event_date)} — {formatINR(c.earlierAmount)}</p>
                      <p className="italic">“{c.earlier.raw_text}”</p>
                    </div>
                    <div className="rounded-lg bg-white/60 p-2.5 dark:bg-navy-950/40">
                      <p className="font-semibold">This update</p>
                      <p>{review.date ? formatDate(review.date) : 'No date yet'} — {formatINR(c.laterAmount)}</p>
                    </div>
                  </div>
                </div>
              ))}
              <p className="mt-3 text-xs text-amber-700 dark:text-amber-300/80">
                This is a note about conflicting recorded amounts, not a judgement about who is right.
              </p>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <Button variant="ghost" onClick={onOpenAgentActivity}>
              <Sparkles className="h-4 w-4" /> View agent activity
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              <X className="h-4 w-4" /> Cancel
            </Button>
            <Button variant="gold" onClick={confirm} disabled={saving}>
              {saving ? 'Saving…' : <><Check className="h-4 w-4" /> Confirm & save</>}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function NumberField({
  icon: Icon,
  label,
  value,
  onChange,
}: {
  icon: typeof IndianRupee;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-navy-700 dark:text-navy-200">
        <Icon className="h-3.5 w-3.5" /> {label}
      </span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white"
      />
    </label>
  );
}

function buildSummary(u: ExtractedUpdate, type: RentalRecord['amount_type']): string {
  if (u.deduction != null) {
    return `Deduction of ${formatINR(u.deduction)}${u.reason ? ` for ${u.reason.toLowerCase()}` : ''} recorded.`;
  }
  if (u.amount != null && type === 'deposit') return `Security deposit of ${formatINR(u.amount)} recorded.`;
  if (u.amount != null && type === 'refund') return `Refund of ${formatINR(u.amount)} recorded.`;
  if (u.is_commitment) return 'Commitment or promise by the landlord recorded.';
  return 'Rental update recorded.';
}

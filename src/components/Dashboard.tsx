import { Landmark, Wallet, Scissors, Timer, Plus, ArrowRight, AlertTriangle, Mic, Bot } from 'lucide-react';
import { Badge, Button, Card, StatCard } from './ui';
import type { Profile, RentalRecord } from '@/lib/extraction';
import { daysUntil, formatDate, formatINR } from '@/lib/format';

export default function Dashboard({
  profile,
  records,
  onNewRecord,
  onOpenTimeline,
  onOpenAgents,
}: {
  profile: Profile;
  records: RentalRecord[];
  onNewRecord: () => void;
  onOpenTimeline: () => void;
  onOpenAgents: () => void;
}) {
  const latestDeduction = [...records]
    .filter((r) => r.deduction != null)
    .sort((a, b) => (b.event_date || '').localeCompare(a.event_date || ''))[0];
  const recent = [...records]
    .sort((a, b) => (b.event_date || b.created_at).localeCompare(a.event_date || a.created_at))
    .slice(0, 3);
  const days = daysUntil(profile.refund_deadline);

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-navy-500 dark:text-navy-200/70">
            {profile.is_demo ? 'Demo tenant (sample data)' : 'Your rental record'}
          </p>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">
            {profile.property_name || 'Your tenancy'}
          </h1>
        </div>
        <Button onClick={onNewRecord}>
          <Plus className="h-4 w-4" /> Record new update
        </Button>
      </div>

      {profile.is_demo && (
        <div className="flex items-start gap-2 rounded-xl border border-gold-400/40 bg-gold-400/10 p-3 text-sm text-gold-600 dark:text-gold-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          You are viewing a demo account. Every record below is sample data for demonstration, not
          real evidence.
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Landmark}
          label="Security deposit"
          value={profile.deposit_total != null ? formatINR(profile.deposit_total) : '—'}
          tone="default"
        />
        <StatCard
          icon={Wallet}
          label="Expected refund"
          value={profile.expected_refund != null ? formatINR(profile.expected_refund) : '—'}
          tone="good"
        />
        <StatCard
          icon={Scissors}
          label="Proposed deductions"
          value={latestDeduction?.deduction != null ? formatINR(latestDeduction.deduction) : '₹0'}
          sub={latestDeduction?.reason ? `Latest: ${latestDeduction.reason}` : undefined}
          tone="warn"
        />
        <StatCard
          icon={Timer}
          label="Refund deadline"
          value={days != null ? (days >= 0 ? `${days} days left` : `${Math.abs(days)} days overdue`) : '—'}
          sub={formatDate(profile.refund_deadline)}
          tone="gold"
        />
      </div>

      {/* Voice prompt + recent updates */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="relative overflow-hidden bg-navy-950 p-6 text-white lg:col-span-2">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-navy-600/40 blur-3xl" />
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-400 text-navy-950">
            <Mic className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-semibold">Just heard something?</h2>
          <p className="mt-1 text-sm leading-relaxed text-navy-100/80">
            Click into the record box and dictate with Wispr Flow — SolRecord pulls out the amount,
            date and any promise, and warns you if a figure contradicts an earlier record.
          </p>
          <Button variant="gold" className="mt-5" onClick={onNewRecord}>
            <Plus className="h-4 w-4" /> Record a new update
          </Button>
        </Card>

        <Card className="p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
              Recent rental updates
            </h2>
            <button
              onClick={onOpenTimeline}
              className="inline-flex items-center gap-1 text-sm font-medium text-navy-600 hover:underline dark:text-navy-300"
            >
              Full timeline <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-navy-400 dark:text-navy-300/60">
              No updates yet — record your first one.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-navy-100 dark:divide-white/5">
              {recent.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-navy-800 dark:text-navy-100">
                      {r.summary || r.raw_text}
                    </p>
                    <p className="mt-0.5 text-xs text-navy-400 dark:text-navy-300/60">
                      {formatDate(r.event_date)}
                    </p>
                  </div>
                  <Badge tone={r.deduction != null ? 'red' : r.is_commitment ? 'green' : 'gray'}>
                    {r.deduction != null
                      ? `−${formatINR(r.deduction)}`
                      : r.is_commitment
                        ? 'Promise'
                        : r.amount_type}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-400/15 text-gold-600 dark:text-gold-300">
            <Bot className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-navy-900 dark:text-white">
              Multi-agent workflow preview
            </h2>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-200/70">
              Follow local rule-based modules as they organise an update. Gemini is a planned add-on.
            </p>
          </div>
        </div>
        <Button variant="secondary" onClick={onOpenAgents}>
          View agent activity <ArrowRight className="h-4 w-4" />
        </Button>
      </Card>
    </div>
  );
}

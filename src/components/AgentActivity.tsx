import { Bot, CircleCheck, CircleDashed, Clock3, FlaskConical, GitCompareArrows, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from './ui';
import { AGENT_ROLES, type AgentRun, type AgentStatus, type AgentStep } from '@/lib/agents';

const DEMO_SCENARIO =
  'My landlord now says he will deduct ₹8,000 for painting, but earlier he told me it would only be ₹3,000. He had promised to return the remaining deposit by December 5th.';

export default function AgentActivity({
  lastRun,
  onTryScenario,
}: {
  lastRun: AgentRun | null;
  onTryScenario: (text: string) => void;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-gold-500" />
            <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">
              AI Agent Activity
            </h1>
          </div>
          <p className="mt-1 text-sm text-navy-500 dark:text-navy-200/70">
            A visible trace of the local rule-based modules that analyse a rental update.
          </p>
        </div>
        <Button variant="gold" onClick={() => onTryScenario(DEMO_SCENARIO)}>
          <Sparkles className="h-4 w-4" /> Try demo scenario
        </Button>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-gold-400/40 bg-gold-400/10 p-4 text-sm text-navy-700 dark:text-navy-100">
        <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-gold-600 dark:text-gold-300" />
        <p>
          <strong>Prototype status:</strong> these agents use local deterministic rules; this page
          makes no Gemini or other model API calls. A Gemini-powered orchestrator is a planned
          add-on, not an active integration.
        </p>
      </div>

      {lastRun ? (
        <ActivityTrace run={lastRun} />
      ) : (
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <Clock3 className="h-5 w-5 text-navy-500 dark:text-navy-300" />
            <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
              No update analysed in this session yet
            </h2>
          </div>
          <p className="mt-2 text-sm text-navy-500 dark:text-navy-200/70">
            Run an update from Record to see each module’s real output. The demo scenario is ready
            to load into the review form.
          </p>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="h-5 w-5 text-navy-600 dark:text-navy-300" />
          <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
            Agent roles and extension points
          </h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {AGENT_ROLES.map((agent) => (
            <div
              key={agent.name}
              className="rounded-xl border border-navy-100 bg-navy-50/70 p-4 dark:border-white/10 dark:bg-navy-950/40"
            >
              <p className="text-sm font-semibold text-navy-900 dark:text-white">{agent.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-navy-500 dark:text-navy-200/70">
                {agent.role}
              </p>
              <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-navy-400 dark:text-navy-300/60">
                {agent.engine}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-navy-50 p-3 text-xs leading-relaxed text-navy-500 dark:bg-navy-950/40 dark:text-navy-300/70">
          Planned add-ons: Gemini-backed natural-language orchestration, document cross-checking,
          and multilingual analysis. The current demo remains usable without an API key.
        </p>
      </Card>
    </div>
  );
}

function ActivityTrace({ run }: { run: AgentRun }) {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
            Latest workflow trace
          </h2>
          <p className="mt-1 text-xs text-navy-400 dark:text-navy-300/60">
            Local run · {new Date(run.runAt).toLocaleString('en-IN')}
          </p>
        </div>
        <Badge tone="gold">No record saved by agents</Badge>
      </div>
      <blockquote className="mt-4 rounded-xl border-l-2 border-gold-400 bg-navy-50 px-4 py-3 text-sm text-navy-700 dark:bg-navy-950/50 dark:text-navy-100">
        “{run.inputText}”
      </blockquote>
      <ol className="mt-5 space-y-3">
        {run.steps.map((step, index) => (
          <li key={step.id} className="relative pl-9">
            {index < run.steps.length - 1 && (
              <span className="absolute left-[13px] top-7 h-[calc(100%+0.75rem)] w-px bg-navy-100 dark:bg-white/10" />
            )}
            <span className="absolute left-0 top-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy-50 dark:bg-navy-800">
              {step.status === 'not_applicable' ? (
                <CircleDashed className="h-4 w-4 text-navy-400" />
              ) : (
                <CircleCheck className="h-4 w-4 text-emerald-500" />
              )}
            </span>
            <StepCard step={step} />
          </li>
        ))}
      </ol>
    </Card>
  );
}

function StepCard({ step }: { step: AgentStep }) {
  return (
    <div className="rounded-xl border border-navy-100 p-4 dark:border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-navy-900 dark:text-white">{step.name}</h3>
        <StatusBadge status={step.status} />
      </div>
      <p className="mt-1 text-xs leading-relaxed text-navy-500 dark:text-navy-200/70">
        {step.summary}
      </p>
      <ul className="mt-2 space-y-1">
        {step.details.map((detail, index) => (
          <li key={index} className="text-xs leading-relaxed text-navy-600 dark:text-navy-300">
            {detail}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusBadge({ status }: { status: AgentStatus }) {
  const content: Record<AgentStatus, { label: string; tone: 'blue' | 'gold' | 'red' | 'green' | 'gray' }> = {
    completed: { label: 'Completed', tone: 'green' },
    needs_review: { label: 'Needs review', tone: 'gold' },
    no_conflict_found: { label: 'No conflict found', tone: 'blue' },
    conflict_detected: { label: 'Conflict detected', tone: 'red' },
    not_applicable: { label: 'Not applicable', tone: 'gray' },
  };
  const value = content[status];
  return <Badge tone={value.tone}>{value.label}</Badge>;
}

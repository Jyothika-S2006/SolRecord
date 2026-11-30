import { detectContradictions, type Contradiction } from './contradiction';
import { extractUpdate, type ExtractedUpdate, type Profile, type RentalRecord } from './extraction';
import { formatDate, formatINR } from './format';

export type AgentStatus =
  | 'completed'
  | 'needs_review'
  | 'no_conflict_found'
  | 'conflict_detected'
  | 'not_applicable';

export interface AgentStep {
  id: string;
  name: string;
  kind: 'rule-based';
  status: AgentStatus;
  summary: string;
  details: string[];
}

export interface AgentRun {
  inputText: string;
  runAt: string;
  amountType: RentalRecord['amount_type'];
  extracted: ExtractedUpdate;
  contradictions: Contradiction[];
  steps: AgentStep[];
}

export const AGENT_ROLES = [
  {
    name: 'Orchestrator Agent',
    role: 'Routes the update through the local analysis workflow.',
    engine: 'Rule-based prototype',
  },
  {
    name: 'Evidence Agent',
    role: 'Structures the draft record for tenant review.',
    engine: 'Deterministic module',
  },
  {
    name: 'Commitment Tracker Agent',
    role: 'Identifies promises, refund dates and their tracked status.',
    engine: 'Deterministic module',
  },
  {
    name: 'Contradiction Detection Agent',
    role: 'Compares deduction amounts with earlier tenant-entered records.',
    engine: 'Deterministic module',
  },
  {
    name: 'Dispute Preparation Agent',
    role: 'Builds a neutral, factual summary from the rental record.',
    engine: 'Deterministic module',
  },
  {
    name: 'Communication Assistant',
    role: 'Drafts a polite clarification message; it never sends messages.',
    engine: 'Rule-based optional module',
  },
] as const;

export function runAgentWorkflow(
  text: string,
  records: RentalRecord[],
  profile: Profile
): AgentRun {
  const extracted = extractUpdate({ text });
  const amountType = getAmountType(text, extracted);
  const contradictions = detectContradictions(records, extracted);
  const latestDeduction = [...records]
    .filter((record) => record.deduction !== null)
    .sort((a, b) => (b.event_date || '').localeCompare(a.event_date || ''))[0];

  const evidenceDetails = [
    `Event type: ${amountType}`,
    `Amount: ${extracted.amount !== null ? formatINR(extracted.amount) : 'Not identified'}`,
    `Deduction: ${extracted.deduction !== null ? formatINR(extracted.deduction) : 'Not identified'}`,
    `Event date: ${formatDate(extracted.date)}`,
    `Reason: ${extracted.reason || 'Not identified'}`,
  ];

  const commitmentDetails = extracted.is_commitment
    ? [
        `Commitment: ${extracted.commitment || 'Reported commitment identified in the update.'}`,
        `Promised refund date: ${formatDate(extracted.promised_refund_date)}`,
        'Initial status: Pending tenant confirmation.',
      ]
    : ['No explicit promise or refund commitment was identified.'];

  const conflictDetails =
    contradictions.length > 0
      ? contradictions.map(
          (conflict) =>
            `${conflict.topic}: ${formatINR(conflict.earlierAmount)} on ${formatDate(
              conflict.earlier.event_date
            )} → ${formatINR(conflict.laterAmount)} in this update.`
        )
      : ['No differing amount for the same recorded reason was found.'];

  const proposedDeduction =
    extracted.deduction !== null
      ? formatINR(extracted.deduction)
      : latestDeduction
        ? formatINR(latestDeduction.deduction!)
        : 'No deduction recorded';

  const disputeDetails = [
    `Security deposit recorded: ${
      profile.deposit_total !== null ? formatINR(profile.deposit_total) : 'Not recorded'
    }.`,
    `Expected refund: ${
      profile.expected_refund !== null ? formatINR(profile.expected_refund) : 'Not recorded'
    }.`,
    `Latest proposed deduction: ${proposedDeduction}.`,
    `Rental history contains ${records.length} confirmed record${records.length === 1 ? '' : 's'}; this update still needs tenant review.`,
    'This summary reflects tenant-entered information and is not independently verified or legal advice.',
  ];

  const communicationDraft =
    contradictions.length > 0
      ? buildClarificationMessage(contradictions[0])
      : 'No clarification message is suggested for this update.';

  const steps: AgentStep[] = [
    {
      id: 'orchestrator',
      name: AGENT_ROLES[0].name,
      kind: 'rule-based',
      status: 'completed',
      summary: 'Coordinated the local analysis modules. No Gemini or other model API was called.',
      details: [`Update received (${text.trim().length} characters).`, 'Analysis ran locally using deterministic rules.'],
    },
    {
      id: 'evidence',
      name: AGENT_ROLES[1].name,
      kind: 'rule-based',
      status: 'needs_review',
      summary: 'Structured a draft record. Nothing has been saved.',
      details: evidenceDetails,
    },
    {
      id: 'commitments',
      name: AGENT_ROLES[2].name,
      kind: 'rule-based',
      status: extracted.is_commitment ? 'needs_review' : 'not_applicable',
      summary: extracted.is_commitment
        ? 'A reported commitment is ready for tenant review.'
        : 'No commitment detected.',
      details: commitmentDetails,
    },
    {
      id: 'contradictions',
      name: AGENT_ROLES[3].name,
      kind: 'rule-based',
      status: contradictions.length > 0 ? 'conflict_detected' : 'no_conflict_found',
      summary:
        contradictions.length > 0
          ? `${contradictions.length} conflicting recorded amount${contradictions.length === 1 ? '' : 's'} found.`
          : 'No conflict found.',
      details: conflictDetails,
    },
    {
      id: 'dispute-preparation',
      name: AGENT_ROLES[4].name,
      kind: 'rule-based',
      status: 'completed',
      summary: 'Prepared a factual draft summary from tenant-entered records.',
      details: disputeDetails,
    },
    {
      id: 'communication',
      name: AGENT_ROLES[5].name,
      kind: 'rule-based',
      status: contradictions.length > 0 ? 'completed' : 'not_applicable',
      summary:
        contradictions.length > 0
          ? 'Drafted a neutral clarification message. It has not been sent.'
          : 'No message is needed based on this update.',
      details: [communicationDraft],
    },
  ];

  return {
    inputText: text.trim(),
    runAt: new Date().toISOString(),
    amountType,
    extracted,
    contradictions,
    steps,
  };
}

function getAmountType(
  text: string,
  extracted: ExtractedUpdate
): RentalRecord['amount_type'] {
  if (extracted.deduction !== null) return 'deduction';
  if (/deposit|paid/i.test(text) && extracted.amount !== null) return 'deposit';
  if (/refund/i.test(text)) return 'refund';
  if (extracted.is_commitment) return 'commitment';
  return 'other';
}

function buildClarificationMessage(conflict: Contradiction): string {
  return `Hello, could you please share an itemised breakdown of the ${
    conflict.topic.toLowerCase()
  } deduction? My notes record ${formatINR(conflict.earlierAmount)} on ${formatDate(
    conflict.earlier.event_date
  )} and ${formatINR(conflict.laterAmount)} in the latest update. Please also confirm the expected refund amount and date. Thank you.`;
}

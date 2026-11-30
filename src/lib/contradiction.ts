import type { RentalRecord } from './extraction';

export interface Contradiction {
  topic: string;
  earlier: RentalRecord;
  earlierAmount: number;
  laterAmount: number;
  changePercent: number;
}

const TOPIC_REASONS = ['painting', 'cleaning', 'repair', 'maintenance', 'damage'];

function topicKey(reason: string | null): string {
  const r = (reason || '').toLowerCase();
  for (const t of TOPIC_REASONS) {
    if (r.includes(t)) return t;
  }
  return r.trim() || 'general';
}

/**
 * Compare a candidate record against prior records and surface conflicting
 * amounts for the same topic. Neutral wording only — no claim about who is
 * right or whether anything was proven.
 */
export function detectContradictions(
  previous: RentalRecord[],
  candidate: { deduction: number | null; reason: string | null }
): Contradiction[] {
  if (candidate.deduction == null) return [];

  const candidateTopic = topicKey(candidate.reason);
  const candidateIsKnown = TOPIC_REASONS.some((t) => candidateTopic.includes(t));
  const out: Contradiction[] = [];

  for (const rec of previous) {
    if (rec.deduction == null) continue;
    const recTopic = topicKey(rec.reason);
    const topicsOverlap = candidateIsKnown
      ? recTopic === 'general' ||
        recTopic === candidateTopic ||
        recTopic.includes(candidateTopic) ||
        candidateTopic.includes(recTopic)
      : recTopic === 'general';
    if (!topicsOverlap) continue;
    if (rec.deduction === candidate.deduction) continue;

    out.push({
      topic: candidate.reason || 'Deduction',
      earlier: rec,
      earlierAmount: rec.deduction,
      laterAmount: candidate.deduction,
      changePercent: Math.round(((candidate.deduction - rec.deduction) / rec.deduction) * 100),
    });
  }

  // Most recent conflicting record first.
  return out
    .sort((a, b) => (b.earlier.event_date || '').localeCompare(a.earlier.event_date || ''))
    .slice(0, 3);
}

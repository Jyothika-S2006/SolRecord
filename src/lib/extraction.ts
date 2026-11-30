export interface RentalRecord {
  id: string;
  user_id: string;
  raw_text: string;
  amount: number | null;
  amount_type: 'deposit' | 'refund' | 'deduction' | 'commitment' | 'other';
  event_date: string | null;
  reason: string | null;
  deduction: number | null;
  is_commitment: boolean;
  summary: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string | null;
  property_name: string | null;
  landlord_name: string | null;
  deposit_total: number | null;
  expected_refund: number | null;
  refund_deadline: string | null;
  status: 'active' | 'moving_out' | 'closed';
  is_demo: boolean;
}

export interface ExtractedUpdate {
  amount: number | null;
  date: string | null;
  deduction: number | null;
  reason: string | null;
  is_commitment: boolean;
}

/** Regexes shared by extraction and contradiction reasoning. */
const AMOUNT_RE = /(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)|([0-9][0-9,]*(?:\.[0-9]{1,2})?\s*(?:rs|inr|rupees))/gi;
const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december',
];

const DEDUCTION_WORDS = /deduct|deduction|cut|charge|withhold|adjust/i;
const PROMISE_WORDS = /promis|agree|committed|commit|assur|said (?:he|she|they) (?:will|would)|will (?:return|give|pay)|going to return/i;

function toNumber(raw: string): number {
  return Number(raw.replace(/,/g, ''));
}

export function extractAmounts(text: string): number[] {
  const out: number[] = [];
  let m: RegExpExecArray | null;
  AMOUNT_RE.lastIndex = 0;
  while ((m = AMOUNT_RE.exec(text)) !== null) {
    const raw = m[1] || m[2];
    if (raw) out.push(toNumber(raw));
  }
  return out;
}

/** Extract a date like "December 5th", "5 Dec 2026", "Dec 5" or ISO yyyy-mm-dd. Returns yyyy-mm-dd. */
export function extractDate(text: string, now = new Date()): string | null {
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return iso[0];

  const monthDay = text.match(
    /\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/
  );
  if (monthDay) {
    const month = MONTHS.findIndex((mo) => mo.startsWith(monthDay[1].toLowerCase()));
    if (month >= 0) {
      const day = Number(monthDay[2]);
      const year = monthDay[3] ? Number(monthDay[3]) : now.getFullYear();
      return fmt(year, month, day, now);
    }
  }

  const dayMonth = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})(?:,?\s+(\d{4}))?\b/
  );
  if (dayMonth) {
    const month = MONTHS.findIndex((mo) => mo.startsWith(dayMonth[2].toLowerCase()));
    if (month >= 0) {
      const day = Number(dayMonth[1]);
      const year = dayMonth[3] ? Number(dayMonth[3]) : now.getFullYear();
      return fmt(year, month, day, now);
    }
  }
  return null;
}

function fmt(year: number, month: number, day: number, now: Date): string {
  // A month/day without a year that is already far past likely means next year.
  let y = year;
  const candidate = new Date(Date.UTC(y, month, day));
  if (!monthDayHadYear && candidate.getTime() < now.getTime() - 180 * 24 * 3600 * 1000) {
    y += 1;
  }
  return `${y}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

let monthDayHadYear = false;

export interface ExtractInput {
  text: string;
  now?: Date;
}

export function extractUpdate({ text, now = new Date() }: ExtractInput): ExtractedUpdate {
  monthDayHadYear = false;
  const monthDay = text.match(/\b[A-Za-z]{3,9}\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/);
  monthDayHadYear = Boolean(monthDay && monthDay[1]);

  const amounts = extractAmounts(text);
  const isDeduction = DEDUCTION_WORDS.test(text);
  const isCommitment = PROMISE_WORDS.test(text);

  let amount: number | null = null;
  let deduction: number | null = null;
  if (isDeduction && amounts.length > 0) {
    deduction = amounts[amounts.length - 1];
    if (amounts.length > 1) amount = amounts[0];
  } else if (amounts.length > 0) {
    amount = amounts[amounts.length - 1];
  }

  return {
    amount,
    date: extractDate(text, now),
    deduction,
    reason: extractReason(text),
    is_commitment: isCommitment,
  };
}

export function extractReason(text: string): string | null {
  const known = text.match(
    /\b(painting|repainting|whitewash(?:ing)?|cleaning|deep cleaning|repair(?:s|ing)?|maintenance|damages?|water(?:ing)? (?:bill|charges)|electricity|unpaid rent|broken|carpet|chimney|kitchen)\b/i
  );
  if (known) return titleCase(known[1]);
  if (DEDUCTION_WORDS.test(text)) {
    const forPart = text.match(/for\s+([a-z][a-z\s]{2,30})/i);
    if (forPart) return titleCase(forPart[1].trim());
  }
  return null;
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

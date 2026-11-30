import { PGlite } from '@electric-sql/pglite';
import type { CommitmentStatus, Profile, RentalRecord } from './extraction';
import type { NewRecord } from './api';

/**
 * Local fallback backend: a real Postgres (PGlite) persisted in the browser.
 * Used only when hosted Supabase credentials are not configured, so a fresh
 * clone or offline demo still works without any .env or internet access.
 */

export const DEMO_EMAIL = 'demo@solrecord.app';
export const DEMO_PASSWORD = 'demo1234';
const DEMO_UID = '11111111-1111-1111-1111-111111111111';
const SESSION_KEY = 'solrecord-local-session';

let db: PGlite | null = null;

export async function getDb(): Promise<PGlite> {
  if (db) return db;
  db = new PGlite('idb://solrecord-db');
  await db.exec(`
    CREATE TABLE IF NOT EXISTS local_users (
      id uuid PRIMARY KEY,
      email text UNIQUE NOT NULL,
      password_hash text NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profiles (
      id uuid PRIMARY KEY,
      full_name text,
      property_name text,
      landlord_name text,
      deposit_total numeric(12,2),
      expected_refund numeric(12,2),
      refund_deadline date,
      status text NOT NULL DEFAULT 'active',
      is_demo boolean NOT NULL DEFAULT false
    );
    CREATE TABLE IF NOT EXISTS rental_records (
      id uuid PRIMARY KEY,
      user_id uuid NOT NULL,
      raw_text text NOT NULL,
      amount numeric(12,2),
      amount_type text NOT NULL DEFAULT 'other',
      event_date date,
      reason text,
      deduction numeric(12,2),
      is_commitment boolean NOT NULL DEFAULT false,
      commitment_text text,
      promised_refund_date date,
      commitment_status text NOT NULL DEFAULT 'pending',
      summary text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE rental_records ADD COLUMN IF NOT EXISTS commitment_text text;
    ALTER TABLE rental_records ADD COLUMN IF NOT EXISTS promised_refund_date date;
    ALTER TABLE rental_records ADD COLUMN IF NOT EXISTS commitment_status text NOT NULL DEFAULT 'pending';
  `);
  await seedDemo();
  return db;
}

async function seedDemo(): Promise<void> {
  const d = await getDb();
  const existing = await d.query<{ n: string }>(
    `SELECT 'x' AS n FROM profiles WHERE id = $1`,
    [DEMO_UID]
  );
  if (existing.rows.length > 0) {
    await d.query(
      `UPDATE rental_records
       SET commitment_text = 'Landlord verbally agreed to return the deposit by December 5, 2026.',
           promised_refund_date = '2026-12-05'
       WHERE id = '22222222-0000-0000-0000-000000000002'`
    );
    return;
  }

  await d.query(
    `INSERT INTO local_users (id, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (id) DO NOTHING`,
    [DEMO_UID, DEMO_EMAIL, await hashPassword(DEMO_PASSWORD)]
  );
  await d.query(
    `INSERT INTO profiles (id, full_name, property_name, landlord_name, deposit_total, expected_refund, refund_deadline, status, is_demo)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'moving_out', true)
     ON CONFLICT (id) DO NOTHING`,
    [DEMO_UID, 'Demo Tenant (Sample)', '1BHK Apartment, Indiranagar, Bengaluru', 'R. Sharma', 40000, 32000, '2026-12-05']
  );
  await d.query(
    `INSERT INTO rental_records (id, user_id, raw_text, amount, amount_type, event_date, reason, deduction, is_commitment, summary, created_at) VALUES
     ('22222222-0000-0000-0000-000000000001', $1, 'Paid ₹40,000 security deposit to landlord R. Sharma for the 1BHK in Indiranagar, Bengaluru.', 40000, 'deposit', '2026-06-01', NULL, NULL, false, 'Demo record — paid the ₹40,000 security deposit.', '2026-06-01T10:00:00Z'),
     ('22222222-0000-0000-0000-000000000002', $1, 'Landlord verbally agreed to return the full security deposit by December 5th.', 40000, 'commitment', '2026-09-14', NULL, NULL, true, 'Demo record — landlord verbally agreed to return the full deposit by December 5th.', '2026-09-14T10:00:00Z'),
     ('22222222-0000-0000-0000-000000000003', $1, 'Landlord now says ₹3,000 will be deducted for painting the apartment.', NULL, 'deduction', '2026-10-20', 'Painting', 3000, false, 'Demo record — landlord proposed a ₹3,000 painting deduction.', '2026-10-20T10:00:00Z'),
     ('22222222-0000-0000-0000-000000000004', $1, 'Received a message saying painting charges will be ₹5,000 instead.', NULL, 'deduction', '2026-11-12', 'Painting', 5000, false, 'Demo record — painting deduction mentioned as ₹5,000.', '2026-11-12T10:00:00Z'),
     ('22222222-0000-0000-0000-000000000005', $1, 'Latest update: landlord claims total deductions of ₹8,000 for painting and cleaning.', NULL, 'deduction', '2026-11-25', 'Painting and cleaning', 8000, false, 'Demo record — landlord now claims ₹8,000 in total deductions.', '2026-11-25T10:00:00Z')
     ON CONFLICT (id) DO NOTHING`,
    [DEMO_UID]
  );
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`solrecord::${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxx-xxxx-xxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16)
  );
}

function currentUserId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

function normalizeDate(value: string | Date | null): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value;
}

function normalizeTimestamp(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : value;
}

export const localAuth = {
  async signUp(email: string, password: string): Promise<void> {
    const d = await getDb();
    const clean = email.trim().toLowerCase();
    const exists = await d.query(`SELECT 'x' FROM local_users WHERE email = $1`, [clean]);
    if (exists.rows.length > 0) throw new Error('An account with this email already exists. Try signing in.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');
    const uid = newId();
    await d.query(`INSERT INTO local_users (id, email, password_hash) VALUES ($1, $2, $3)`, [
      uid,
      clean,
      await hashPassword(password),
    ]);
    await d.query(`INSERT INTO profiles (id, full_name, property_name, landlord_name, status, is_demo) VALUES ($1, $2, NULL, NULL, 'active', false)`, [
      uid,
      clean.split('@')[0],
    ]);
    localStorage.setItem(SESSION_KEY, uid);
  },

  async signIn(email: string, password: string): Promise<void> {
    const d = await getDb();
    const res = await d.query<{ id: string; password_hash: string }>(
      `SELECT id, password_hash FROM local_users WHERE email = $1`,
      [email.trim().toLowerCase()]
    );
    const row = res.rows[0];
    if (!row || row.password_hash !== (await hashPassword(password))) {
      throw new Error('Wrong email or password. Please try again.');
    }
    localStorage.setItem(SESSION_KEY, row.id);
  },

  async signInDemo(): Promise<void> {
    const d = await getDb();
    await seedDemo();
    const res = await d.query<{ id: string }>(`SELECT id FROM local_users WHERE email = $1`, [
      DEMO_EMAIL,
    ]);
    if (res.rows[0]) {
      localStorage.setItem(SESSION_KEY, res.rows[0].id);
    }
  },

  signOut(): void {
    localStorage.removeItem(SESSION_KEY);
  },

  isSignedIn(): boolean {
    return currentUserId() !== null;
  },
};

export const localApi = {
  async getProfile(): Promise<Profile | null> {
    const uid = currentUserId();
    if (!uid) return null;
    const d = await getDb();
    const res = await d.query<
      Omit<Profile, 'deposit_total' | 'expected_refund' | 'refund_deadline'> & {
        deposit_total: string | null;
        expected_refund: string | null;
        refund_deadline: string | Date | null;
      }
    >(
      `SELECT * FROM profiles WHERE id = $1`,
      [uid]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      ...row,
      deposit_total: row.deposit_total != null ? Number(row.deposit_total) : null,
      expected_refund: row.expected_refund != null ? Number(row.expected_refund) : null,
      refund_deadline: normalizeDate(row.refund_deadline),
    };
  },

  async updateProfile(patch: Partial<Profile>): Promise<void> {
    const uid = currentUserId();
    if (!uid) return;
    const d = await getDb();
    await d.query(
      `UPDATE profiles SET full_name = COALESCE($2, full_name), property_name = COALESCE($3, property_name),
       landlord_name = COALESCE($4, landlord_name), deposit_total = COALESCE($5, deposit_total),
       expected_refund = COALESCE($6, expected_refund), refund_deadline = COALESCE($7, refund_deadline),
       status = COALESCE($8, status) WHERE id = $1`,
      [
        uid,
        patch.full_name ?? null,
        patch.property_name ?? null,
        patch.landlord_name ?? null,
        patch.deposit_total ?? null,
        patch.expected_refund ?? null,
        patch.refund_deadline ?? null,
        patch.status ?? null,
      ]
    );
  },

  async getRecords(): Promise<RentalRecord[]> {
    const uid = currentUserId();
    if (!uid) return [];
    const d = await getDb();
    const res = await d.query<
      Omit<RentalRecord, 'amount' | 'deduction' | 'event_date' | 'promised_refund_date' | 'created_at'> & {
        amount: string | null;
        deduction: string | null;
        event_date: string | Date | null;
        promised_refund_date: string | Date | null;
        created_at: string | Date;
      }
    >(
      `SELECT * FROM rental_records WHERE user_id = $1
       ORDER BY event_date ASC NULLS LAST, created_at ASC`,
      [uid]
    );
    return res.rows.map((r) => ({
      ...r,
      amount: r.amount != null ? Number(r.amount) : null,
      deduction: r.deduction != null ? Number(r.deduction) : null,
      event_date: normalizeDate(r.event_date),
      promised_refund_date: normalizeDate(r.promised_refund_date),
      created_at: normalizeTimestamp(r.created_at),
    }));
  },

  async createRecord(input: NewRecord): Promise<RentalRecord> {
    const uid = currentUserId();
    if (!uid) throw new Error('Not signed in.');
    const d = await getDb();
    const id = newId();
    await d.query(
      `INSERT INTO rental_records (id, user_id, raw_text, amount, amount_type, event_date, reason, deduction, is_commitment, commitment_text, promised_refund_date, commitment_status, summary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        id,
        uid,
        input.raw_text,
        input.amount,
        input.amount_type,
        input.event_date,
        input.reason,
        input.deduction,
        input.is_commitment,
        input.commitment_text,
        input.promised_refund_date,
        input.commitment_status,
        input.summary,
      ]
    );
    const res = await d.query<
      Omit<RentalRecord, 'amount' | 'deduction' | 'event_date' | 'promised_refund_date' | 'created_at'> & {
        amount: string | null;
        deduction: string | null;
        event_date: string | Date | null;
        promised_refund_date: string | Date | null;
        created_at: string | Date;
      }
    >(
      `SELECT * FROM rental_records WHERE id = $1`,
      [id]
    );
    const r = res.rows[0];
    return {
      ...r,
      amount: r.amount != null ? Number(r.amount) : null,
      deduction: r.deduction != null ? Number(r.deduction) : null,
      event_date: normalizeDate(r.event_date),
      promised_refund_date: normalizeDate(r.promised_refund_date),
      created_at: normalizeTimestamp(r.created_at),
    };
  },

  async updateCommitmentStatus(id: string, status: CommitmentStatus): Promise<void> {
    const uid = currentUserId();
    if (!uid) throw new Error('Not signed in.');
    const d = await getDb();
    await d.query(
      `UPDATE rental_records SET commitment_status = $1 WHERE id = $2 AND user_id = $3 AND is_commitment = true`,
      [status, id, uid]
    );
  },

  async deleteRecord(id: string): Promise<void> {
    const uid = currentUserId();
    if (!uid) return;
    const d = await getDb();
    await d.query(`DELETE FROM rental_records WHERE id = $1 AND user_id = $2`, [id, uid]);
  },
};

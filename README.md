# SolRecord

**Your deposit story, on the record.**

SolRecord is a voice-first security deposit tracking and dispute-preparation
companion for Indian tenants — students in PGs and hostels, working
professionals in apartments, shared-flat residents, and migrants renting in
unfamiliar cities.

Tenants forget verbal agreements, lose track of promised refunds, and struggle
to remember changing deduction figures when landlords return security deposits.
SolRecord lets you dictate (or type) a rental update the moment it happens,
automatically pulls out the amount, date, deduction, reason and any promise —
and warns you the moment a deduction figure contradicts an earlier record.

> SolRecord keeps a personal record. It does **not** decide who is right, and
> records are not legal evidence — they reflect information entered by the
> tenant and are not independently verified.

---

## Features

- **Dashboard** — security deposit, expected refund, proposed deductions, a live
  refund-deadline countdown, recent rental updates, and a one-tap action to
  record a new update.
- **Voice-first capture** — click into the record box and dictate through your
  installed Wispr Flow application; manual typing works identically. SolRecord
  does not integrate with Wispr Flow's API — it simply gives you a focused
  text field that Wispr Flow can dictate into.
- **Smart extraction** — amount, date, deduction, reason and
  commitment/promise are extracted from your words and shown in an editable
  confirmation form. **Nothing is saved automatically** — you review and
  confirm every field. If extraction misses something, you fix it by hand.
- **Contradiction detection** — when a new confirmed record reports a
  deduction for the same reason at a different amount (say painting at ₹3,000,
  then ₹5,000, then ₹8,000), SolRecord shows a neutral
  "Conflicting recorded amounts" warning with the earlier and later records,
  dates and amounts side by side.
- **Agent activity preview** — a visible local workflow runs the Orchestrator,
  Evidence, Commitment Tracker, Contradiction Detection and Dispute Preparation
  modules, plus an optional Communication Assistant. These are deterministic
  rule-based modules, not independent LLM calls. Gemini-powered orchestration
  is a planned add-on and is not connected in this prototype.
- **Timeline & report** — a clean chronological timeline of confirmed records,
  plus a downloadable rental record report containing dates, amounts,
  commitments, deductions and a clear disclaimer.
- **Demo tenant account** — one clearly visible "Try Demo Tenant" button signs
  you into a pre-filled sample account (labelled DEMO / sample data) with a
  realistic Bengaluru 1BHK tenancy: ₹40,000 deposit, ₹32,000 expected refund,
  ₹8,000 in proposed deductions, a December 5 2026 refund deadline, and five
  chronological records showing the deduction drifting from ₹3,000 to ₹8,000.

## Design

Deep navy and dark blue, light blue surfaces, subtle gold accents, rounded
cards, refined spacing, restrained transitions. Full dark and light themes.
Responsive for laptop and mobile.

## Quick start (local, no keys needed)

```bash
npm install
npm run dev
```

Open http://localhost:5173 and click **Try Demo Tenant**.

Without any configuration the app runs in **local mode**: data is stored in a
real Postgres database (via PGlite) persisted inside your browser. Records
survive refreshes, but they live on that device only.

The **Try Demo Tenant** button always opens the isolated browser-local sample
account, even when hosted Supabase credentials are configured. This keeps demo
records separate from hosted user accounts and does not depend on seeding a
shared hosted demo login.

## Optional: hosted database (Supabase)

To sync records across devices, create a free Supabase project and copy
`.env.example` to `.env`:

```bash
cp .env.example .env
# then fill in:
# VITE_SUPABASE_URL=https://<your-project>.supabase.co
# VITE_SUPABASE_ANON_KEY=<your anon key>
```

Run the SQL from `supabase/migrations/` in the Supabase SQL editor (all
migration files, in filename order). They create the tables, row-level
security (each user can only see their own records), and the demo tenant
account with its sample records.

Then restart `npm run dev`. The header shows which mode you are in: hosted
Supabase, or local browser storage.

> **Honesty note:** SolRecord is not a fully self-contained offline product
> when running in hosted mode — the hosted Supabase database requires internet
> access. In local mode (no `.env`) it is fully self-contained offline.

## Docker

```bash
docker compose up --build
```

Then open **http://localhost:5173**.

- The container serves the production build on port **80** inside the
  container, mapped to **5173** on your machine.
- Works with **no `.env` file**: the app starts in local mode and shows the
  main screen immediately, with the demo account and all features available.
- To run with the hosted database instead, create a `.env` before building.
  Compose passes the public Supabase URL and anon key as build arguments; `.env`
  itself is excluded from the Docker build context. Never use a service-role key
  in this frontend app.

## Demo tenant account

| Field    | Value               |
| -------- | ------------------- |
| Email    | demo@solrecord.app  |
| Password | demo1234            |

Use the **Try Demo Tenant** button (or the credentials above). Everything in
this account is sample data and is labelled as such in the UI. Demo data never
touches real user accounts — each account's records are isolated.

Open the **Agents** tab and choose **Try demo scenario** to load a sample
update, then select **Run agent workflow**. The activity trace shows the local
rule-based outputs. No LLM API key is required or used; a Gemini integration
remains a future add-on.

## Tech

React + TypeScript + Vite, Tailwind CSS, Lucide icons, Supabase (hosted mode)
or PGlite (local mode). The current agent workflow is local rule-based logic;
no paid APIs are called.

## Repository layout

```
├── Dockerfile / docker-compose.yml / nginx.conf   one-command Docker run
├── .env.example                                    optional hosted DB config
├── supabase/migrations/                            schema + demo seed SQL
└── src/
    ├── components/                                 UI screens
    └── lib/                                        data layer, extraction,
                                                    contradictions, report
```

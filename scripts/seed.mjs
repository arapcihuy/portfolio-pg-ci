#!/usr/bin/env node
// Deterministic seed data. Idempotent via UNIQUE (company, role).
import pg from "pg";

const { Client } = pg;

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:55432/portfolio";

const rows = [
  ["SiapPsikotes", "Fullstack Engineer", "interview", "2026-11-18", "Next.js + PostgreSQL take-home reviewed."],
  ["Nusantara Cloud", "QA Automation Engineer", "screening", "2026-11-24", "Recruiter screen scheduled, Playwright focus."],
  ["Astra Digital", "Security Support Engineer", "applied", "2026-12-02", "Referred by alumni, awaiting triage."],
  ["Kopi Kode", "Frontend Developer", "rejected", "2026-11-05", "Role closed after final round."],
  ["Sagara Labs", "Backend Engineer", "offer", "2026-11-12", "Offer received, evaluating compensation."],
];

const client = new Client({ connectionString: databaseUrl });
await client.connect();

try {
  for (const [company, role, status, appliedAt, notes] of rows) {
    await client.query(
      `INSERT INTO applications (company, role, status, applied_at, notes)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (company, role) DO NOTHING`,
      [company, role, status, appliedAt, notes],
    );
  }
  const { rows: countRows } = await client.query("SELECT count(*)::int AS count FROM applications");
  console.log(`[seed] done — applications in database: ${countRows[0].count}`);
} finally {
  await client.end();
}

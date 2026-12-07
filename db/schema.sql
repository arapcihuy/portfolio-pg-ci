-- Application Tracker schema (PostgreSQL 16)
-- Idempotent: safe to run on every migrate.

CREATE TABLE IF NOT EXISTS applications (
  id          SERIAL PRIMARY KEY,
  company     TEXT NOT NULL CHECK (char_length(company) BETWEEN 1 AND 120),
  role        TEXT NOT NULL CHECK (char_length(role) BETWEEN 1 AND 120),
  status      TEXT NOT NULL DEFAULT 'applied'
              CHECK (status IN ('applied', 'screening', 'interview', 'offer', 'rejected')),
  applied_at  DATE NOT NULL DEFAULT CURRENT_DATE,
  notes       TEXT CHECK (notes IS NULL OR char_length(notes) <= 1000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT applications_company_role_key UNIQUE (company, role)
);

CREATE INDEX IF NOT EXISTS applications_status_idx ON applications (status);
CREATE INDEX IF NOT EXISTS applications_created_at_idx ON applications (created_at DESC);

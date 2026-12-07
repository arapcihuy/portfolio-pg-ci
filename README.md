# portfolio-pg-ci — Application Tracker

[![CI](https://github.com/arapcihuy/portfolio-pg-ci/actions/workflows/ci.yml/badge.svg)](https://github.com/arapcihuy/portfolio-pg-ci/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-black)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-336791)
![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33)

Fullstack job-application tracker: **Next.js 15 (App Router) + TypeScript + PostgreSQL 16 + `pg` + Zod**, with a **Playwright** E2E suite that runs against a real Postgres in **GitHub Actions**.

Server-rendered list, API routes for CRUD, Zod-validated input, 100% parameterized SQL, deterministic E2E tests, and CI that provisions `postgres:16`, migrates, seeds, builds, starts, waits for health, and runs the browser suite.

![Application Tracker UI](docs/screenshot.png)

---

## Architecture

```
┌──────────────────────────── Browser ────────────────────────────┐
│  Server-rendered page (RSC)          Client islands             │
│  app/page.tsx  ──reads──► lib/applications.ts                   │
│      │                        │            ApplicationForm      │
│      │                        │            ApplicationRow       │
│      ▼                        ▼                   │             │
│   HTML + stats            pg Pool                 │ fetch()       │
└───────────────────────────────────────────────────┼─────────────┘
                                                    ▼
                                     Next.js Route Handlers
                            app/api/applications[/:id]/route.ts
                                     Zod validation
                                            │
                                            ▼ parameterized SQL
                                   PostgreSQL 16 (:55432)
```

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js 15.5 (App Router) | RSC page + client form/row components |
| Language | TypeScript (strict) | `tsc --noEmit` clean |
| DB | PostgreSQL 16 | Docker image `postgres:16`, host port **55432** |
| Driver | `pg` (node-postgres) | Shared pool, `$1..$n` parameters only |
| Validation | Zod 4 | Request bodies + status/date shape |
| E2E | Playwright 1.65 | Chromium, API + UI specs |
| CI | GitHub Actions | Postgres service, Node 22, report artifacts |

### Data model — `db/schema.sql`

```sql
applications(
  id         serial primary key,
  company    text not null check (char_length(company) between 1 and 120),
  role       text not null check (char_length(role) between 1 and 120),
  status     text not null default 'applied'
             check (status in ('applied','screening','interview','offer','rejected')),
  applied_at date not null default current_date,
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company, role)
)
```

## Features

- **List** applications, server-rendered, with per-status counters and filter links.
- **Create** from the form or `POST /api/applications` (Zod validated, 201 + row).
- **Update status / fields** via row control or `PATCH /api/applications/:id`.
- **Delete** via row button or `DELETE /api/applications/:id` (204).
- Guards: unknown status filter → 400, duplicate company+role → 409, missing row → 404, malformed id → 400.
- Health endpoint `GET /api/health` (`db: up|down`) used by Playwright `webServer` and CI `wait-on`.

## API

| Method | Path | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/applications?status=interview` | — | `200 {data, count}` | `400` invalid status |
| `POST` | `/api/applications` | `{company, role, status?, appliedAt?, notes?}` | `201 {data}` | `400`, `409` |
| `GET` | `/api/applications/:id` | — | `200 {data}` | `400`, `404` |
| `PATCH` | `/api/applications/:id` | any subset of the create fields | `200 {data}` | `400`, `404`, `409` |
| `DELETE` | `/api/applications/:id` | — | `204` | `400`, `404` |
| `GET` | `/api/health` | — | `200 {status:"ok",db:"up"}` | `503` |

`status` ∈ `applied | screening | interview | offer | rejected`; `appliedAt` is `YYYY-MM-DD`.

```bash
curl -s -X POST http://127.0.0.1:3100/api/applications \
  -H 'content-type: application/json' \
  -d '{"company":"Nusantara Cloud","role":"QA Automation Engineer","status":"screening"}'
```

## Run locally

Prereq: Node ≥ 20, npm, Docker.

```bash
# 1. Database (postgres:16 on host port 55432)
docker compose up -d

# 2. Env
cp .env.example .env.local

# 3. Install + prepare
npm ci
npm run db:migrate      # idempotent schema
npm run db:seed         # 5 demo applications

# 4. Dev
npm run dev             # http://127.0.0.1:3100
```

Production-style run & E2E:

```bash
npm run build
npm run start                  # http://127.0.0.1:3100
npm run screenshot             # docs/screenshot*.png (real browser)
npx playwright test            # 6 tests, API + UI
```

No compose plugin? Equivalent container:

```bash
docker run -d --name portfolio-pg-ci-db \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=portfolio \
  -p 55432:5432 postgres:16
```

`playwright.config.ts` reuses an already-running server, otherwise starts `npm run start` and waits on `/api/health`.

## Tests

```
tests/e2e/api.spec.ts   # create/read/update/delete, status filter, 400/404/409 paths
tests/e2e/ui.spec.ts    # form create, row status update, filter, delete, duplicate error
```

Tests are deterministic: they generate unique company names, clean up their own rows, and never depend on seeded IDs. `workers: 1` in CI.

## CI — `.github/workflows/ci.yml`

1. `postgres:16` service with health check, port `55432`.
2. Node 22 + `npm ci` (lockfile, cached).
3. `npx playwright install --with-deps chromium`.
4. `db:migrate` → `db:seed` → `npm run build`.
5. Start server in background, `wait-on /api/health` (90 s budget), run `npx playwright test` in the same step (background processes don't survive between steps).
6. Uploads `playwright-report/` + `test-results/` always; dumps `server.log` on failure.

## Project structure

```
app/
  page.tsx                        # server component: stats, filters, table
  api/applications/route.ts       # GET list / POST create
  api/applications/[id]/route.ts  # GET / PATCH / DELETE
  api/health/route.ts
components/ApplicationForm.tsx    # client form → POST
components/ApplicationRow.tsx     # client status update / delete
lib/db.ts                         # pg Pool (global singleton, DATE as string)
lib/applications.ts               # parameterized queries
lib/validation.ts                 # Zod schemas
db/schema.sql
scripts/{migrate,seed,screenshot}.mjs
tests/e2e/{api,ui}.spec.ts
.github/workflows/ci.yml
docker-compose.yml
playwright.config.ts
```

## Security notes

- Every query uses `$n` placeholders; no string interpolation of user input.
- Input constrained by Zod **and** DB `CHECK` constraints (length, enum, date).
- IDs validated as positive integers before touching SQL.
- Error responses never echo stack traces; details stay in server logs.
- `.env*` ignored; only `.env.example` is committed (local dev credentials only).

## Verification

`verification.log` in the repo root is the captured local run: `npm ci` → migrate → seed → build → start → `npx playwright test`, all exit code 0.

---

Built by [Rasyid Achmad Fauzi](https://arapcihuy.github.io/) — fullstack, QA automation, appsec.

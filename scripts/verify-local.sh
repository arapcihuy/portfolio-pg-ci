#!/usr/bin/env bash
# Full local verification: install -> migrate -> seed -> build -> start -> E2E.
# Requires Postgres reachable at DATABASE_URL (docker compose up -d).
set -uo pipefail

cd "$(dirname "$0")/.."
LOG="verification.log"
: > "$LOG"

FAILED=0
step() {
  local name="$1"; shift
  echo "" | tee -a "$LOG"
  echo "=== $name: $* ===" | tee -a "$LOG"
  "$@" >>"$LOG" 2>&1
  local code=$?
  echo "exit=$code" | tee -a "$LOG"
  if [ "$code" -ne 0 ]; then FAILED=1; fi
  return "$code"
}

step "env" bash -c 'test -f .env.local && grep -q DATABASE_URL .env.local && echo "DATABASE_URL present (value hidden)"'
step "docker" docker compose ps --format '{{.Name}} {{.Status}}'
step "npm ci" npm ci --no-audit --no-fund
step "migrate" npm run db:migrate
step "seed" npm run db:seed
step "build" npm run build

echo "" | tee -a "$LOG"
echo "=== start server ===" | tee -a "$LOG"
npm run start >>"$LOG" 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT

if npx wait-on http://127.0.0.1:3100/api/health -t 90000 >>"$LOG" 2>&1; then
  echo "exit=0 (health ready)" | tee -a "$LOG"
else
  echo "exit=1 (health timeout)" | tee -a "$LOG"
  FAILED=1
fi

step "playwright" npx playwright test --reporter=list
step "screenshot" node scripts/screenshot.mjs

echo "" | tee -a "$LOG"
echo "=== summary ===" | tee -a "$LOG"
if [ "$FAILED" -eq 0 ]; then
  echo "ALL GATES PASS" | tee -a "$LOG"
  exit 0
else
  echo "ONE OR MORE GATES FAILED — see $LOG" | tee -a "$LOG"
  exit 1
fi

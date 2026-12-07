import pg from "pg";

const { Pool, types } = pg;

// Keep DATE columns as "YYYY-MM-DD" strings instead of JS Date (timezone-safe UI/API).
types.setTypeParser(1082, (value: string) => value);

const connectionString =
  process.env.DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:55432/portfolio";

const globalForPg = globalThis as unknown as { __pgPool?: pg.Pool };

export const pool =
  globalForPg.__pgPool ??
  new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.__pgPool = pool;
}

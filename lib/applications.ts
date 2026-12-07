import { pool } from "./db";
import type { Application, Status } from "./types";
import type { CreateApplicationInput, UpdateApplicationInput } from "./validation";

const COLUMNS =
  "id, company, role, status, applied_at, notes, created_at, updated_at";

export async function listApplications(status?: Status): Promise<Application[]> {
  if (status) {
    const { rows } = await pool.query<Application>(
      `SELECT ${COLUMNS} FROM applications WHERE status = $1 ORDER BY created_at DESC, id DESC`,
      [status],
    );
    return rows;
  }
  const { rows } = await pool.query<Application>(
    `SELECT ${COLUMNS} FROM applications ORDER BY created_at DESC, id DESC`,
  );
  return rows;
}

export async function getApplication(id: number): Promise<Application | null> {
  const { rows } = await pool.query<Application>(
    `SELECT ${COLUMNS} FROM applications WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function createApplication(input: CreateApplicationInput): Promise<Application> {
  const { rows } = await pool.query<Application>(
    `INSERT INTO applications (company, role, status, applied_at, notes)
     VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE), $5)
     RETURNING ${COLUMNS}`,
    [input.company, input.role, input.status, input.appliedAt ?? null, input.notes ?? null],
  );
  return rows[0];
}

export async function updateApplication(
  id: number,
  input: UpdateApplicationInput,
): Promise<Application | null> {
  const set: string[] = [];
  const values: unknown[] = [];

  const push = (column: string, value: unknown) => {
    values.push(value);
    set.push(`${column} = $${values.length}`);
  };

  if (input.company !== undefined) push("company", input.company);
  if (input.role !== undefined) push("role", input.role);
  if (input.status !== undefined) push("status", input.status);
  if (input.appliedAt !== undefined) {
    values.push(input.appliedAt);
    set.push(`applied_at = $${values.length}::date`);
  }
  if (input.notes !== undefined) push("notes", input.notes);

  set.push("updated_at = now()");
  values.push(id);

  const { rows } = await pool.query<Application>(
    `UPDATE applications SET ${set.join(", ")} WHERE id = $${values.length} RETURNING ${COLUMNS}`,
    values,
  );
  return rows[0] ?? null;
}

export async function deleteApplication(id: number): Promise<boolean> {
  const result = await pool.query("DELETE FROM applications WHERE id = $1", [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function countByStatus(): Promise<Record<string, number>> {
  const { rows } = await pool.query<{ status: string; count: number }>(
    "SELECT status, count(*)::int AS count FROM applications GROUP BY status",
  );
  return Object.fromEntries(rows.map((row) => [row.status, row.count]));
}

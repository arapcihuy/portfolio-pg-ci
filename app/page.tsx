import Link from "next/link";
import { ApplicationForm } from "@/components/ApplicationForm";
import { ApplicationRow } from "@/components/ApplicationRow";
import { listApplications } from "@/lib/applications";
import { STATUSES, STATUS_LABELS, type Status } from "@/lib/types";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ status?: string }>;
};

const STATUS_ORDER: Status[] = [...STATUSES];

export default async function Home({ searchParams }: PageProps) {
  const { status: statusParam } = await searchParams;
  const activeStatus = STATUS_ORDER.includes(statusParam as Status)
    ? (statusParam as Status)
    : undefined;

  const applications = await listApplications();
  const visible = activeStatus
    ? applications.filter((application) => application.status === activeStatus)
    : applications;

  const counts = applications.reduce<Record<string, number>>((acc, application) => {
    acc[application.status] = (acc[application.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <main className="shell">
      <header className="hero">
        <div>
          <p className="eyebrow">portfolio-pg-ci</p>
          <h1>Application Tracker</h1>
          <p className="subtitle">
            Fullstack job-application pipeline: Next.js 15 App Router, PostgreSQL 16 with
            parameterized SQL, Zod validation, and a Playwright suite that runs in GitHub Actions.
          </p>
        </div>
        <div className="stack" aria-label="Tech stack">
          <span className="chip">Next.js 15</span>
          <span className="chip">TypeScript</span>
          <span className="chip">PostgreSQL 16</span>
          <span className="chip">node-postgres</span>
          <span className="chip">Zod</span>
          <span className="chip">Playwright</span>
          <span className="chip">GitHub Actions</span>
        </div>
      </header>

      <section className="stats" aria-label="Pipeline summary">
        <div className="stat">
          <div className="stat-value" data-testid="stat-total">
            {applications.length}
          </div>
          <div className="stat-label">Total</div>
        </div>
        {STATUS_ORDER.map((status) => (
          <div className="stat" key={status}>
            <div className="stat-value" data-testid={`stat-${status}`}>
              {counts[status] ?? 0}
            </div>
            <div className="stat-label">{STATUS_LABELS[status]}</div>
          </div>
        ))}
      </section>

      <ApplicationForm />

      <section className="panel">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>
            Pipeline <span className="muted">({visible.length} shown)</span>
          </h2>
          <nav className="filters" aria-label="Filter by status">
            <Link href="/" className={activeStatus ? "" : "active"} data-testid="filter-all">
              All
            </Link>
            {STATUS_ORDER.map((status) => (
              <Link
                key={status}
                href={`/?status=${status}`}
                className={activeStatus === status ? "active" : ""}
                data-testid={`filter-${status}`}
              >
                {STATUS_LABELS[status]}
              </Link>
            ))}
          </nav>
        </div>

        <div className="table-wrap">
          <table data-testid="applications-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Applied</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty" data-testid="empty-state">
                    No applications {activeStatus ? `with status “${STATUS_LABELS[activeStatus]}”` : "yet"}.
                    Add one above.
                  </td>
                </tr>
              ) : (
                visible.map((application) => (
                  <ApplicationRow key={application.id} application={application} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer>
        <span>
          API: <code>GET/POST /api/applications</code> ·{" "}
          <code>PATCH/DELETE /api/applications/:id</code> · <code>GET /api/health</code>
        </span>
        <span>Server-rendered · SQL parameterized · E2E tested</span>
      </footer>
    </main>
  );
}

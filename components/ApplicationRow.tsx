"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { STATUSES, STATUS_LABELS, type Application, type Status } from "@/lib/types";

export function ApplicationRow({ application }: { application: Application }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(application.status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = status !== application.status;

  async function save() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        setError(payload?.error ?? `HTTP ${response.status}`);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/applications/${application.id}`, { method: "DELETE" });
      if (!response.ok && response.status !== 204) {
        const payload = await response.json().catch(() => null);
        setError(payload?.error ?? `HTTP ${response.status}`);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <tr
      data-testid="application-row"
      data-application-id={application.id}
      data-company={application.company}
      data-status={application.status}
    >
      <td>
        <div className="company" data-testid="cell-company">
          {application.company}
        </div>
        {application.notes ? <div className="muted">{application.notes}</div> : null}
        {error ? <div className="muted" style={{ color: "var(--red)" }}>{error}</div> : null}
      </td>
      <td>{application.role}</td>
      <td>
        <span className={`badge badge-${application.status}`} data-testid="status-badge">
          {STATUS_LABELS[application.status]}
        </span>
      </td>
      <td className="muted">{application.applied_at}</td>
      <td>
        <div className="row-actions">
          <select
            aria-label={`Status for ${application.company}`}
            data-testid="status-select"
            value={status}
            onChange={(event) => setStatus(event.target.value as Status)}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="ghost small"
            data-testid="save-status"
            onClick={save}
            disabled={pending || !dirty}
          >
            Save
          </button>
          <button
            type="button"
            className="danger small"
            data-testid="delete-application"
            onClick={remove}
            disabled={pending}
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

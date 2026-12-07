"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { STATUSES, STATUS_LABELS } from "@/lib/types";

const initial = {
  company: "",
  role: "",
  status: "applied",
  appliedAt: new Date().toISOString().slice(0, 10),
  notes: "",
};

export function ApplicationForm() {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: form.company,
          role: form.role,
          status: form.status,
          appliedAt: form.appliedAt || undefined,
          notes: form.notes.trim() ? form.notes.trim() : undefined,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const detail =
          payload?.issues?.map((issue: { path: string; message: string }) => issue.message).join(", ") ??
          payload?.error ??
          `HTTP ${response.status}`;
        setError(detail);
        return;
      }

      setSuccess(`Saved ${payload.data.company} — ${payload.data.role}`);
      setForm({ ...initial, appliedAt: new Date().toISOString().slice(0, 10) });
      router.refresh();
    } catch {
      setError("Network error — is the API running?");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="panel" onSubmit={onSubmit} data-testid="application-form">
      <h2>Log a new application</h2>
      <div className="form-grid">
        <div className="field wide">
          <label htmlFor="company">Company</label>
          <input
            id="company"
            data-testid="input-company"
            value={form.company}
            onChange={(event) => setForm({ ...form, company: event.target.value })}
            placeholder="e.g. Nusantara Cloud"
            maxLength={120}
            required
          />
        </div>
        <div className="field wide">
          <label htmlFor="role">Role</label>
          <input
            id="role"
            data-testid="input-role"
            value={form.role}
            onChange={(event) => setForm({ ...form, role: event.target.value })}
            placeholder="e.g. Fullstack Engineer"
            maxLength={120}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select
            id="status"
            data-testid="input-status"
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value })}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="appliedAt">Applied on</label>
          <input
            id="appliedAt"
            type="date"
            data-testid="input-applied-at"
            value={form.appliedAt}
            onChange={(event) => setForm({ ...form, appliedAt: event.target.value })}
          />
        </div>
        <div className="field full">
          <label htmlFor="notes">Notes (optional)</label>
          <textarea
            id="notes"
            data-testid="input-notes"
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
            placeholder="Recruiter, referral, next step…"
            maxLength={1000}
            rows={2}
          />
        </div>
        <div className="field full" style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <button type="submit" data-testid="submit-application" disabled={pending}>
            {pending ? "Saving…" : "Add application"}
          </button>
        </div>
      </div>
      {error ? (
        <div className="alert alert-error" data-testid="form-error">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="alert alert-success" data-testid="form-success">
          {success}
        </div>
      ) : null}
    </form>
  );
}

import { useState, type FormEvent } from "react";

import type { RequestStatus, ServiceRequest, Topic } from "../lib/api-client.ts";

type Props = {
  initialRequests: ServiceRequest[];
  initialError?: string;
};

const topics: Array<{ value: Topic; label: string }> = [
  { value: "access", label: "Access or badge" },
  { value: "billing", label: "Billing" },
  { value: "repair", label: "Repair" },
  { value: "other", label: "Other" },
];

const statusLabels: Record<RequestStatus, string> = {
  submitted: "Submitted",
  "in-progress": "In progress",
  resolved: "Resolved",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

const readItem = async (response: Response) => {
  const payload = (await response.json().catch(() => null)) as { item?: ServiceRequest; error?: string } | null;
  if (!response.ok || !payload?.item) {
    throw new Error(payload?.error ?? `Request failed (HTTP ${response.status}).`);
  }
  return payload.item;
};

export default function ClientPortal({ initialRequests, initialError }: Props) {
  const [requests, setRequests] = useState(initialRequests);
  const [topic, setTopic] = useState<Topic>("repair");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(initialError);

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setError(undefined);
    try {
      await action();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Network error.");
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run("new", async () => {
      const item = await readItem(
        await fetch("/api/requests", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ topic, subject, details }),
        }),
      );
      setRequests((current) => [item, ...current]);
      setSubject("");
      setDetails("");
    });
  };

  const handleWithdraw = (request: ServiceRequest) =>
    run(request.id, async () => {
      const item = await readItem(
        await fetch(`/api/requests/${encodeURIComponent(request.id)}/withdraw`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(request.hash ? { ifHashMatch: request.hash } : {}),
        }),
      );
      setRequests((current) => current.map((existing) => (existing.id === item.id ? item : existing)));
    });

  return (
    <div>
      {error && (
        <div className="notice notice-error" role="alert">
          {error}
        </div>
      )}

      <div className="board-grid">
        <section className="panel" aria-labelledby="new-request-heading">
          <h2 id="new-request-heading">New request</h2>
          <form onSubmit={handleSubmit}>
            <label className="field">
              <span>Topic</span>
              <select value={topic} onChange={(event) => setTopic(event.target.value as Topic)} disabled={busy === "new"}>
                {topics.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Subject</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Door 3 badge reader is offline"
                disabled={busy === "new"}
              />
            </label>
            <label className="field">
              <span>Details</span>
              <textarea
                required
                rows={4}
                maxLength={2000}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                disabled={busy === "new"}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={busy === "new"}>
              {busy === "new" ? "Submitting..." : "Submit request"}
            </button>
          </form>
        </section>

        <section aria-labelledby="my-requests-heading">
          <h2 id="my-requests-heading">Your requests ({requests.length})</h2>
          {requests.length === 0 ? (
            <p>You have not submitted any requests yet.</p>
          ) : (
            <ul className="item-list">
              {requests.map((request) => (
                <li key={request.id} className="item-card">
                  <div className="item-header">
                    <strong>{request.subject}</strong>
                    <div className="item-badges">
                      <span className="item-status">{statusLabels[request.status]}</span>
                      <span className="item-priority">{request.topic}</span>
                    </div>
                  </div>
                  <p>{request.details}</p>
                  {request.response && (
                    <p className="item-meta">
                      <span>Reply from the service team: {request.response}</span>
                    </p>
                  )}
                  {request.status === "submitted" && (
                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn"
                        disabled={busy === request.id}
                        onClick={() => handleWithdraw(request)}
                      >
                        {busy === request.id ? "Withdrawing..." : "Withdraw"}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

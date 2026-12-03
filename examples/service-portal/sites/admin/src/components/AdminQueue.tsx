import { useState } from "react";

import type { RequestStatus, ServiceRequest, TriageStatus } from "../lib/api-client.ts";

type Props = {
  initialRequests: ServiceRequest[];
  initialError?: string;
};

type Filter = "active" | "all";

const statusLabels: Record<RequestStatus, string> = {
  submitted: "Submitted",
  "in-progress": "In progress",
  resolved: "Resolved",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

// Mirrors the API Worker's rules so staff only see moves the API accepts.
const actions: Record<RequestStatus, Array<{ label: string; next: TriageStatus }>> = {
  submitted: [
    { label: "Start work", next: "in-progress" },
    { label: "Decline", next: "declined" },
  ],
  "in-progress": [
    { label: "Resolve", next: "resolved" },
    { label: "Decline", next: "declined" },
  ],
  resolved: [],
  declined: [],
  withdrawn: [],
};

const isActive = (status: RequestStatus) => status === "submitted" || status === "in-progress";

export default function AdminQueue({ initialRequests, initialError }: Props) {
  const [requests, setRequests] = useState(initialRequests);
  const [filter, setFilter] = useState<Filter>("active");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState(initialError);

  const visible = filter === "all" ? requests : requests.filter((request) => isActive(request.status));

  const handleAction = async (request: ServiceRequest, next: TriageStatus) => {
    setBusyId(request.id);
    setError(undefined);
    try {
      const reply = replies[request.id]?.trim();
      const response = await fetch(`/api/requests/${encodeURIComponent(request.id)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: next,
          ...(reply ? { response: reply } : {}),
          ...(request.hash ? { ifHashMatch: request.hash } : {}),
        }),
      });
      const payload = (await response.json().catch(() => null)) as { item?: ServiceRequest; error?: string } | null;
      if (!response.ok || !payload?.item) {
        setError(payload?.error ?? `Could not update the request (HTTP ${response.status}).`);
        return;
      }
      const item = payload.item;
      setRequests((current) => current.map((existing) => (existing.id === item.id ? item : existing)));
    } catch {
      setError("Network error while updating the request.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      {error && (
        <div className="notice notice-error" role="alert">
          {error}
        </div>
      )}

      <div className="filter-bar" role="group" aria-label="Filter requests">
        {(["active", "all"] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={`btn ${filter === value ? "btn-active" : ""}`}
            onClick={() => setFilter(value)}
          >
            {value === "active" ? "Needs attention" : "All requests"}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p>No requests match this filter.</p>
      ) : (
        <ul className="item-list">
          {visible.map((request) => (
            <li key={request.id} className="item-card">
              <div className="item-header">
                <strong>{request.subject}</strong>
                <div className="item-badges">
                  <span className="item-status">{statusLabels[request.status]}</span>
                  <span className="item-priority">{request.topic}</span>
                </div>
              </div>
              <div className="item-meta">
                <span>From: {request.requesterName ?? request.requesterEmail}</span>
                {request.handledBy && <span>Handled by: {request.handledBy}</span>}
              </div>
              <p>{request.details}</p>
              {request.response && <p className="item-meta">Reply: {request.response}</p>}
              {actions[request.status].length > 0 && (
                <>
                  <label className="field">
                    <span>Reply to client (required to resolve or decline)</span>
                    <textarea
                      rows={2}
                      maxLength={1000}
                      value={replies[request.id] ?? ""}
                      onChange={(event) => setReplies((current) => ({ ...current, [request.id]: event.target.value }))}
                      disabled={busyId === request.id}
                    />
                  </label>
                  <div className="item-actions">
                    {actions[request.status].map((action) => (
                      <button
                        key={action.next}
                        type="button"
                        className="btn"
                        disabled={busyId === request.id}
                        onClick={() => handleAction(request, action.next)}
                      >
                        {busyId === request.id ? "Saving..." : action.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { useState, type FormEvent } from "react";

import type { Category, Priority, WorkOrder, WorkOrderStatus } from "../lib/api-client.ts";

type Props = {
  initialCategories: Category[];
  initialWorkOrders: WorkOrder[];
  initialError?: string;
  canWrite: boolean;
  actorLabel?: string;
};

type StatusFilter = "all" | WorkOrderStatus;

const statusLabels: Record<WorkOrderStatus, string> = {
  open: "Open",
  "in-progress": "In progress",
  completed: "Completed",
};

const nextActions: Record<WorkOrderStatus, Array<{ label: string; next: WorkOrderStatus }>> = {
  open: [{ label: "Start work", next: "in-progress" }],
  "in-progress": [
    { label: "Complete", next: "completed" },
    { label: "Return to open", next: "open" },
  ],
  completed: [{ label: "Reopen", next: "open" }],
};

export default function WorkOrderBoard({
  initialCategories,
  initialWorkOrders,
  initialError,
  canWrite,
  actorLabel,
}: Props) {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initialWorkOrders);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [title, setTitle] = useState("");
  const [assetName, setAssetName] = useState("");
  const [categoryId, setCategoryId] = useState(initialCategories[0]?.id ?? "mechanical");
  const [priority, setPriority] = useState<"" | Priority>("");
  const [assignedTo, setAssignedTo] = useState(actorLabel ?? "");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>(initialError);

  const categoryMap = new Map(initialCategories.map((item) => [item.id, item]));
  const visibleOrders =
    filter === "all" ? workOrders : workOrders.filter((order) => order.status === filter);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canWrite) return;

    setSubmitting(true);
    setError(undefined);
    try {
      const response = await fetch("/api/work-orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          assetName,
          categoryId,
          ...(priority ? { priority } : {}),
          ...(assignedTo.trim() ? { assignedTo: assignedTo.trim() } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { item?: WorkOrder; error?: string }
        | null;

      if (!response.ok || !payload?.item) {
        setError(payload?.error ?? `Could not create work order (HTTP ${response.status}).`);
        return;
      }

      setWorkOrders((current) => [payload.item!, ...current]);
      setTitle("");
      setAssetName("");
      setPriority("");
      setNotes("");
    } catch {
      setError("Network error while creating the work order.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransition = async (order: WorkOrder, next: WorkOrderStatus) => {
    if (!canWrite) return;

    setBusyId(order.id);
    setError(undefined);
    try {
      const response = await fetch(`/api/work-orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: next,
          ...(order.hash ? { ifHashMatch: order.hash } : {}),
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { item?: WorkOrder; error?: string }
        | null;

      if (!response.ok || !payload?.item) {
        setError(payload?.error ?? `Could not update work order (HTTP ${response.status}).`);
        return;
      }

      setWorkOrders((current) =>
        current.map((existing) => (existing.id === order.id ? payload.item! : existing)),
      );
    } catch {
      setError("Network error while updating the work order.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      {!canWrite && (
        <div className="notice" role="status">
          Read-only view. Attach an Auth Profile to this Site and sign in to create or update work orders.
        </div>
      )}

      {error && (
        <div className="notice notice-error" role="alert">
          {error}
        </div>
      )}

      <div className="board-grid">
        <section className="panel" aria-labelledby="new-order-heading">
          <h2 id="new-order-heading">New work order</h2>
          <form onSubmit={handleCreate}>
            <label className="field">
              <span>Title</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Replace belt on Conveyor 4"
                disabled={!canWrite || submitting}
              />
            </label>

            <label className="field">
              <span>Asset</span>
              <input
                type="text"
                required
                maxLength={100}
                value={assetName}
                onChange={(event) => setAssetName(event.target.value)}
                placeholder="Conveyor 4"
                disabled={!canWrite || submitting}
              />
            </label>

            <label className="field">
              <span>Category</span>
              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                disabled={!canWrite || submitting}
              >
                {initialCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name} (default: {category.defaultPriority})
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Priority (optional override)</span>
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value as "" | Priority)}
                disabled={!canWrite || submitting}
              >
                <option value="">Use category default</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <label className="field">
              <span>Assigned to (optional)</span>
              <input
                type="text"
                maxLength={100}
                value={assignedTo}
                onChange={(event) => setAssignedTo(event.target.value)}
                placeholder="Crew or technician"
                disabled={!canWrite || submitting}
              />
            </label>

            <label className="field">
              <span>Notes (optional)</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Safety lockout or parts notes"
                disabled={!canWrite || submitting}
              />
            </label>

            <button className="btn btn-primary" type="submit" disabled={!canWrite || submitting}>
              {submitting ? "Creating..." : "Create work order"}
            </button>
          </form>
        </section>

        <section aria-labelledby="orders-list-heading">
          <h2 id="orders-list-heading">Active queue ({visibleOrders.length})</h2>
          <div className="filter-bar" role="group" aria-label="Filter by status">
            {(["all", "open", "in-progress", "completed"] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`btn ${filter === status ? "btn-active" : ""}`}
                onClick={() => setFilter(status)}
              >
                {status === "all" ? "All" : statusLabels[status]}
              </button>
            ))}
          </div>

          {visibleOrders.length === 0 ? (
            <p>No work orders match this filter.</p>
          ) : (
            <ul className="order-list">
              {visibleOrders.map((order) => {
                const categoryName = categoryMap.get(order.categoryId)?.name ?? order.categoryId;
                return (
                  <li key={order.id} className="order-card">
                    <div className="order-header">
                      <strong>{order.title}</strong>
                      <div className="order-badges">
                        <span className="order-status">{statusLabels[order.status]}</span>
                        <span className="order-priority">{order.priority}</span>
                      </div>
                    </div>
                    <div className="order-meta">
                      <span>Asset: {order.assetName}</span>
                      <span>Category: {categoryName}</span>
                      {order.assignedTo && <span>Assigned: {order.assignedTo}</span>}
                    </div>
                    {order.notes && <p>{order.notes}</p>}
                    {canWrite && (
                      <div className="order-actions">
                        {nextActions[order.status].map((action) => (
                          <button
                            key={action.next}
                            type="button"
                            className="btn"
                            disabled={busyId === order.id}
                            onClick={() => handleTransition(order, action.next)}
                          >
                            {busyId === order.id ? "Saving..." : action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

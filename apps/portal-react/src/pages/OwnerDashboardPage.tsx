import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  cancelTicketApi,
  deleteTicket,
  downloadOwnerExport,
  fetchOwnerDashboard,
  fetchProducts,
  patchTicketApi,
  reprintTicketApi,
  type LoginUser,
  type OwnerPeriod,
  type Product,
  type TicketRow,
} from "../api/client";
import { isDemoToken } from "../api/demo";
import { clearSession, getStoredUser, getToken } from "../auth/storage";
import { formatKg, formatRs, formatWhen } from "../lib/format";
import OwnerShiftPanel from "../components/OwnerShiftPanel";
import OwnerPaymentsPanel from "../components/OwnerPaymentsPanel";

type Filter = "all" | "pending" | "done" | "attention";

function statusBadge(status: string) {
  const label = status === "IN" ? "On yard" : status === "OUT" ? "Completed" : "Cancelled";
  return <span className={`badge badge-${status}`}>{label}</span>;
}

function ticketNote(t: TicketRow) {
  if (t.status === "C") return t.ownerSummary ?? t.cancelReasonLabel ?? "Cancelled";
  if ((t.reprintCount ?? 0) > 0) return `Duplicate slip reprinted (${t.reprintCount}×)`;
  if (t.status === "IN") return `First weight ${formatKg(t.firstWeightKg)} · waiting for second`;
  return null;
}

function TicketActions({
  t,
  token,
  busy,
  onBusy,
  onChanged,
  onEdit,
  showEdit = true,
}: {
  t: TicketRow;
  token: string;
  busy: boolean;
  onBusy: (v: boolean) => void;
  onChanged: () => void;
  onEdit?: () => void;
  showEdit?: boolean;
}) {
  async function run(fn: () => Promise<unknown>) {
    onBusy(true);
    try {
      await fn();
      onChanged();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Action failed");
    } finally {
      onBusy(false);
    }
  }

  const canEdit = t.status !== "C";

  return (
    <>
      {showEdit && canEdit && onEdit && (
        <button type="button" className="btn-mini" disabled={busy} onClick={onEdit}>
          Edit
        </button>
      )}
      {t.status === "IN" && (
        <button
          type="button"
          className="btn-mini"
          disabled={busy}
          onClick={() => {
            const reason = window.prompt("Cancel reason code (e.g. GST03):", "GST03");
            if (reason) void run(() => cancelTicketApi(token, t.id, reason));
          }}
        >
          Cancel
        </button>
      )}
      {t.status === "OUT" && (
        <button type="button" className="btn-mini" disabled={busy} onClick={() => run(() => reprintTicketApi(token, t.id))}>
          Reprint
        </button>
      )}
      <button
        type="button"
        className="btn-mini danger"
        disabled={busy}
        onClick={() => {
          if (window.confirm(`Permanently delete slip ${t.serial}? This cannot be undone.`)) {
            void run(() => deleteTicket(token, t.id));
          }
        }}
      >
        Delete
      </button>
    </>
  );
}

function EditTicketModal({
  t,
  token,
  products,
  onClose,
  onSaved,
}: {
  t: TicketRow;
  token: string;
  products: Product[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [vehicle, setVehicle] = useState(t.vehicleNo);
  const [productId, setProductId] = useState(String(t.productId ?? products[0]?.id ?? ""));
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const body: { vehicleNo?: string; productId?: number } = {};
      const v = vehicle.trim();
      if (v && v.toUpperCase() !== t.vehicleNo) body.vehicleNo = v;
      if (t.status === "IN" && productId) {
        const pid = Number(productId);
        if (pid !== t.productId) body.productId = pid;
      }
      if (!body.vehicleNo && body.productId == null) {
        alert("No changes to save.");
        return;
      }
      await patchTicketApi(token, t.id, body);
      onSaved();
      onClose();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-panel" role="dialog" aria-labelledby="edit-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="edit-title">Edit slip {t.serial}</h2>
        <label className="modal-field">
          Vehicle number
          <input value={vehicle} onChange={(e) => setVehicle(e.target.value)} autoComplete="off" />
        </label>
        {t.status === "IN" && products.length > 0 && (
          <label className="modal-field">
            Material
            <select value={productId} onChange={(e) => setProductId(e.target.value)}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {t.status === "OUT" && <p className="muted" style={{ margin: "0 0 0.75rem", fontSize: "0.88rem" }}>Completed slips: vehicle only. Material was fixed at first weight.</p>}
        <div className="modal-actions">
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void save()}>
            Save changes
          </button>
          <button type="button" className="btn-mini" disabled={busy} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function TicketCard({
  t,
  token,
  onChanged,
  onEdit,
}: {
  t: TicketRow;
  token: string;
  onChanged: () => void;
  onEdit: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const note = ticketNote(t);

  return (
    <article className="ticket-card">
      <header className="ticket-card-head">
        <div>
          <span className="ticket-serial">{t.serial}</span>
          <span className="ticket-vehicle">{t.vehicleNo}</span>
        </div>
        {statusBadge(t.status)}
      </header>
      <dl className="ticket-meta">
        <div>
          <dt>Material</dt>
          <dd>{t.productName ?? "—"}</dd>
        </div>
        <div>
          <dt>Net</dt>
          <dd>{formatKg(t.netKg)}</dd>
        </div>
        {(t.amount ?? 0) > 0 && (
          <div>
            <dt>Paid</dt>
            <dd>
              {formatRs(t.amount!)} · {t.paymentMethod ?? "—"}
            </dd>
          </div>
        )}
        <div>
          <dt>Updated</dt>
          <dd>{formatWhen(t.secondAt ?? t.firstAt ?? t.cancelledAt)}</dd>
        </div>
      </dl>
      {note && <p className={`ticket-note ${t.status === "C" ? "warn" : ""}`}>{note}</p>}
      <div className="ticket-actions">
        <TicketActions t={t} token={token} busy={busy} onBusy={setBusy} onChanged={onChanged} onEdit={onEdit} />
      </div>
    </article>
  );
}

export default function OwnerDashboardPage() {
  const navigate = useNavigate();
  const user = getStoredUser<LoginUser>();
  const token = getToken();
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchOwnerDashboard>> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<OwnerPeriod>("today");
  const [calendarDate, setCalendarDate] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<TicketRow | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [rowBusyId, setRowBusyId] = useState<number | null>(null);

  const periods: { id: OwnerPeriod; label: string }[] = [
    { id: "today", label: "Today" },
    { id: "yesterday", label: "Yesterday" },
    { id: "last3", label: "Last 3 days" },
    { id: "last7", label: "Last 7 days" },
    { id: "last15", label: "Last 15 days" },
  ];

  const reload = useCallback(() => {
    if (!token) return;
    setLoading(true);
    fetchOwnerDashboard(token, period, calendarDate || undefined)
      .then(setData)
      .catch(() => setError("Could not load dashboard."))
      .finally(() => setLoading(false));
  }, [token, period, calendarDate]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (!token || !editing) return;
    fetchProducts(token)
      .then(setProducts)
      .catch(() => setProducts([]));
  }, [token, editing]);

  const filtered = useMemo(() => {
    const list = data?.tickets ?? [];
    const needle = q.trim().toUpperCase();
    return list.filter((t) => {
      const matchesSearch =
        !needle || t.serial.toUpperCase().includes(needle) || t.vehicleNo.toUpperCase().includes(needle);
      if (!matchesSearch) return false;
      if (filter === "pending") return t.status === "IN";
      if (filter === "done") return t.status === "OUT";
      if (filter === "attention") return t.status === "C" || (t.reprintCount ?? 0) > 0;
      return true;
    });
  }, [data, filter, q]);

  function logout() {
    clearSession();
    navigate("/login");
  }

  if (!user || !token) return null;

  const s = data?.summary;
  const retention = data?.retention;
  const isLiveToday = !calendarDate && period === "today";

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-brand">
          <span className="header-mark">WB</span>
          <div>
            <strong>Weighbridge</strong>
            <span className="header-outlet">{data?.outletCode ?? "…"} outlet</span>
          </div>
        </div>
        <div className="header-user">
          <span>{user.displayName}</span>
          <button type="button" className="btn-text" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <main className="app-main">
        {isDemoToken(token) && (
          <div className="notice banner-warn" role="status">
            Live demo — weigh in Cabin (operator/manager), then reports land here. Same tickets for all three logins.
          </div>
        )}
        {retention?.showNotice && retention.message && (
          <div className="notice banner-warn" role="status">
            <strong>Data retention:</strong> {retention.message} Days{" "}
            <strong>1–15</strong> of each month are kept; <strong>16–end</strong> are cleared after month close.
          </div>
        )}

        <section className="hero hero-row">
          <div>
            <h1>{data?.periodLabel ?? "Today"}</h1>
            <p className="hero-sub">
              Days 1–15 kept each month · export before month-end cleanup.
            </p>
          </div>
          <button
            type="button"
            className="btn-export"
            onClick={() => downloadOwnerExport(token, period === "today" ? "last15" : period).catch((e) => alert(e.message))}
          >
            Export CSV
          </button>
        </section>

        <nav className="period-tabs period-toolbar" aria-label="Time period">
          <div className="period-tabs-row">
            {periods.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`period-tab ${!calendarDate && period === p.id ? "active" : ""}`}
                onClick={() => {
                  setCalendarDate("");
                  setPeriod(p.id);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <label className="calendar-pick">
            <span className="muted">Single day report</span>
            <input
              type="date"
              value={calendarDate}
              onChange={(e) => setCalendarDate(e.target.value)}
              max={new Date().toISOString().slice(0, 10)}
            />
          </label>
        </nav>

        {error && <p className="error banner">{error}</p>}

        <OwnerPaymentsPanel payments={data?.payments} periodLabel={data?.periodLabel ?? "Today"} />

        <OwnerShiftPanel
          token={token}
          periodCashPaise={data?.payments?.totalsByMethod.cash}
          periodLabel={data?.periodLabel}
        />

        <section className="stats-grid" aria-label="Summary">
          <StatCard
            label={isLiveToday ? "On yard now" : "First weighings"}
            value={
              loading
                ? "—"
                : isLiveToday
                  ? String(s?.pendingOnYard ?? 0)
                  : String(s?.firstWeighings ?? 0)
            }
            hint={isLiveToday ? "Awaiting second weight (live)" : "Vehicles started in this period"}
            tone="amber"
          />
          <StatCard label="Completed" value={loading ? "—" : String(s?.completed ?? 0)} hint="Slips closed in period" tone="green" />
          <StatCard label="Net weight" value={loading ? "—" : formatKg(s?.netKg ?? 0)} hint="Sum of net" tone="blue" />
          <StatCard label="Cancelled" value={loading ? "—" : String(s?.cancelled ?? 0)} hint="In this period" tone="red" />
        </section>

        <section className="list-panel">
          <div className="list-toolbar">
            <input
              className="search"
              type="search"
              placeholder="Search vehicle or slip no."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className="chips">
              {(
                [
                  ["all", "All"],
                  ["pending", "Pending records"],
                  ["done", "Completed"],
                  ["attention", "Bill cancel / reprint"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${filter === id ? "active" : ""}`}
                  onClick={() => setFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading && <p className="muted pad">Loading…</p>}
          {!loading && filtered.length === 0 && <p className="muted pad">No tickets match this view.</p>}

          <div className="ticket-grid">
            {filtered.map((t) => (
              <TicketCard key={t.id} t={t} token={token} onChanged={reload} onEdit={() => setEditing(t)} />
            ))}
          </div>

          <div className="table-desktop">
            <table>
              <thead>
                <tr>
                  <th>Slip</th>
                  <th>Vehicle</th>
                  <th>Material</th>
                  <th>Status</th>
                  <th>Net</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>When</th>
                  <th>Note</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.serial}</strong>
                    </td>
                    <td>{t.vehicleNo}</td>
                    <td>{t.productName ?? "—"}</td>
                    <td>{statusBadge(t.status)}</td>
                    <td>{formatKg(t.netKg)}</td>
                    <td>{(t.amount ?? 0) > 0 ? formatRs(t.amount!) : "—"}</td>
                    <td>
                      {t.paymentMethod ??
                        (t.status === "OUT" && !t.paymentRecordedAt ? "Unpaid" : "—")}
                    </td>
                    <td>{formatWhen(t.secondAt ?? t.firstAt ?? t.cancelledAt)}</td>
                    <td className="note-cell">{ticketNote(t) ?? "—"}</td>
                    <td className="actions-cell">
                      <TicketActions
                        t={t}
                        token={token}
                        busy={rowBusyId === t.id}
                        onBusy={(v) => setRowBusyId(v ? t.id : null)}
                        onChanged={reload}
                        onEdit={() => setEditing(t)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {editing && (
        <EditTicketModal
          t={editing}
          token={token}
          products={products}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </div>
  );
}

function StatCard(props: { label: string; value: string; hint: string; tone: "amber" | "green" | "blue" | "red" }) {
  const { label, value, hint, tone } = props;
  return (
    <article className={`stat-card tone-${tone}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-hint">{hint}</span>
    </article>
  );
}
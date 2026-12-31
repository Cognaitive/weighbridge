import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  closeShiftApi,
  fetchRecentClosedShifts,
  fetchShiftCurrent,
  openShiftApi,
  transferToSafeApi,
  rechargeDrawerApi,
  type ShiftMoneyView,
  type ShiftRecord,
} from "../api/client";
import { formatRs, formatWhen } from "../lib/format";

export default function OwnerShiftPanel({
  token,
  periodCashPaise,
  periodLabel,
}: {
  token: string;
  periodCashPaise?: number;
  periodLabel?: string;
}) {
  const [view, setView] = useState<ShiftMoneyView | null>(null);
  const [recent, setRecent] = useState<ShiftRecord[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    setError("");
    Promise.all([fetchShiftCurrent(token), fetchRecentClosedShifts(token)])
      .then(([cur, hist]) => {
        setView(cur);
        setRecent(hist.shifts);
      })
      .catch(() => setError("Could not load shift / drawer."));
  }, [token]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      reload();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  const shift = view?.shift;
  const drawer = view?.drawer;
  const safe = view?.safe;

  return (
    <section className="shift-panel list-panel" aria-label="Shift and cash">
      <div className="shift-panel-head pad">
        <h2>Shift &amp; drawer</h2>
        <button type="button" className="btn-mini" disabled={busy} onClick={reload}>
          Refresh
        </button>
      </div>
      {error && <p className="error banner pad">{error}</p>}

      {!shift && (
        <div className="pad">
          <p className="muted">No shift open on the bridge right now.</p>
          {recent[0] && (
            <p className="hero-sub" style={{ marginTop: "0.5rem" }}>
              Last closed: shift #{recent[0].id} · {formatWhen(recent[0].closedAt)} · declared{" "}
              {formatRs(recent[0].declaredCashPaise ?? 0)}
            </p>
          )}
        </div>
      )}

      {periodCashPaise != null && periodLabel && (
        <p className="pad muted" style={{ margin: 0, fontSize: "0.9rem" }}>
          Cash collected in <strong>{periodLabel}</strong>: <strong>{formatRs(periodCashPaise)}</strong> — compare with
          expected cash when closing the open shift (float + cash sales − safe transfers).
        </p>
      )}

      {shift && drawer && (
        <div className="shift-stats">
          <Stat label="Shift" value={`#${shift.id} open`} hint={`Opened ${formatWhen(shift.openedAt)} by ${shift.openedByUsername}`} />
          <Stat label="Expected cash" value={formatRs(drawer.expectedCashPaise)} hint="In drawer now" />
          <Stat label="Sales (all methods)" value={formatRs(drawer.totalSalesPaise)} hint="This shift" />
          <Stat
            label="Safe (moved)"
            value={formatRs(safe?.transferredTotalPaise ?? 0)}
            hint={safe ? `${safe.transfers.length} transfer(s)` : "—"}
          />
        </div>
      )}

      {shift && drawer && (
        <PanelRow className="shift-actions pad">
          <button
            type="button"
            className="btn-mini"
            disabled={busy}
            onClick={() => {
              const rs = window.prompt("Add cash to drawer Rs:");
              if (!rs) return;
              const paise = Math.round(parseFloat(rs) * 100);
              if (paise <= 0) return;
              void run(() => rechargeDrawerApi(token, paise, "Owner portal"));
            }}
          >
            Recharge drawer
          </button>
          <button
            type="button"
            className="btn-mini"
            disabled={busy}
            onClick={() => {
              const rs = window.prompt("Transfer to safe (Rs):");
              if (!rs) return;
              const paise = Math.round(parseFloat(rs) * 100);
              if (paise <= 0) return;
              void run(() => transferToSafeApi(token, paise, "Owner portal"));
            }}
          >
            Transfer to safe
          </button>
          <button
            type="button"
            className="btn-mini"
            disabled={busy}
            onClick={() => {
              const rs = window.prompt(
                `Declare cash in drawer Rs (expected ${formatRs(drawer.expectedCashPaise)}):`,
                String(drawer.expectedCashPaise / 100),
              );
              if (rs == null) return;
              const paise = Math.round(parseFloat(rs) * 100);
              if (Number.isNaN(paise)) return;
              void run(async () => {
                const r = await closeShiftApi(token, paise, "Owner portal close");
                alert(`Shift closed. Variance: ${formatRs(r.variancePaise)}`);
              });
            }}
          >
            Close shift
          </button>
        </PanelRow>
      )}

      {!shift && (
        <div className="pad">
          <button
            type="button"
            className="btn-export"
            disabled={busy}
            onClick={() => {
              const rs = window.prompt("Opening float Rs:", "500");
              if (rs == null) return;
              const paise = Math.round(parseFloat(rs) * 100);
              if (Number.isNaN(paise)) return;
              void run(() => openShiftApi(token, paise));
            }}
          >
            Open shift
          </button>
        </div>
      )}

      {drawer && drawer.entries.length > 0 && (
        <div className="table-desktop" style={{ display: "block", padding: "0 1rem 1rem" }}>
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {drawer.entries.slice(0, 12).map((e) => (
                <tr key={e.id}>
                  <td>{formatWhen(e.createdAt)}</td>
                  <td>{e.kind}</td>
                  <td>{formatRs(e.amountPaise)}</td>
                  <td>{e.paymentMethod ?? "—"}</td>
                  <td>{e.note ?? (e.ticketId ? `Ticket ${e.ticketId}` : "—")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Stat(props: { label: string; value: string; hint: string }) {
  return (
    <article className="stat-card tone-blue">
      <span className="stat-label">{props.label}</span>
      <span className="stat-value" style={{ fontSize: "1.25rem" }}>
        {props.value}
      </span>
      <span className="stat-hint">{props.hint}</span>
    </article>
  );
}

function PanelRow({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={className}>{children}</div>;
}
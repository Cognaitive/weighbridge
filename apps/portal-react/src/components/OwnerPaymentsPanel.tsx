import type { OwnerPaymentsBlock } from "../api/client";
import { formatKg, formatRs, formatWhen } from "../lib/format";

const methodLabel: Record<string, string> = {
  cash: "Cash",
  card: "Card",
  credit: "Credit / prepaid",
  b2b: "B2B monthly",
};

export default function OwnerPaymentsPanel({
  payments,
  periodLabel,
}: {
  payments: OwnerPaymentsBlock | undefined;
  periodLabel: string;
}) {
  if (!payments) return null;
  const t = payments.totalsByMethod;

  return (
    <section className="list-panel payments-panel" aria-label="Payments">
      <div className="shift-panel-head pad">
        <h2>All collection report — {periodLabel}</h2>
        <span className="muted" style={{ fontSize: "0.88rem" }}>
          {payments.vehicleCount} vehicles · {payments.paidCount} paid
          {payments.unpaidOutCount > 0 ? ` · ${payments.unpaidOutCount} completed, not paid` : ""}
        </span>
      </div>

      <div className="shift-stats">
        <Stat label="Total collected" value={formatRs(payments.totalCollectedPaise)} hint="All methods" />
        <Stat label="Cash" value={formatRs(t.cash)} hint="Walk-in drawer" />
        <Stat label="Card" value={formatRs(t.card)} hint="Not in cash drawer" />
        <Stat label="Credit" value={formatRs(t.credit)} hint="Prepaid / account" />
        <Stat label="B2B" value={formatRs(t.b2b)} hint="Monthly credit" />
      </div>

      <p className="pad muted" style={{ margin: 0, fontSize: "0.88rem" }}>
        Match <strong>cash</strong> with shift <strong>expected cash</strong> below. Card and B2B appear here for your
        records but do not add to physical drawer cash.
      </p>

      <div className="payment-cards">
        {payments.paidTickets.length === 0 && (
          <p className="muted pad" style={{ margin: 0 }}>
            No payments recorded in this period.
          </p>
        )}
        {payments.paidTickets.map((p) => (
          <article key={p.ticketId} className="ticket-card">
            <header className="ticket-card-head">
              <div>
                <span className="ticket-serial">{p.serial}</span>
                <span className="ticket-vehicle">{p.vehicleNo}</span>
              </div>
              <span className="badge badge-OUT">{methodLabel[p.paymentMethod] ?? p.paymentMethod}</span>
            </header>
            <dl className="ticket-meta">
              <div>
                <dt>Amount</dt>
                <dd>{formatRs(p.amountPaise)}</dd>
              </div>
              <div>
                <dt>Net</dt>
                <dd>{formatKg(p.netKg)}</dd>
              </div>
              <div>
                <dt>Paid</dt>
                <dd>{formatWhen(p.paidAt)}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <div className="table-desktop">
        <table>
          <thead>
            <tr>
              <th>When paid</th>
              <th>Slip</th>
              <th>Vehicle</th>
              <th>Material</th>
              <th>Net</th>
              <th>Amount</th>
              <th>Mode</th>
              <th>Ref</th>
            </tr>
          </thead>
          <tbody>
            {payments.paidTickets.length === 0 && (
              <tr>
                <td colSpan={8} className="muted">
                  No payments recorded in this period.
                </td>
              </tr>
            )}
            {payments.paidTickets.map((p) => (
              <tr key={p.ticketId}>
                <td>{formatWhen(p.paidAt)}</td>
                <td>
                  <strong>{p.serial}</strong>
                </td>
                <td>{p.vehicleNo}</td>
                <td>{p.productName}</td>
                <td>{formatKg(p.netKg)}</td>
                <td>{formatRs(p.amountPaise)}</td>
                <td>{methodLabel[p.paymentMethod] ?? p.paymentMethod}</td>
                <td>{p.paymentRef ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {payments.unpaidTickets.length > 0 && (
        <div className="pad">
          <h3 style={{ margin: "0 0 0.5rem", fontSize: "1rem" }}>Completed slips without payment</h3>
          <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
            {payments.unpaidTickets.map((u) => (
              <li key={u.ticketId}>
                {u.serial} · {u.vehicleNo} · {formatKg(u.netKg)} · {formatWhen(u.completedAt)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Stat(props: { label: string; value: string; hint: string }) {
  return (
    <article className="stat-card tone-green">
      <span className="stat-label">{props.label}</span>
      <span className="stat-value" style={{ fontSize: "1.2rem" }}>
        {props.value}
      </span>
      <span className="stat-hint">{props.hint}</span>
    </article>
  );
}

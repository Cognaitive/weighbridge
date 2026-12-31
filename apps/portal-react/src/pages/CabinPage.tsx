import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { LoginUser, TicketRow } from "../api/client";
import {
  CANCEL_REASONS,
  DEMO_PRODUCTS,
  MOCK_PLATES,
  demoCancel,
  demoCloseShift,
  demoFirstWeight,
  demoOpenShift,
  demoPay,
  demoRestartFirst,
  demoSecondWeight,
  demoShiftView,
  demoTransferSafe,
  loadDemoState,
  readingsStable,
} from "../api/demo-store";
import { clearSession, getStoredUser } from "../auth/storage";
import { formatKg, formatRs } from "../lib/format";

export default function CabinPage() {
  const navigate = useNavigate();
  const user = getStoredUser<LoginUser>();
  const username = user?.username ?? "operator";
  const isManager = user?.role === "manager" || user?.role === "owner";

  const [liveKg, setLiveKg] = useState(12480);
  const [stable, setStable] = useState(false);
  const [connected, setConnected] = useState(false);
  const [readings, setReadings] = useState<number[]>([]);
  const [vehicle, setVehicle] = useState("");
  const [productId, setProductId] = useState(1);
  const [ticketId, setTicketId] = useState<number | "">("");
  const [payMethod, setPayMethod] = useState("cash");
  const [payAmt, setPayAmt] = useState("4210");
  const [payRef, setPayRef] = useState("");
  const [reason, setReason] = useState("GST03");
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [pending, setPending] = useState<TicketRow[]>([]);
  const [shiftText, setShiftText] = useState("No shift");
  const [openFloat, setOpenFloat] = useState("500");
  const [closeCash, setCloseCash] = useState("");
  const [safeAmt, setSafeAmt] = useState("");
  const [plateIdx, setPlateIdx] = useState(0);

  function flash(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  }

  function refresh() {
    const s = loadDemoState();
    setPending(s.tickets.filter((t) => t.status === "IN"));
    const view = demoShiftView();
    if (!view.shift) setShiftText("No shift");
    else setShiftText(`Shift #${view.shift.id} · expected ${formatRs(view.drawer?.expectedCashPaise ?? 0)}`);
  }

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => {
      setLiveKg((k) => Math.max(200, k + Math.round((Math.random() - 0.5) * 8)));
      setStable(Math.random() > 0.35);
    }, 350);
    return () => clearInterval(t);
  }, [connected]);

  const ready = useMemo(() => readingsStable(readings), [readings]);

  function addReading() {
    if (!connected) {
      flash("Connect live scale first", false);
      return;
    }
    setReadings((r) => [...r, liveKg].slice(-12));
  }

  useEffect(() => {
    if (connected && stable && readings.length < 8) {
      const id = setTimeout(() => setReadings((r) => (r.length < 8 ? [...r, liveKg] : r)), 200);
      return () => clearTimeout(id);
    }
  }, [connected, stable, liveKg, readings.length]);

  function logout() {
    clearSession();
    navigate("/login");
  }

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-brand">
          <span className="header-mark">WB</span>
          <div>
            <strong>Cabin</strong>
            <span className="header-outlet">{user?.displayName ?? "Operator"} · live demo</span>
          </div>
        </div>
        <div className="header-user">
          <span>{shiftText}</span>
          <span className="badge badge-IN">{pending.length} on yard</span>
          <button type="button" className="btn-text" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <main className="cabin-grid">
        {toast && <p className={`toast-bar ${toast.ok ? "ok" : "err"}`}>{toast.msg}</p>}

        <section className="live-card">
          <div className="live-meta">{connected ? "Scale: mock · demo" : "Scale disconnected"}</div>
          <div className={`live-value ${stable ? "stable" : ""}`}>
            {connected ? `${liveKg.toLocaleString()} kg${stable ? " ✓" : ""}` : "— kg"}
          </div>
          <p className="live-meta">Need 8 stable readings per save (within 10 kg)</p>
        </section>

        <section className="panel">
          <h2>
            <span className="step">1</span> Connect &amp; capture
          </h2>
          <div className="row2">
            <button type="button" className="btn-secondary" onClick={() => setConnected(true)}>
              Connect live
            </button>
            <button type="button" className="btn-secondary" onClick={addReading}>
              Add reading
            </button>
          </div>
          <div className="readings">
            {readings.map((kg, i) => (
              <span key={`${kg}-${i}`} className="reading-chip">
                {kg} kg
              </span>
            ))}
          </div>
          <p className="tip">{ready ? "8 readings ready" : `${readings.length}/8 captured`}</p>
        </section>

        <section className="panel">
          <h2>
            <span className="step">2</span> First weight (IN)
          </h2>
          <div className="row2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                const plate = MOCK_PLATES[plateIdx % MOCK_PLATES.length];
                setPlateIdx((n) => n + 1);
                setVehicle(plate);
                flash(`Plate: ${plate} (camera demo)`);
              }}
            >
              Read plate from camera
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                const t = loadDemoState().tickets.find(
                  (x) => x.status === "IN" && x.vehicleNo === vehicle.trim().toUpperCase(),
                );
                if (!t) {
                  flash("No pending ticket for this vehicle", false);
                  return;
                }
                setTicketId(t.id);
                flash(`Pending ${t.serial}`);
              }}
            >
              Find pending
            </button>
          </div>
          <label>
            Vehicle number
            <input value={vehicle} onChange={(e) => setVehicle(e.target.value)} placeholder="e.g. DL01AB1234" />
          </label>
          <label>
            Material
            <select value={productId} onChange={(e) => setProductId(Number(e.target.value))}>
              {DEMO_PRODUCTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              try {
                const t = demoFirstWeight({ vehicleNo: vehicle, productId, readings, username });
                setTicketId(t.id);
                setReadings([]);
                refresh();
                flash(`First weight saved · ${t.serial}`);
              } catch (e) {
                flash(e instanceof Error ? e.message : "Failed", false);
              }
            }}
          >
            Save first weight
          </button>
        </section>

        <section className="panel">
          <h2>
            <span className="step">3</span> Second weight (OUT)
          </h2>
          <label>
            Ticket
            <input value={ticketId} onChange={(e) => setTicketId(e.target.value ? Number(e.target.value) : "")} placeholder="From queue" />
          </label>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              try {
                if (ticketId === "") throw new Error("Select a pending ticket");
                const t = demoSecondWeight({ ticketId, readings });
                setPayAmt(String(((t.netKg ?? 0) * 50) / 100));
                setReadings([]);
                refresh();
                flash(`OUT complete · net ${formatKg(t.netKg)}`);
              } catch (e) {
                flash(e instanceof Error ? e.message : "Failed", false);
              }
            }}
          >
            Complete OUT
          </button>
        </section>

        <section className="panel">
          <h2>
            <span className="step">4</span> Payment &amp; shift
          </h2>
          <label>
            Opening float (Rs)
            <input value={openFloat} onChange={(e) => setOpenFloat(e.target.value)} />
          </label>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              try {
                demoOpenShift(Math.round(Number(openFloat || "0") * 100), username);
                refresh();
                flash("Shift opened");
              } catch (e) {
                flash(e instanceof Error ? e.message : "Failed", false);
              }
            }}
          >
            Open shift
          </button>
          <label>
            Payment method
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="credit">Prepaid / credit</option>
              <option value="b2b">B2B monthly</option>
            </select>
          </label>
          <label>
            Amount (Rs)
            <input value={payAmt} onChange={(e) => setPayAmt(e.target.value)} />
          </label>
          <label>
            Reference / note
            <input value={payRef} onChange={(e) => setPayRef(e.target.value)} />
          </label>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              try {
                if (ticketId === "") throw new Error("Select a completed ticket");
                demoPay({
                  ticketId,
                  method: payMethod,
                  amountPaise: Math.round(Number(payAmt || "0") * 100),
                  ref: payRef,
                  username,
                });
                refresh();
                flash("Payment recorded");
              } catch (e) {
                flash(e instanceof Error ? e.message : "Failed", false);
              }
            }}
          >
            Record payment
          </button>
          {isManager && (
            <div className="mgr-zone">
              <p className="tip">Manager — drawer &amp; safe</p>
              <label>
                Transfer to safe (Rs)
                <input value={safeAmt} onChange={(e) => setSafeAmt(e.target.value)} />
              </label>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  try {
                    demoTransferSafe(Math.round(Number(safeAmt || "0") * 100), username);
                    refresh();
                    flash("Transferred to safe");
                  } catch (e) {
                    flash(e instanceof Error ? e.message : "Failed", false);
                  }
                }}
              >
                Transfer to safe
              </button>
              <label>
                Declared cash at close (Rs)
                <input value={closeCash} onChange={(e) => setCloseCash(e.target.value)} />
              </label>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  try {
                    const r = demoCloseShift(Math.round(Number(closeCash || "0") * 100), username);
                    refresh();
                    flash(`Shift closed · variance ${formatRs(r.variancePaise)}`);
                  } catch (e) {
                    flash(e instanceof Error ? e.message : "Failed", false);
                  }
                }}
              >
                Close shift
              </button>
            </div>
          )}
        </section>

        <section className="panel">
          <h2>
            <span className="step">5</span> Queue &amp; corrections
          </h2>
          <ul className="pending">
            {pending.length === 0 && <li className="empty">No vehicles waiting for second weight</li>}
            {pending.map((t) => (
              <li
                key={t.id}
                className={ticketId === t.id ? "active" : ""}
                onClick={() => {
                  setTicketId(t.id);
                  setVehicle(t.vehicleNo);
                  flash(`Selected ${t.vehicleNo}`);
                }}
              >
                <strong>{t.vehicleNo}</strong>
                <br />
                <span>
                  {t.serial} · {t.firstWeightKg} kg
                </span>
              </li>
            ))}
          </ul>
          <label>
            Reason code
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {CANCEL_REASONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code} — {r.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              try {
                if (ticketId === "") throw new Error("Select a ticket");
                demoCancel(ticketId, reason);
                refresh();
                flash("Ticket cancelled");
              } catch (e) {
                flash(e instanceof Error ? e.message : "Failed", false);
              }
            }}
          >
            Cancel ticket
          </button>
          {isManager && (
            <div className="mgr-zone">
              <p className="tip">Manager tools</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  try {
                    if (ticketId === "") throw new Error("Select an on-yard ticket");
                    demoRestartFirst(ticketId);
                    setTicketId("");
                    refresh();
                    flash("First weight restarted");
                  } catch (e) {
                    flash(e instanceof Error ? e.message : "Failed", false);
                  }
                }}
              >
                Restart first weight
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

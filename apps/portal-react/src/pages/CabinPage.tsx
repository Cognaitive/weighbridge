import { useEffect, useMemo, useRef, useState } from "react";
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

type Phase = "first" | "wait" | "second";

type LastRecord = {
  kind: "IN" | "OUT";
  serial: string;
  vehicleNo: string;
  productName?: string;
  firstKg?: number;
  netKg?: number | null;
};

export default function CabinPage() {
  const navigate = useNavigate();
  const user = getStoredUser<LoginUser>();
  const username = user?.username ?? "operator";
  const isManager = user?.role === "manager" || user?.role === "owner";

  const [liveKg, setLiveKg] = useState(12480);
  const [stable, setStable] = useState(false);
  const [connected, setConnected] = useState(false);
  const [autoRecord, setAutoRecord] = useState(true);
  const [phase, setPhase] = useState<Phase>("first");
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
  const [lastRecord, setLastRecord] = useState<LastRecord | null>(null);
  const lastCap = useRef<number | null>(null);
  const saving = useRef(false);
  const autoSaved = useRef(false);
  const weighingRef = useRef(false);

  function flash(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  }

  function refresh() {
    const s = loadDemoState();
    setPending(s.tickets.filter((t) => t.status === "IN"));
    const view = demoShiftView();
    if (!view.shift) setShiftText("No shift");
    else setShiftText(`Shift #${view.shift.id} · expected ${formatRs(view.drawer?.expectedCashPaise ?? 0)}`);
  }

  function resetReadings() {
    lastCap.current = null;
    setReadings([]);
  }

  function armWeigh() {
    autoSaved.current = false;
    saving.current = false;
    resetReadings();
    setLastRecord(null);
  }

  useEffect(() => {
    refresh();
    setConnected(true);
  }, []);

  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => {
      setLiveKg((k) => Math.max(200, k + Math.round((Math.random() - 0.5) * 2)));
      setStable(Math.random() > 0.12);
    }, 400);
    return () => clearInterval(t);
  }, [connected]);

  const ready = useMemo(() => readingsStable(readings), [readings]);
  const weighing =
    !lastRecord &&
    ((phase === "first" && vehicle.trim().length > 0) || (phase === "second" && ticketId !== ""));
  weighingRef.current = weighing;

  function addReading(kg = liveKg) {
    if (!connected) {
      flash("Connect live scale first", false);
      return;
    }
    if (!weighingRef.current) return;
    lastCap.current = kg;
    setReadings((r) => (r.length >= 8 ? [...r.slice(1), kg] : [...r, kg]));
  }

  useEffect(() => {
    if (!weighing || !connected || !autoRecord || !stable || ready) return;
    if (lastCap.current === liveKg) return;
    const id = setTimeout(() => addReading(liveKg), 250);
    return () => clearTimeout(id);
  }, [weighing, connected, autoRecord, stable, liveKg, ready, readings.length]);

  function saveFirst() {
    if (saving.current) return;
    saving.current = true;
    try {
      const t = demoFirstWeight({ vehicleNo: vehicle, productId, readings, username });
      autoSaved.current = true;
      setTicketId(t.id);
      resetReadings();
      setVehicle("");
      setPhase("wait");
      refresh();
      setLastRecord({
        kind: "IN",
        serial: t.serial,
        vehicleNo: t.vehicleNo,
        productName: t.productName,
        firstKg: t.firstWeightKg,
      });
      flash(`1st weight recorded · ${t.serial}`);
    } catch (e) {
      autoSaved.current = false;
      flash(e instanceof Error ? e.message : "Failed", false);
    } finally {
      saving.current = false;
    }
  }

  function saveSecond() {
    if (saving.current || ticketId === "") return;
    saving.current = true;
    try {
      const t = demoSecondWeight({ ticketId, readings });
      autoSaved.current = true;
      setPayAmt(String(((t.netKg ?? 0) * 50) / 100));
      resetReadings();
      refresh();
      setLastRecord({
        kind: "OUT",
        serial: t.serial,
        vehicleNo: t.vehicleNo,
        productName: t.productName,
        firstKg: t.firstWeightKg,
        netKg: t.netKg,
      });
      flash(`2nd weight recorded · ${t.serial}`);
    } catch (e) {
      autoSaved.current = false;
      flash(e instanceof Error ? e.message : "Failed", false);
    } finally {
      saving.current = false;
    }
  }

  useEffect(() => {
    if (!weighing || !autoRecord || !ready || autoSaved.current || saving.current) return;
    autoSaved.current = true;
    if (phase === "first") saveFirst();
    else if (phase === "second") saveSecond();
  }, [weighing, autoRecord, ready, phase]);

  function pickPending(t: TicketRow) {
    setTicketId(t.id);
    setVehicle(t.vehicleNo);
    if (t.productId) setProductId(t.productId);
    setPhase("second");
    armWeigh();
    flash(`2nd weight for ${t.vehicleNo} — stand on scale, 8 readings auto-record`);
  }

  function dismissRecord() {
    const kind = lastRecord?.kind;
    setLastRecord(null);
    if (kind === "OUT") {
      setPhase("first");
      setVehicle("");
      resetReadings();
    }
  }

  function logout() {
    clearSession();
    navigate("/login");
  }

  const banner = lastRecord
    ? lastRecord.kind === "IN"
      ? "1st record ho gaya. Scale ruk gaya — 1st dubara start nahi hoga. 2nd ke liye queue se tap karo."
      : "2nd record ho gaya. Scale ruk gaya. Neeche payment lo, phir next vehicle."
    : phase === "first"
      ? "1st weight (IN): vehicle number bharo. 8 readings auto-record, then first weight saves. Scale tab tak idle."
      : phase === "wait"
        ? "1st saved. Scale idle hai. Wapas aaye to On-yard queue se tap karo — tab 2nd start hoga."
        : "2nd weight (OUT): 8 readings auto-record, then OUT saves.";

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
        {lastRecord && (
          <article className={`record-done record-${lastRecord.kind}`} role="status">
            <p className="record-kicker">Record ho gaya</p>
            <h2>{lastRecord.kind === "IN" ? "1st weight saved" : "2nd weight saved"}</h2>
            <dl className="record-meta">
              <div>
                <dt>Slip</dt>
                <dd>{lastRecord.serial}</dd>
              </div>
              <div>
                <dt>Vehicle</dt>
                <dd>{lastRecord.vehicleNo}</dd>
              </div>
              <div>
                <dt>{lastRecord.kind === "IN" ? "1st kg" : "Net"}</dt>
                <dd>{lastRecord.kind === "IN" ? formatKg(lastRecord.firstKg) : formatKg(lastRecord.netKg)}</dd>
              </div>
              {lastRecord.productName && (
                <div>
                  <dt>Material</dt>
                  <dd>{lastRecord.productName}</dd>
                </div>
              )}
            </dl>
            <p className="tip">
              {lastRecord.kind === "IN"
                ? "Gaadi yard pe hai. Wapas aaye to queue se tap karke 2nd weight lo."
                : "Ab neeche payment record karo, phir next vehicle."}
            </p>
            <button type="button" className="btn-primary" onClick={dismissRecord}>
              {lastRecord.kind === "IN" ? "OK — wait for 2nd" : "OK — take payment"}
            </button>
          </article>
        )}
        <p className={`flow-banner phase-${phase}`}>{banner}</p>
        <ol className="flow-steps">
          <li className={phase === "first" ? "on" : ""}>1st IN</li>
          <li className={phase === "wait" ? "on" : ""}>On yard</li>
          <li className={phase === "second" ? "on" : ""}>2nd OUT</li>
        </ol>

        <section className={`live-card ${weighing ? "" : "paused"}`}>
          <div className="live-meta">
            {!connected
              ? "Scale disconnected"
              : weighing
                ? "Scale: mock · recording this weigh"
                : lastRecord
                  ? "Scale paused — record saved"
                  : phase === "wait"
                    ? "Scale idle — tap on-yard vehicle for 2nd"
                    : "Scale idle — enter vehicle to start 1st"}
          </div>
          <div className={`live-value ${stable && weighing ? "stable" : ""}`}>
            {connected ? `${liveKg.toLocaleString()} kg${stable ? " ✓" : ""}` : "— kg"}
          </div>
          <p className="live-meta">8 auto readings · each within 10 kg · capture only while weighing</p>
          <div className="reading-slots" aria-label="Eight scale readings">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className={`reading-slot ${readings[i] != null ? "filled" : ""}`}>
                <span>{i + 1}/8</span>
                <strong>{readings[i] != null ? `${readings[i]} kg` : "—"}</strong>
              </div>
            ))}
          </div>
          <label className="check-row">
            <input type="checkbox" checked={autoRecord} onChange={(e) => setAutoRecord(e.target.checked)} />
            Auto-record when stable (fills all 8, then saves)
          </label>
          <div className="row2" style={{ marginTop: "0.75rem", marginBottom: 0 }}>
            <button type="button" className="btn-secondary" onClick={() => setConnected(true)}>
              Connect live
            </button>
            <button type="button" className="btn-secondary" disabled={!weighing} onClick={() => addReading()}>
              Add reading ({readings.length}/8)
            </button>
          </div>
          <p className="tip">
            {!weighing
              ? "Readings locked until next weigh starts"
              : ready
                ? "8 readings ready — saving"
                : autoRecord
                  ? readings.length >= 8
                    ? "8 readings — waiting until all within 10 kg"
                    : `${readings.length} of 8 auto-recording…`
                  : `${readings.length} of 8 — tap Add reading`}
          </p>
        </section>

        <section className="panel">
          <h2>
            <span className="step">1</span> First weight (IN)
          </h2>
          <p className="tip">Naya vehicle aaye to plate/vehicle bharo. 8 readings khud fill hongi, 1st save ho jayega.</p>
          <div className="row2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                const busy = new Set(loadDemoState().tickets.filter((t) => t.status === "IN").map((t) => t.vehicleNo));
                const pool = MOCK_PLATES.filter((p) => !busy.has(p));
                const plate = (pool[plateIdx % Math.max(pool.length, 1)] ?? `TEMP${Date.now() % 10000}`).toUpperCase();
                setPlateIdx((n) => n + 1);
                setPhase("first");
                armWeigh();
                setVehicle(plate);
                flash(`Plate: ${plate} — stand on scale for 1st weight`);
              }}
            >
              Read plate from camera
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setPhase("first");
                setVehicle("");
                armWeigh();
                flash("New 1st — enter vehicle, then 8 readings will record");
              }}
            >
              New 1st weight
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
          <button type="button" className="btn-primary" disabled={phase !== "first" || !!lastRecord} onClick={saveFirst}>
            Save first weight
          </button>
        </section>

        <section className="panel">
          <h2>
            <span className="step">2</span> Second weight (OUT)
          </h2>
          <p className="tip">
            Wahi gaadi loaded wapas aaye → queue se tap karo → 8 readings auto → OUT. Ticket field khali mat chhodo.
          </p>
          <ul className="pending">
            {pending.length === 0 && <li className="empty">No vehicles waiting for 2nd weight</li>}
            {pending.map((t) => (
              <li key={t.id} className={ticketId === t.id ? "active" : ""} onClick={() => pickPending(t)}>
                <strong>{t.vehicleNo}</strong>
                <br />
                <span>
                  {t.serial} · 1st {t.firstWeightKg} kg · tap for 2nd
                </span>
              </li>
            ))}
          </ul>
          <label>
            Selected ticket
            <input value={ticketId} readOnly placeholder="Tap a vehicle above" />
          </label>
          <button type="button" className="btn-primary" disabled={phase !== "second" || !!lastRecord} onClick={saveSecond}>
            Complete OUT
          </button>
        </section>

        <section className="panel">
          <h2>
            <span className="step">3</span> Payment &amp; shift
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
            <span className="step">4</span> Corrections
          </h2>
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
                setPhase("first");
                setVehicle("");
                armWeigh();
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
                    setPhase("first");
                    setVehicle("");
                    armWeigh();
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

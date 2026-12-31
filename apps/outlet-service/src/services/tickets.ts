import {
  assertGrossGreaterThanTare,
  assertTareStep,
  assertWeightStable,
  computeGrossTareNet,
  formatSerial,
  formatSlipText,
  TicketRuleError,
  DEFAULT_STABILITY,
} from "@weighbridge/domain-ticket";
import { writeSlipFile } from "./print.js";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import {
  ownerCalendarDayBounds,
  ownerPeriodBounds,
  type OwnerPeriod,
} from "./owner-period.js";
import { buildPaymentReport, resolveOwnerRevenueBounds, shiftsForOwnerReport } from "./owner-revenue.js";

export type { OwnerPeriod } from "./owner-period.js";
export { ownerCalendarDayBounds, ownerPeriodBounds } from "./owner-period.js";

function outletCode(): string {
  return (process.env.OUTLET_CODE ?? "DL").toUpperCase();
}

function nowIso(): string {
  return new Date().toISOString();
}

function nextSerial(): string {
  const code = outletCode();
  const row = db.select().from(schema.ticketSerial).where(eq(schema.ticketSerial.outletCode, code)).get();
  let n: number;
  if (!row) {
    db.insert(schema.ticketSerial).values({ outletCode: code, lastNumber: 1 }).run();
    n = 1;
  } else {
    n = row.lastNumber + 1;
    db.update(schema.ticketSerial).set({ lastNumber: n }).where(eq(schema.ticketSerial.outletCode, code)).run();
  }
  return formatSerial(code, n);
}

export function getVehicleContext(vehicleNo: string) {
  const v = vehicleNo.trim().toUpperCase();
  const pending = db
    .select()
    .from(schema.tickets)
    .where(and(eq(schema.tickets.vehicleNo, v), eq(schema.tickets.status, "IN")))
    .get();
  const recent = db
    .select()
    .from(schema.tickets)
    .where(eq(schema.tickets.vehicleNo, v))
    .orderBy(desc(schema.tickets.id))
    .limit(7)
    .all();
  return { vehicleNo: v, pending, recent };
}

export function createFirstWeight(input: {
  vehicleNo: string;
  productId: number;
  weightKg: number;
  readings: number[];
  driverStatedTare?: boolean;
}) {
  const v = input.vehicleNo.trim().toUpperCase();
  const pending = db
    .select()
    .from(schema.tickets)
    .where(and(eq(schema.tickets.vehicleNo, v), eq(schema.tickets.status, "IN")))
    .get();
  if (pending) {
    throw new TicketRuleError("This vehicle already has a pending first weight (IN ticket)");
  }

  const product = db.select().from(schema.products).where(eq(schema.products.id, input.productId)).get();
  if (!product || !product.active) {
    throw new TicketRuleError("Invalid product");
  }

  assertWeightStable(input.readings, DEFAULT_STABILITY);

  const vehicle = db.select().from(schema.vehicles).where(eq(schema.vehicles.vehicleNo, v)).get();
  if (!vehicle) {
    db.insert(schema.vehicles).values({ vehicleNo: v }).run();
  }

  const serial = nextSerial();
  const firstAt = nowIso();
  db.insert(schema.tickets)
    .values({
      serial,
      vehicleNo: v,
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      status: "IN",
      firstWeightKg: Math.round(input.weightKg),
      driverStatedTare: input.driverStatedTare ?? false,
      firstAt,
    })
    .run();

  return db.select().from(schema.tickets).where(eq(schema.tickets.serial, serial)).get()!;
}

export function completeSecondWeight(input: {
  ticketId: number;
  weightKg: number;
  readings: number[];
  driverStatedTare?: boolean;
}) {
  const ticket = db.select().from(schema.tickets).where(eq(schema.tickets.id, input.ticketId)).get();
  if (!ticket) throw new TicketRuleError("Ticket not found");
  if (ticket.status !== "IN") throw new TicketRuleError("Ticket is not waiting for second weight");

  assertWeightStable(input.readings, DEFAULT_STABILITY);

  const secondKg = Math.round(input.weightKg);
  const { grossKg, tareKg, netKg } = computeGrossTareNet(ticket.firstWeightKg, secondKg);
  const driverStated = input.driverStatedTare ?? false;

  assertGrossGreaterThanTare(grossKg, tareKg);
  assertTareStep(tareKg, driverStated);

  const secondAt = nowIso();
  db.update(schema.tickets)
    .set({
      status: "OUT",
      secondWeightKg: secondKg,
      grossKg,
      tareKg,
      netKg,
      driverStatedTare: driverStated,
      secondAt,
    })
    .where(eq(schema.tickets.id, input.ticketId))
    .run();

  const completed = db.select().from(schema.tickets).where(eq(schema.tickets.id, input.ticketId)).get()!;
  writeSlipFile(completed.serial, getSlipText(completed.id));
  return completed;
}

function audit(ticketId: number, action: string, user: { sub?: number; username?: string }, detail?: string) {
  db.insert(schema.ticketAudit)
    .values({
      ticketId,
      action,
      userId: user.sub,
      username: user.username,
      detail,
      createdAt: nowIso(),
    })
    .run();
}

export function listPendingTickets() {
  return db.select().from(schema.tickets).where(eq(schema.tickets.status, "IN")).orderBy(desc(schema.tickets.id)).all();
}

export function listCancelReasons() {
  return db.select().from(schema.cancelReasons).all();
}

function normalizeCancelReason(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  const code = trimmed.split(/\s+/)[0]!.toUpperCase();
  const row = db.select().from(schema.cancelReasons).where(eq(schema.cancelReasons.code, code)).get();
  if (row) return row.code;
  return trimmed;
}

export function cancelTicket(ticketId: number, reason: string, user: { sub: number; username: string }) {
  const t = db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) throw new TicketRuleError("Ticket not found");
  if (t.status === "C") throw new TicketRuleError("Ticket already cancelled");
  if (!reason.trim()) throw new TicketRuleError("Enter reason for cancellation");

  const reasonNorm = normalizeCancelReason(reason);
  db.update(schema.tickets)
    .set({
      status: "C",
      amount: 0,
      cancelReason: reasonNorm,
      cancelledAt: nowIso(),
    })
    .where(eq(schema.tickets.id, ticketId))
    .run();
  audit(ticketId, "CANCEL", user, reasonNorm);
  return db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get()!;
}

export function restartFirstWeight(
  vehicleNo: string,
  reason: string,
  user: { sub: number; username: string; role: string },
) {
  if (user.role !== "manager" && user.role !== "owner") {
    throw new TicketRuleError("Manager password required");
  }
  const v = vehicleNo.trim().toUpperCase();
  const pending = db
    .select()
    .from(schema.tickets)
    .where(and(eq(schema.tickets.vehicleNo, v), eq(schema.tickets.status, "IN")))
    .get();
  if (!pending) throw new TicketRuleError("No pending ticket for this vehicle");
  const reasonNorm = normalizeCancelReason(reason || "MGR01");
  cancelTicket(pending.id, reasonNorm, user);
  audit(pending.id, "RESTART_FIRST", user, reasonNorm);
  return { voidedTicketId: pending.id };
}

export function reprintTicket(ticketId: number, user: { sub: number; username: string; role: string }) {
  if (user.role !== "manager" && user.role !== "owner") {
    throw new TicketRuleError("Manager required for reprint");
  }
  const t = db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) throw new TicketRuleError("Ticket not found");
  if (t.status === "C") throw new TicketRuleError("Cancelled slip cannot be reprinted");
  if (t.status !== "OUT") throw new TicketRuleError("Only completed slips can be reprinted");

  const count = (t.reprintCount ?? 0) + 1;
  db.update(schema.tickets).set({ reprintCount: count }).where(eq(schema.tickets.id, ticketId)).run();
  audit(ticketId, "REPRINT", user, `count=${count}`);
  const text = getSlipText(ticketId, true);
  const path = writeSlipFile(`${t.serial}-DUP${count}`, text);
  return { slip: text, slipFile: path, reprintCount: count };
}

export function getSlipText(ticketId: number, duplicateStamp = false): string {
  const t = db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) throw new TicketRuleError("Ticket not found");
  if (t.status === "C") throw new TicketRuleError("Cancelled slip cannot be printed");
  return formatSlipText({
    serial: t.serial,
    vehicleNo: t.vehicleNo,
    productName: t.productName,
    status: t.status,
    firstAt: t.firstAt,
    secondAt: t.secondAt ?? undefined,
    firstWeightKg: t.firstWeightKg,
    secondWeightKg: t.secondWeightKg ?? undefined,
    grossKg: t.grossKg ?? undefined,
    tareKg: t.tareKg ?? undefined,
    netKg: t.netKg ?? undefined,
    driverStatedTare: t.driverStatedTare ?? false,
    duplicateStamp,
  });
}

export function markSlipPrinted(ticketId: number): string {
  const t = db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) throw new TicketRuleError("Ticket not found");
  db.update(schema.tickets)
    .set({ slipPrintedAt: nowIso() })
    .where(eq(schema.tickets.id, ticketId))
    .run();
  return writeSlipFile(t.serial, getSlipText(ticketId));
}

export function listRecentTickets(limit = 20) {
  return db.select().from(schema.tickets).orderBy(desc(schema.tickets.id)).limit(limit).all();
}

function resolveCancelReasonDisplay(
  reason: string | null | undefined,
  reasonByCode: Map<string, string>,
): { code: string | null; label: string | null } {
  if (!reason?.trim()) return { code: null, label: null };
  const trimmed = reason.trim();
  const code = trimmed.split(/\s+/)[0]!.toUpperCase();
  const masterLabel = reasonByCode.get(code);
  if (masterLabel) return { code, label: masterLabel };
  return { code: null, label: trimmed };
}

const reasonByCodeCache = () => new Map(listCancelReasons().map((r) => [r.code, r.label]));

function enrichTicketForOwner(t: (typeof schema.tickets.$inferSelect)) {
  const reasonByCode = reasonByCodeCache();
  const control = db
    .select()
    .from(schema.ticketAudit)
    .where(eq(schema.ticketAudit.ticketId, t.id))
    .orderBy(desc(schema.ticketAudit.createdAt))
    .all()
    .filter((a) => a.action === "CANCEL" || a.action === "RESTART_FIRST");

  const display = resolveCancelReasonDisplay(t.cancelReason, reasonByCode);
  let ownerSummary: string | null = null;
  if (t.status === "C") {
    const restart = control.find((a) => a.action === "RESTART_FIRST");
    const cancel = control.find((a) => a.action === "CANCEL");
    const who = restart?.username ?? cancel?.username;
    const text = display.label ?? t.cancelReason ?? "No reason recorded";
    if (restart) {
      ownerSummary = `First weight retested${who ? ` by ${who}` : ""}: ${text}`;
    } else {
      ownerSummary = `Cancelled${who ? ` by ${who}` : ""}: ${text}`;
    }
  }

  return {
    ...t,
    cancelReasonCode: display.code,
    cancelReasonLabel: display.label,
    cancelledAt: t.cancelledAt ?? null,
    controlEvents: control.map((a) => ({
      action: a.action,
      detail: a.detail,
      username: a.username,
      at: a.createdAt,
    })),
    ownerSummary,
  };
}

/** Recent tickets plus cancel / first-weight-retest context for owner portal. */
export function listRecentTicketsForOwner(limit = 20) {
  return listRecentTickets(limit).map(enrichTicketForOwner);
}

function parseWhen(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function inRange(iso: string | null | undefined, start: Date, end: Date): boolean {
  const d = parseWhen(iso);
  if (!d) return false;
  return d >= start && d <= end;
}

/** Ticket had first weight, completion, or cancel in the window. */
function ticketActiveInPeriod(
  t: (typeof schema.tickets.$inferSelect),
  start: Date,
  end: Date,
): boolean {
  if (inRange(t.firstAt, start, end)) return true;
  if (inRange(t.secondAt, start, end)) return true;
  if (inRange(t.cancelledAt, start, end)) return true;
  return false;
}

export function getOwnerDashboard(period: OwnerPeriod = "today", scanLimit = 800, calendarDate?: string) {
  const { start, end, label } =
    calendarDate?.match(/^\d{4}-\d{2}-\d{2}$/) ? ownerCalendarDayBounds(calendarDate) : ownerPeriodBounds(period);
  const raw = db.select().from(schema.tickets).orderBy(desc(schema.tickets.id)).limit(scanLimit).all();
  const inPeriod = raw.filter((t) => ticketActiveInPeriod(t, start, end));
  const tickets = inPeriod.map(enrichTicketForOwner);

  const bounds = resolveOwnerRevenueBounds({ period: calendarDate ? undefined : period, date: calendarDate });
  const payments = buildPaymentReport(bounds, inPeriod);
  const shifts = shiftsForOwnerReport(bounds);

  let completed = 0;
  let netKg = 0;
  let cancelled = 0;
  let firstWeighings = 0;

  for (const t of inPeriod) {
    if (inRange(t.firstAt, start, end)) firstWeighings += 1;
    if (t.status === "OUT" && inRange(t.secondAt, start, end)) {
      completed += 1;
      netKg += t.netKg ?? 0;
    }
    if (t.status === "C" && inRange(t.cancelledAt, start, end)) {
      cancelled += 1;
    }
  }

  const pendingOnYard = !calendarDate && period === "today" ? listPendingTickets().length : null;

  return {
    outletCode: outletCode(),
    generatedAt: nowIso(),
    period: calendarDate ? "today" : period,
    periodLabel: label,
    calendarDate: calendarDate ?? null,
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    payments,
    shifts,
    summary: {
      pendingOnYard,
      completed,
      netKg,
      cancelled,
      firstWeighings,
    },
    tickets,
  };
}

export function ownerUpdateTicket(
  ticketId: number,
  input: { vehicleNo?: string; productId?: number },
  user: { sub: number; username: string; role: string },
) {
  if (user.role !== "owner") {
    throw new TicketRuleError("Owner access required to edit");
  }
  const t = db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) throw new TicketRuleError("Ticket not found");
  if (t.status === "C") throw new TicketRuleError("Cancelled ticket cannot be edited");

  const patch: Partial<typeof schema.tickets.$inferInsert> = {};
  if (input.vehicleNo?.trim()) {
    patch.vehicleNo = input.vehicleNo.trim().toUpperCase();
  }
  if (input.productId != null && t.status === "IN") {
    const product = db.select().from(schema.products).where(eq(schema.products.id, input.productId)).get();
    if (!product?.active) throw new TicketRuleError("Invalid product");
    patch.productId = product.id;
    patch.productCode = product.code;
    patch.productName = product.name;
  }

  if (Object.keys(patch).length === 0) {
    throw new TicketRuleError("Nothing to update");
  }

  db.update(schema.tickets).set(patch).where(eq(schema.tickets.id, ticketId)).run();
  audit(ticketId, "OWNER_EDIT", user, JSON.stringify(patch));
  return enrichTicketForOwner(db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get()!);
}

export function deleteTicketPermanently(ticketId: number, user: { sub: number; username: string; role: string }) {
  if (user.role !== "owner") {
    throw new TicketRuleError("Owner access required to delete");
  }
  const t = db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) throw new TicketRuleError("Ticket not found");

  audit(ticketId, "DELETE", user, t.serial);
  db.delete(schema.tickets).where(eq(schema.tickets.id, ticketId)).run();
  return { deleted: true, serial: t.serial };
}

export function ruleErrorStatus(err: unknown): number {
  return err instanceof TicketRuleError ? 400 : 500;
}
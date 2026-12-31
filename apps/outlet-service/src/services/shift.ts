import { desc, eq } from "drizzle-orm";
import {
  expectedCashInDrawerPaise,
  safeTransferredPaise,
  totalSalesPaise,
  type DrawerLine,
  type PaymentMethod,
} from "@weighbridge/module-payments";
import { db } from "../db/index.js";
import * as schema from "../db/schema.js";

export class ShiftRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ShiftRuleError";
  }
}

function nowIso() {
  return new Date().toISOString();
}

function ratePaisePerTon(): number {
  return Math.max(0, Number(process.env.RATE_PAISE_PER_TON ?? 0) || 0);
}

export function getRatePaisePerTon() {
  return ratePaisePerTon();
}

export function getOpenShift() {
  return db.select().from(schema.shifts).where(eq(schema.shifts.status, "open")).get() ?? null;
}

function drawerLinesForShift(shiftId: number): DrawerLine[] {
  const entries = db
    .select()
    .from(schema.drawerEntries)
    .where(eq(schema.drawerEntries.shiftId, shiftId))
    .all();
  const safe = db
    .select()
    .from(schema.safeTransfers)
    .where(eq(schema.safeTransfers.shiftId, shiftId))
    .all();
  const lines: DrawerLine[] = entries.map((e) => ({
    kind: e.kind as DrawerLine["kind"],
    amountPaise: e.amountPaise,
    paymentMethod: (e.paymentMethod as PaymentMethod | null) ?? null,
  }));
  for (const s of safe) {
    lines.push({ kind: "safe_out", amountPaise: s.amountPaise });
  }
  return lines;
}

export function openShift(
  openingFloatPaise: number,
  user: { sub: number; username: string; role: string },
) {
  if (!["operator", "manager", "owner"].includes(user.role)) {
    throw new ShiftRuleError("Cannot open shift");
  }
  if (getOpenShift()) throw new ShiftRuleError("A shift is already open");
  if (openingFloatPaise < 0) throw new ShiftRuleError("Opening float cannot be negative");

  const openedAt = nowIso();
  const ins = db
    .insert(schema.shifts)
    .values({
      status: "open",
      openedAt,
      openedByUserId: user.sub,
      openedByUsername: user.username,
      openingFloatPaise,
    })
    .run();
  const shiftId = Number(ins.lastInsertRowid);
  db.insert(schema.drawerEntries).values({
    shiftId,
    kind: "opening",
    amountPaise: openingFloatPaise,
    userId: user.sub,
    username: user.username,
    createdAt: openedAt,
  }).run();

  return db.select().from(schema.shifts).where(eq(schema.shifts.id, shiftId)).get()!;
}

export function closeShift(
  declaredCashPaise: number,
  notes: string | undefined,
  user: { sub: number; username: string; role: string },
) {
  if (!["manager", "owner"].includes(user.role)) {
    throw new ShiftRuleError("Only manager or owner can close shift");
  }
  const shift = getOpenShift();
  if (!shift) throw new ShiftRuleError("No open shift");
  if (declaredCashPaise < 0) throw new ShiftRuleError("Declared cash cannot be negative");

  const lines = drawerLinesForShift(shift.id);
  const expected = expectedCashInDrawerPaise(lines);

  db.update(schema.shifts)
    .set({
      status: "closed",
      closedAt: nowIso(),
      closedByUserId: user.sub,
      closedByUsername: user.username,
      declaredCashPaise,
      closeNotes: notes ?? null,
    })
    .where(eq(schema.shifts.id, shift.id))
    .run();

  return {
    shift: db.select().from(schema.shifts).where(eq(schema.shifts.id, shift.id)).get()!,
    expectedCashPaise: expected,
    variancePaise: declaredCashPaise - expected,
    totalSalesPaise: totalSalesPaise(lines),
    safeTransferredPaise: safeTransferredPaise(lines),
  };
}

export function transferToSafe(
  amountPaise: number,
  note: string | undefined,
  user: { sub: number; username: string; role: string },
) {
  if (!["manager", "owner"].includes(user.role)) {
    throw new ShiftRuleError("Only manager or owner can transfer to safe");
  }
  const shift = getOpenShift();
  if (!shift) throw new ShiftRuleError("No open shift");
  if (amountPaise <= 0) throw new ShiftRuleError("Amount must be positive");

  const lines = drawerLinesForShift(shift.id);
  const cashNow = expectedCashInDrawerPaise(lines);
  if (amountPaise > cashNow) {
    throw new ShiftRuleError(`Cannot transfer more than drawer cash (${cashNow} paise)`);
  }

  db.insert(schema.safeTransfers).values({
    shiftId: shift.id,
    amountPaise,
    note: note ?? null,
    userId: user.sub,
    username: user.username,
    createdAt: nowIso(),
  }).run();

  return { transferredPaise: amountPaise, drawerCashRemainingPaise: cashNow - amountPaise };
}

export function addDrawerExpense(
  amountPaise: number,
  note: string,
  user: { sub: number; username: string; role: string },
) {
  const shift = getOpenShift();
  if (!shift) throw new ShiftRuleError("No open shift");
  if (amountPaise <= 0) throw new ShiftRuleError("Amount must be positive");
  if (!note.trim()) throw new ShiftRuleError("Expense note required");

  db.insert(schema.drawerEntries).values({
    shiftId: shift.id,
    kind: "expense",
    amountPaise,
    note: note.trim(),
    userId: user.sub,
    username: user.username,
    createdAt: nowIso(),
  }).run();
  return { ok: true };
}

export function addDrawerRecharge(
  amountPaise: number,
  note: string | undefined,
  user: { sub: number; username: string; role: string },
) {
  if (!["manager", "owner"].includes(user.role)) {
    throw new ShiftRuleError("Only manager or owner can add drawer recharge");
  }
  const shift = getOpenShift();
  if (!shift) throw new ShiftRuleError("No open shift");
  if (amountPaise <= 0) throw new ShiftRuleError("Amount must be positive");

  db.insert(schema.drawerEntries).values({
    shiftId: shift.id,
    kind: "recharge",
    amountPaise,
    note: note ?? null,
    userId: user.sub,
    username: user.username,
    createdAt: nowIso(),
  }).run();
  return { ok: true };
}

export function getShiftMoneyView(user: { role: string }, shiftId?: number) {
  const shift = shiftId
    ? db.select().from(schema.shifts).where(eq(schema.shifts.id, shiftId)).get()
    : getOpenShift();
  if (!shift) return { shift: null, drawer: null, safe: null };

  const lines = drawerLinesForShift(shift.id);
  const expectedCash = expectedCashInDrawerPaise(lines);
  const entries = db
    .select()
    .from(schema.drawerEntries)
    .where(eq(schema.drawerEntries.shiftId, shift.id))
  .all();

  const drawer = {
    openingFloatPaise: shift.openingFloatPaise,
    expectedCashPaise: expectedCash,
    totalSalesPaise: totalSalesPaise(lines),
    entries: entries.map((e) => ({
      id: e.id,
      kind: e.kind,
      amountPaise: e.amountPaise,
      paymentMethod: e.paymentMethod,
      ticketId: e.ticketId,
      note: e.note,
      username: e.username,
      createdAt: e.createdAt,
    })),
  };

  const isOperator = user.role === "operator";
  if (isOperator) {
    return { shift, drawer, safe: null };
  }

  const transfers = db
    .select()
    .from(schema.safeTransfers)
    .where(eq(schema.safeTransfers.shiftId, shift.id))
    .all();

  return {
    shift,
    drawer,
    safe: {
      transferredTotalPaise: safeTransferredPaise(lines),
      transfers,
    },
  };
}

export function shiftErrorStatus(err: unknown): number {
  return err instanceof ShiftRuleError ? 400 : 500;
}

export function listRecentClosedShifts(limit = 5) {
  return db
    .select()
    .from(schema.shifts)
    .where(eq(schema.shifts.status, "closed"))
    .orderBy(desc(schema.shifts.closedAt))
    .limit(limit)
    .all();
}
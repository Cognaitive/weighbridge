import { eq } from "drizzle-orm";
import { suggestAmountPaise, type PaymentMethod } from "@weighbridge/module-payments";
import { db } from "../db/index.js";
import * as schema from "../db/schema.js";
import { getOpenShift, getRatePaisePerTon, ShiftRuleError } from "./shift.js";

export class PaymentRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentRuleError";
  }
}

function nowIso() {
  return new Date().toISOString();
}

export function suggestTicketAmountPaise(netKg: number | null | undefined) {
  return suggestAmountPaise(netKg ?? 0, getRatePaisePerTon());
}

export function getTicketForSuggest(ticketId: number) {
  return db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get() ?? null;
}

export function recordTicketPayment(
  ticketId: number,
  input: { method: PaymentMethod; amountPaise: number; ref?: string },
  user: { sub: number; username: string; role: string },
) {
  if (!["operator", "manager", "owner"].includes(user.role)) {
    throw new PaymentRuleError("Cannot record payment");
  }
  const shift = getOpenShift();
  if (!shift) throw new PaymentRuleError("Open a shift before recording payments");

  const t = db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) throw new PaymentRuleError("Ticket not found");
  if (t.status !== "OUT") throw new PaymentRuleError("Payment only on completed (OUT) tickets");
  if (t.paymentRecordedAt) throw new PaymentRuleError("Payment already recorded for this slip");

  let amountPaise = input.amountPaise;
  if (amountPaise <= 0) {
    const suggested = suggestTicketAmountPaise(t.netKg);
    if (suggested <= 0 && input.method === "cash") {
      throw new PaymentRuleError("Enter amount or set RATE_PAISE_PER_TON in .env");
    }
    amountPaise = suggested;
  }

  if (input.method === "cash" && amountPaise <= 0) {
    throw new PaymentRuleError("Cash payment needs a positive amount");
  }

  const at = nowIso();
  db.update(schema.tickets)
    .set({
      amount: amountPaise,
      paymentMethod: input.method,
      paymentRecordedAt: at,
      shiftId: shift.id,
      paymentRef: input.ref?.trim() || null,
    })
    .where(eq(schema.tickets.id, ticketId))
    .run();

  db.insert(schema.drawerEntries).values({
    shiftId: shift.id,
    kind: "sale",
    amountPaise,
    paymentMethod: input.method,
    ticketId,
    note: input.ref?.trim() || null,
    userId: user.sub,
    username: user.username,
    createdAt: at,
  }).run();

  return db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get()!;
}

export function paymentErrorStatus(err: unknown): number {
  if (err instanceof PaymentRuleError) return 400;
  if (err instanceof ShiftRuleError) return 400;
  return 500;
}
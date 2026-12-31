import { desc } from "drizzle-orm";
import type { PaymentMethod } from "@weighbridge/module-payments";
import { db } from "../db/index.js";
import * as schema from "../db/schema.js";
import { ownerCalendarDayBounds, ownerPeriodBounds, type OwnerPeriod } from "./owner-period.js";

type TicketRow = typeof schema.tickets.$inferSelect;

function inRange(iso: string | null | undefined, start: Date, end: Date): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= start.getTime() && t <= end.getTime();
}

export type OwnerRevenueBounds = { start: Date; end: Date; label: string; period?: OwnerPeriod; date?: string };

export function resolveOwnerRevenueBounds(input: {
  period?: OwnerPeriod;
  date?: string;
}): OwnerRevenueBounds {
  if (input.date?.match(/^\d{4}-\d{2}-\d{2}$/)) {
    const { start, end, label } = ownerCalendarDayBounds(input.date);
    return { start, end, label, date: input.date };
  }
  const period = input.period ?? "today";
  const { start, end, label } = ownerPeriodBounds(period);
  return { start, end, label, period };
}

export function buildPaymentReport(bounds: OwnerRevenueBounds, ticketRows: TicketRow[]) {
  const totalsByMethod: Record<PaymentMethod | "unpaid", number> = {
    cash: 0,
    card: 0,
    credit: 0,
    b2b: 0,
    unpaid: 0,
  };
  const paidLines: {
    ticketId: number;
    serial: string;
    vehicleNo: string;
    productName: string;
    netKg: number | null;
    amountPaise: number;
    paymentMethod: string;
    paidAt: string;
    paymentRef: string | null;
  }[] = [];

  const vehicles = new Set<string>();

  for (const t of ticketRows) {
    if (t.status === "OUT" && inRange(t.secondAt, bounds.start, bounds.end)) {
      vehicles.add(t.vehicleNo);
    }
    if (t.status === "IN" && inRange(t.firstAt, bounds.start, bounds.end)) {
      vehicles.add(t.vehicleNo);
    }
  }

  const paidInPeriod = ticketRows.filter(
    (t) => t.status === "OUT" && t.paymentRecordedAt && inRange(t.paymentRecordedAt, bounds.start, bounds.end),
  );

  for (const t of paidInPeriod) {
    const method = (t.paymentMethod ?? "cash") as PaymentMethod;
    const amt = t.amount ?? 0;
    if (method === "cash" || method === "card" || method === "credit" || method === "b2b") {
      totalsByMethod[method] += amt;
    }
    paidLines.push({
      ticketId: t.id,
      serial: t.serial,
      vehicleNo: t.vehicleNo,
      productName: t.productName,
      netKg: t.netKg,
      amountPaise: amt,
      paymentMethod: method,
      paidAt: t.paymentRecordedAt!,
      paymentRef: t.paymentRef ?? null,
    });
  }

  const unpaidOut = ticketRows.filter(
    (t) =>
      t.status === "OUT" &&
      !t.paymentRecordedAt &&
      inRange(t.secondAt, bounds.start, bounds.end),
  );
  totalsByMethod.unpaid = 0;

  paidLines.sort((a, b) => b.paidAt.localeCompare(a.paidAt));

  const totalCollectedPaise =
    totalsByMethod.cash + totalsByMethod.card + totalsByMethod.credit + totalsByMethod.b2b;

  return {
    totalsByMethod,
    totalCollectedPaise,
    paidCount: paidLines.length,
    unpaidOutCount: unpaidOut.length,
    vehicleCount: vehicles.size,
    paidTickets: paidLines,
    unpaidTickets: unpaidOut.map((t) => ({
      ticketId: t.id,
      serial: t.serial,
      vehicleNo: t.vehicleNo,
      netKg: t.netKg,
      completedAt: t.secondAt,
    })),
  };
}

export function shiftsForOwnerReport(bounds: OwnerRevenueBounds) {
  const all = db.select().from(schema.shifts).orderBy(desc(schema.shifts.id)).limit(100).all();
  const inPeriod = all.filter(
    (s) => inRange(s.openedAt, bounds.start, bounds.end) || inRange(s.closedAt, bounds.start, bounds.end),
  );

  const openNow = all.find((s) => s.status === "open");

  return {
    openShift: openNow
      ? {
          id: openNow.id,
          openedAt: openNow.openedAt,
          openedByUsername: openNow.openedByUsername,
          openingFloatPaise: openNow.openingFloatPaise,
        }
      : null,
    shiftsInPeriod: inPeriod.map((s) => ({
      id: s.id,
      status: s.status,
      openedAt: s.openedAt,
      closedAt: s.closedAt,
      openedByUsername: s.openedByUsername,
      closedByUsername: s.closedByUsername,
      openingFloatPaise: s.openingFloatPaise,
      declaredCashPaise: s.declaredCashPaise,
      closeNotes: s.closeNotes,
    })),
  };
}
import { desc, inArray } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import type { OwnerPeriod } from "./tickets.js";
import { listRecentTicketsForOwner, ownerPeriodBounds } from "./tickets.js";
import { unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

/** Days 1–15 of each calendar month are kept; day 16–end are removed after that month ends. */
export function retentionWarnDaysBeforeMonthEnd(): number {
  return Math.max(1, Number(process.env.DATA_RETENTION_WARN_DAYS ?? 3) || 3);
}

type TicketRow = typeof schema.tickets.$inferSelect;

export function ticketLastActivityIso(t: TicketRow): string {
  const times = [t.firstAt, t.secondAt, t.cancelledAt].filter(Boolean).map((x) => new Date(x!).getTime());
  return new Date(Math.max(...times)).toISOString();
}

function ticketLastActivityDate(t: TicketRow): Date {
  return new Date(ticketLastActivityIso(t));
}

function yearMonth(d: Date): number {
  return d.getFullYear() * 12 + d.getMonth();
}

function lastDayOfMonth(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** Remove slips whose last activity was on day 16+ once that calendar month is over. Days 1–15 are kept. */
export function shouldPurgeTicket(lastActivity: Date, now: Date): boolean {
  if (lastActivity.getDate() <= 15) return false;
  return yearMonth(lastActivity) < yearMonth(now);
}

export function getRetentionStatus() {
  const warnDays = retentionWarnDaysBeforeMonthEnd();
  const now = new Date();
  const lastDay = lastDayOfMonth(now);
  const daysUntilMonthEnd = lastDay - now.getDate();
  const inMonthEndWarning = daysUntilMonthEnd < warnDays;

  const all = db.select().from(schema.tickets).orderBy(desc(schema.tickets.id)).all();
  let purgeNow = 0;
  let secondHalfThisMonth = 0;

  for (const t of all) {
    const last = ticketLastActivityDate(t);
    if (shouldPurgeTicket(last, now)) purgeNow += 1;
    if (yearMonth(last) === yearMonth(now) && last.getDate() >= 16) secondHalfThisMonth += 1;
  }

  let message: string | null = null;
  if (inMonthEndWarning && secondHalfThisMonth > 0) {
    message = `${secondHalfThisMonth} ticket(s) from the 16th onward this month will be removed when the month ends. Days 1–15 are kept on this PC. Export if you need a copy.`;
  } else if (purgeNow > 0) {
    message = `${purgeNow} ticket(s) from day 16–end of finished month(s) will be removed on the next cleanup. Days 1–15 of each month are kept.`;
  }

  const showNotice = purgeNow > 0 || (inMonthEndWarning && secondHalfThisMonth > 0);

  return {
    retentionMode: "calendar_half_month" as const,
    keptDayRange: "1–15",
    purgedDayRange: "16–end of month",
    warnDaysBeforeMonthEnd: warnDays,
    daysUntilMonthEnd,
    inMonthEndWarning,
    ticketsPurgedOnNextRun: purgeNow,
    ticketsSecondHalfCurrentMonth: secondHalfThisMonth,
    showNotice,
    message,
    retentionDays: 15,
    warnDaysBeforePurge: warnDays,
    ticketsInWarningWindow: inMonthEndWarning ? secondHalfThisMonth : 0,
    soonestPurgeDays: inMonthEndWarning ? daysUntilMonthEnd + 1 : null,
  };
}

export async function runRetentionPurge(): Promise<number> {
  const now = new Date();
  const all = db.select().from(schema.tickets).all();
  const toDrop = all.filter((t) => shouldPurgeTicket(ticketLastActivityDate(t), now));
  if (toDrop.length === 0) return 0;

  const ids = toDrop.map((t) => t.id);
  db.delete(schema.ticketAudit).where(inArray(schema.ticketAudit.ticketId, ids)).run();
  db.delete(schema.tickets).where(inArray(schema.tickets.id, ids)).run();

  for (const t of toDrop) {
    const base = path.join(process.cwd(), "data", "slips");
    for (const name of [`${t.serial}.txt`, `${t.serial}-DUP1.txt`, `${t.serial}-DUP2.txt`]) {
      const p = path.join(base, name);
      if (existsSync(p)) await unlink(p).catch(() => undefined);
    }
  }
  return toDrop.length;
}

function csvEscape(v: string | number | null | undefined): string {
  const s = v == null ? "" : String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildOwnerExportCsv(period: OwnerPeriod = "last15"): string {
  const { start, end } = ownerPeriodBounds(period);
  const rows = listRecentTicketsForOwner(2000).filter((t) => {
    const last = ticketLastActivityDate(t as TicketRow).getTime();
    return last >= start.getTime() && last <= end.getTime();
  });

  const header = [
    "serial",
    "vehicleNo",
    "productName",
    "status",
    "firstWeightKg",
    "netKg",
    "amountPaise",
    "paymentMethod",
    "paymentRecordedAt",
    "paymentRef",
    "firstAt",
    "secondAt",
    "cancelledAt",
    "cancelReason",
    "ownerNote",
  ];
  const lines = [header.join(",")];
  for (const t of rows) {
    lines.push(
      [
        csvEscape(t.serial),
        csvEscape(t.vehicleNo),
        csvEscape(t.productName),
        csvEscape(t.status),
        csvEscape(t.firstWeightKg),
        csvEscape(t.netKg),
        csvEscape(t.amount),
        csvEscape(t.paymentMethod),
        csvEscape(t.paymentRecordedAt),
        csvEscape(t.paymentRef),
        csvEscape(t.firstAt),
        csvEscape(t.secondAt),
        csvEscape(t.cancelledAt),
        csvEscape(t.cancelReason),
        csvEscape(t.ownerSummary),
      ].join(","),
    );
  }
  return lines.join("\n");
}
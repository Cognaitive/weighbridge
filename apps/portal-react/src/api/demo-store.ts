import type {
  DrawerEntryRow,
  OwnerDashboard,
  OwnerPeriod,
  Product,
  ShiftMoneyView,
  ShiftRecord,
  TicketRow,
} from "./client";

const KEY = "wb_demo_state_v2";

export const DEMO_PRODUCTS: Product[] = [
  { id: 1, code: "SCRAP", name: "Scrap" },
  { id: 2, code: "LOHA", name: "Loha" },
  { id: 3, code: "PARCHUN", name: "Parchun" },
];

export const CANCEL_REASONS = [
  { code: "GST01", label: "Wrong vehicle entered" },
  { code: "GST02", label: "Wrong product" },
  { code: "GST03", label: "Weighing error" },
  { code: "MGR01", label: "Manager restarted first weight" },
  { code: "1", label: "Wrong vehicle number" },
  { code: "2", label: "Man on the kanta" },
  { code: "3", label: "Charges incorrect" },
  { code: "4", label: "Did not come for second weight" },
  { code: "5", label: "Other vehicle weight" },
  { code: "6", label: "Material incorrect" },
  { code: "7", label: "Weight not correct" },
  { code: "8", label: "Weight change due to rain" },
  { code: "9", label: "S.No. was already allotted" },
  { code: "10", label: "Weight change due to diesel input" },
];

export const MOCK_PLATES = ["DL01AB1234", "RJ14CD5678", "HR26EF9012", "UP16GH4455"];

type Transfer = { id: number; amountPaise: number; note?: string | null; username: string; createdAt: string };

export type DemoState = {
  tickets: TicketRow[];
  entries: DrawerEntryRow[];
  transfers: Transfer[];
  closedShifts: ShiftRecord[];
  shift: ShiftRecord | null;
  nextTicketId: number;
  nextEntryId: number;
  nextSerial: number;
};

function seed(): DemoState {
  const now = Date.now();
  const openedAt = new Date(now - 4 * 3600000).toISOString();
  const firstAt = new Date(now - 3 * 3600000).toISOString();
  const secondAt = new Date(now - 2.5 * 3600000).toISOString();
  const cancelledAt = new Date(now - 2 * 3600000).toISOString();
  return {
    nextTicketId: 104,
    nextEntryId: 2,
    nextSerial: 4,
    shift: {
      id: 1,
      status: "open",
      openedAt,
      openingFloatPaise: 50000,
      openedByUsername: "manager",
      declaredCashPaise: null,
    },
    closedShifts: [],
    transfers: [],
    entries: [
      {
        id: 1,
        kind: "sale",
        amountPaise: 421000,
        paymentMethod: "cash",
        ticketId: 102,
        note: "WB-DEMO-002",
        username: "operator",
        createdAt: secondAt,
      },
    ],
    tickets: [
      {
        id: 101,
        serial: "WB-DEMO-001",
        vehicleNo: "DL01AB1234",
        productId: 1,
        productName: "Scrap",
        status: "IN",
        firstWeightKg: 12480,
        grossKg: null,
        netKg: null,
        firstAt,
        secondAt: null,
        reprintCount: 0,
        amount: 0,
        paymentMethod: null,
      },
      {
        id: 102,
        serial: "WB-DEMO-002",
        vehicleNo: "RJ14CD5678",
        productId: 2,
        productName: "Loha",
        status: "OUT",
        firstWeightKg: 15200,
        grossKg: 23620,
        netKg: 8420,
        firstAt,
        secondAt,
        reprintCount: 0,
        amount: 421000,
        paymentMethod: "cash",
        paymentRecordedAt: secondAt,
        paymentRef: "CASH-102",
      },
      {
        id: 103,
        serial: "WB-DEMO-003",
        vehicleNo: "HR26EF9012",
        productId: 1,
        productName: "Scrap",
        status: "C",
        firstWeightKg: 11000,
        grossKg: null,
        netKg: null,
        firstAt,
        secondAt: null,
        cancelReason: "4",
        cancelReasonCode: "4",
        cancelReasonLabel: "Did not come for second weight",
        cancelledAt,
        ownerSummary: "Cancelled — Did not come for second weight",
        reprintCount: 0,
      },
    ],
  };
}

function save(state: DemoState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch {
    /* seed */
  }
  const s = seed();
  save(s);
  return s;
}

function mutate(fn: (s: DemoState) => void): DemoState {
  const s = loadDemoState();
  fn(s);
  save(s);
  return s;
}

function productName(id?: number) {
  return DEMO_PRODUCTS.find((p) => p.id === id)?.name ?? "—";
}

function reasonLabel(code: string) {
  return CANCEL_REASONS.find((r) => r.code === code)?.label ?? code;
}

export function readingsStable(readings: number[]) {
  if (readings.length < 8) return false;
  const slice = readings.slice(-8);
  return Math.max(...slice) - Math.min(...slice) <= 10;
}

export function demoFirstWeight(input: { vehicleNo: string; productId: number; readings: number[]; username: string }) {
  if (!readingsStable(input.readings)) throw new Error("Weight is not stable (need 8 readings within 10 kg)");
  const vehicleNo = input.vehicleNo.trim().toUpperCase();
  if (!vehicleNo) throw new Error("Enter vehicle number");
  const kg = input.readings[input.readings.length - 1];
  let created: TicketRow | null = null;
  mutate((s) => {
    if (s.tickets.some((t) => t.status === "IN" && t.vehicleNo === vehicleNo)) {
      throw new Error("This vehicle already has a first weight on yard");
    }
    created = {
      id: s.nextTicketId++,
      serial: `WB-DEMO-${String(s.nextSerial++).padStart(3, "0")}`,
      vehicleNo,
      productId: input.productId,
      productName: productName(input.productId),
      status: "IN",
      firstWeightKg: kg,
      grossKg: null,
      netKg: null,
      firstAt: new Date().toISOString(),
      secondAt: null,
      reprintCount: 0,
      amount: 0,
      paymentMethod: null,
    };
    s.tickets.unshift(created);
  });
  return created!;
}

export function demoSecondWeight(input: { ticketId: number; readings: number[] }) {
  if (!readingsStable(input.readings)) throw new Error("Weight is not stable (need 8 readings within 10 kg)");
  const kg = input.readings[input.readings.length - 1];
  let ticket: TicketRow | null = null;
  mutate((s) => {
    const t = s.tickets.find((x) => x.id === input.ticketId);
    if (!t || t.status !== "IN") throw new Error("Select a pending ticket");
    const first = t.firstWeightKg ?? 0;
    const gross = Math.max(first, kg);
    const tare = Math.min(first, kg);
    t.grossKg = gross;
    t.netKg = gross - tare;
    t.secondAt = new Date().toISOString();
    t.status = "OUT";
    ticket = t;
  });
  return ticket!;
}

export function demoPay(input: {
  ticketId: number;
  method: string;
  amountPaise: number;
  ref?: string;
  username: string;
}) {
  mutate((s) => {
    if (!s.shift || s.shift.status !== "open") throw new Error("Open a shift to accept payments");
    const t = s.tickets.find((x) => x.id === input.ticketId);
    if (!t || t.status !== "OUT") throw new Error("Complete second weight before payment");
    t.amount = input.amountPaise;
    t.paymentMethod = input.method;
    t.paymentRecordedAt = new Date().toISOString();
    t.paymentRef = input.ref || `${input.method.toUpperCase()}-${t.id}`;
    s.entries.push({
      id: s.nextEntryId++,
      kind: "sale",
      amountPaise: input.amountPaise,
      paymentMethod: input.method,
      ticketId: t.id,
      note: t.serial,
      username: input.username,
      createdAt: t.paymentRecordedAt,
    });
  });
}

export function demoCancel(id: number, reason: string) {
  mutate((s) => {
    const t = s.tickets.find((x) => x.id === id);
    if (!t || t.status === "C") throw new Error("Ticket not found");
    t.status = "C";
    t.cancelReason = reason;
    t.cancelReasonCode = reason;
    t.cancelReasonLabel = reasonLabel(reason);
    t.cancelledAt = new Date().toISOString();
    t.ownerSummary = `Cancelled — ${t.cancelReasonLabel}`;
  });
}

export function demoRestartFirst(id: number) {
  mutate((s) => {
    const t = s.tickets.find((x) => x.id === id);
    if (!t || t.status !== "IN") throw new Error("Only on-yard tickets can be restarted");
    t.status = "C";
    t.cancelReason = "MGR01";
    t.cancelReasonCode = "MGR01";
    t.cancelReasonLabel = reasonLabel("MGR01");
    t.cancelledAt = new Date().toISOString();
    t.ownerSummary = "Cancelled — Manager restarted first weight";
  });
}

export function demoReprint(id: number) {
  mutate((s) => {
    const t = s.tickets.find((x) => x.id === id);
    if (!t) throw new Error("Ticket not found");
    t.reprintCount = (t.reprintCount ?? 0) + 1;
  });
}

export function demoDelete(id: number) {
  mutate((s) => {
    s.tickets = s.tickets.filter((t) => t.id !== id);
  });
}

export function demoPatch(id: number, body: { vehicleNo?: string; productId?: number }) {
  let ticket: TicketRow | null = null;
  mutate((s) => {
    const t = s.tickets.find((x) => x.id === id);
    if (!t) throw new Error("Ticket not found");
    if (body.vehicleNo) t.vehicleNo = body.vehicleNo.trim().toUpperCase();
    if (body.productId != null && t.status === "IN") {
      t.productId = body.productId;
      t.productName = productName(body.productId);
    }
    ticket = t;
  });
  return { ticket: ticket! };
}

export function demoOpenShift(openingFloatPaise: number, username: string) {
  mutate((s) => {
    if (s.shift?.status === "open") throw new Error("A shift is already open");
    s.shift = {
      id: (s.closedShifts[0]?.id ?? 1) + 1,
      status: "open",
      openedAt: new Date().toISOString(),
      openingFloatPaise,
      openedByUsername: username,
      declaredCashPaise: null,
    };
    s.entries = [];
    s.transfers = [];
  });
}

export function demoCloseShift(declaredCashPaise: number, username: string) {
  const view = demoShiftView();
  const expected = view.drawer?.expectedCashPaise ?? 0;
  mutate((s) => {
    if (!s.shift) throw new Error("No open shift");
    s.shift.status = "closed";
    s.shift.closedAt = new Date().toISOString();
    s.shift.declaredCashPaise = declaredCashPaise;
    s.shift.closedByUsername = username;
    s.closedShifts.unshift(s.shift);
    s.shift = null;
  });
  return { expectedCashPaise: expected, variancePaise: declaredCashPaise - expected, shift: loadDemoState().closedShifts[0] };
}

export function demoRecharge(amountPaise: number, username: string, note?: string) {
  mutate((s) => {
    if (!s.shift) throw new Error("No open shift");
    s.entries.push({
      id: s.nextEntryId++,
      kind: "recharge",
      amountPaise,
      username,
      note: note ?? "Drawer recharge",
      createdAt: new Date().toISOString(),
    });
  });
}

export function demoTransferSafe(amountPaise: number, username: string, note?: string) {
  mutate((s) => {
    if (!s.shift) throw new Error("No open shift");
    s.transfers.push({
      id: s.nextEntryId++,
      amountPaise,
      username,
      note: note ?? null,
      createdAt: new Date().toISOString(),
    });
  });
}

export function demoShiftView(): ShiftMoneyView {
  const s = loadDemoState();
  if (!s.shift) return { shift: null, drawer: null, safe: { transferredTotalPaise: 0, transfers: [] } };
  const sales = s.entries.filter((e) => e.kind === "sale").reduce((n, e) => n + e.amountPaise, 0);
  const cashSales = s.entries.filter((e) => e.kind === "sale" && e.paymentMethod === "cash").reduce((n, e) => n + e.amountPaise, 0);
  const recharges = s.entries.filter((e) => e.kind === "recharge").reduce((n, e) => n + e.amountPaise, 0);
  const safeMoved = s.transfers.reduce((n, e) => n + e.amountPaise, 0);
  return {
    shift: s.shift,
    drawer: {
      openingFloatPaise: s.shift.openingFloatPaise,
      expectedCashPaise: s.shift.openingFloatPaise + cashSales + recharges - safeMoved,
      totalSalesPaise: sales,
      entries: [...s.entries].reverse(),
    },
    safe: { transferredTotalPaise: safeMoved, transfers: [...s.transfers].reverse() },
  };
}

function periodBounds(period: OwnerPeriod, calendarDate?: string) {
  const now = new Date();
  if (calendarDate) {
    return { start: `${calendarDate}T00:00:00.000Z`, end: `${calendarDate}T23:59:59.999Z`, label: calendarDate };
  }
  const labels: Record<OwnerPeriod, string> = {
    today: "Today",
    yesterday: "Yesterday",
    last3: "Last 3 days",
    last7: "Last 7 days",
    last15: "Last 15 days",
  };
  const end = now;
  const start = new Date(now);
  if (period === "yesterday") {
    start.setDate(start.getDate() - 1);
    start.setHours(0, 0, 0, 0);
    const yEnd = new Date(start);
    yEnd.setHours(23, 59, 59, 999);
    return { start: start.toISOString(), end: yEnd.toISOString(), label: labels[period] };
  }
  const days = period === "today" ? 0 : period === "last3" ? 2 : period === "last7" ? 6 : 14;
  start.setDate(start.getDate() - days);
  start.setHours(0, 0, 0, 0);
  return { start: start.toISOString(), end: end.toISOString(), label: labels[period] };
}

export function demoOwnerDashboard(period: OwnerPeriod = "today", calendarDate?: string): OwnerDashboard {
  const s = loadDemoState();
  const { start, end, label } = periodBounds(period, calendarDate);
  const tickets = s.tickets.filter((t) => {
    const at = t.secondAt ?? t.cancelledAt ?? t.firstAt;
    return at != null && at >= start && at <= end;
  });
  const paid = tickets.filter((t) => t.status === "OUT" && (t.amount ?? 0) > 0);
  const totals = { cash: 0, card: 0, credit: 0, b2b: 0, unpaid: 0 };
  for (const t of paid) {
    const m = (t.paymentMethod ?? "cash") as keyof typeof totals;
    if (m in totals) totals[m] += t.amount ?? 0;
  }
  const unpaidOut = tickets.filter((t) => t.status === "OUT" && !(t.amount ?? 0));
  totals.unpaid = unpaidOut.length;
  const completed = tickets.filter((t) => t.status === "OUT");
  return {
    outletCode: "DEMO",
    generatedAt: new Date().toISOString(),
    period,
    periodLabel: label,
    calendarDate: calendarDate ?? null,
    periodStart: start,
    periodEnd: end,
    summary: {
      pendingOnYard: s.tickets.filter((t) => t.status === "IN").length,
      completed: completed.length,
      netKg: completed.reduce((n, t) => n + (t.netKg ?? 0), 0),
      cancelled: tickets.filter((t) => t.status === "C").length,
      firstWeighings: tickets.filter((t) => t.firstAt).length,
    },
    retention: {
      retentionDays: 15,
      warnDaysBeforePurge: 3,
      ticketsPurgedOnNextRun: 0,
      ticketsInWarningWindow: 0,
      soonestPurgeDays: null,
      showNotice: false,
      message: null,
    },
    tickets,
    payments: {
      totalsByMethod: totals,
      totalCollectedPaise: paid.reduce((n, t) => n + (t.amount ?? 0), 0),
      paidCount: paid.length,
      unpaidOutCount: unpaidOut.length,
      vehicleCount: new Set(tickets.map((t) => t.vehicleNo)).size,
      paidTickets: paid.map((t) => ({
        ticketId: t.id,
        serial: t.serial,
        vehicleNo: t.vehicleNo,
        productName: t.productName ?? "—",
        netKg: t.netKg,
        amountPaise: t.amount ?? 0,
        paymentMethod: t.paymentMethod ?? "cash",
        paidAt: t.paymentRecordedAt ?? t.secondAt ?? "",
        paymentRef: t.paymentRef ?? null,
      })),
      unpaidTickets: unpaidOut.map((t) => ({
        ticketId: t.id,
        serial: t.serial,
        vehicleNo: t.vehicleNo,
        netKg: t.netKg,
        completedAt: t.secondAt ?? null,
      })),
    },
    shifts: {
      openShift: s.shift
        ? {
            id: s.shift.id,
            openedAt: s.shift.openedAt,
            openingFloatPaise: s.shift.openingFloatPaise,
            openedByUsername: s.shift.openedByUsername,
          }
        : null,
      shiftsInPeriod: s.closedShifts.map((sh) => ({
        id: sh.id,
        status: sh.status,
        declaredCashPaise: sh.declaredCashPaise ?? null,
        openingFloatPaise: sh.openingFloatPaise,
        openedAt: sh.openedAt,
        closedAt: sh.closedAt ?? null,
      })),
    },
  };
}

export function demoExportCsv(period: OwnerPeriod) {
  const d = demoOwnerDashboard(period);
  const rows = [
    ["serial", "vehicle", "material", "status", "netKg", "amountPaise", "payment"].join(","),
    ...d.tickets.map((t) =>
      [t.serial, t.vehicleNo, t.productName, t.status, t.netKg ?? "", t.amount ?? 0, t.paymentMethod ?? ""].join(","),
    ),
  ];
  return new Blob([rows.join("\n")], { type: "text/csv" });
}

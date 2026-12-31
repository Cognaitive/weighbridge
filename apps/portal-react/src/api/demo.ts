import type { LoginUser, OwnerDashboard, OwnerPeriod, ShiftMoneyView } from "./client";

export const DEMO_ACCOUNTS = [
  { id: 1, username: "operator", password: "operator123", role: "operator", displayName: "Cabin Operator" },
  { id: 2, username: "manager", password: "manager123", role: "manager", displayName: "Shift Manager" },
  { id: 3, username: "owner", password: "owner123", role: "owner", displayName: "Owner" },
] as const;

export const DEMO_TOKEN_PREFIX = "demo:";

export function isDemoToken(token: string | null | undefined): boolean {
  return Boolean(token?.startsWith(DEMO_TOKEN_PREFIX));
}

export function demoLogin(username: string, password: string): { token: string; user: LoginUser } | null {
  const match = DEMO_ACCOUNTS.find((a) => a.username === username && a.password === password);
  if (!match) return null;
  return {
    token: `${DEMO_TOKEN_PREFIX}${match.username}`,
    user: {
      id: match.id,
      username: match.username,
      role: match.role,
      displayName: match.displayName,
    },
  };
}

const PERIOD_LABEL: Record<OwnerPeriod, string> = {
  today: "Today",
  yesterday: "Yesterday",
  last3: "Last 3 days",
  last7: "Last 7 days",
  last15: "Last 15 days",
};

export function demoOwnerDashboard(period: OwnerPeriod = "today", calendarDate?: string): OwnerDashboard {
  const now = new Date();
  const day = calendarDate ?? now.toISOString().slice(0, 10);
  const firstAt = `${day}T09:12:00.000Z`;
  const secondAt = `${day}T09:41:00.000Z`;

  return {
    outletCode: "DEMO",
    generatedAt: now.toISOString(),
    period,
    periodLabel: calendarDate ? calendarDate : PERIOD_LABEL[period],
    calendarDate: calendarDate ?? null,
    periodStart: `${day}T00:00:00.000Z`,
    periodEnd: `${day}T23:59:59.000Z`,
    summary: { pendingOnYard: 1, completed: 1, netKg: 8420, cancelled: 1, firstWeighings: 2 },
    retention: {
      retentionDays: 15,
      warnDaysBeforePurge: 3,
      ticketsPurgedOnNextRun: 0,
      ticketsInWarningWindow: 0,
      soonestPurgeDays: null,
      showNotice: false,
      message: null,
    },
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
        cancelReason: "GST03",
        cancelReasonCode: "GST03",
        cancelReasonLabel: "Vehicle left without second weight",
        cancelledAt: `${day}T10:05:00.000Z`,
        ownerSummary: "Cancelled — vehicle left without second weight",
        reprintCount: 0,
      },
    ],
    payments: {
      totalsByMethod: { cash: 421000, card: 0, credit: 0, b2b: 0, unpaid: 0 },
      totalCollectedPaise: 421000,
      paidCount: 1,
      unpaidOutCount: 0,
      vehicleCount: 2,
      paidTickets: [
        {
          ticketId: 102,
          serial: "WB-DEMO-002",
          vehicleNo: "RJ14CD5678",
          productName: "Loha",
          netKg: 8420,
          amountPaise: 421000,
          paymentMethod: "cash",
          paidAt: secondAt,
          paymentRef: "CASH-102",
        },
      ],
      unpaidTickets: [],
    },
    shifts: {
      openShift: {
        id: 1,
        openedAt: `${day}T08:00:00.000Z`,
        openingFloatPaise: 50000,
        openedByUsername: "manager",
      },
      shiftsInPeriod: [],
    },
  };
}

export function demoShiftView(): ShiftMoneyView {
  const day = new Date().toISOString().slice(0, 10);
  return {
    shift: {
      id: 1,
      status: "open",
      openedAt: `${day}T08:00:00.000Z`,
      openingFloatPaise: 50000,
      openedByUsername: "manager",
      declaredCashPaise: null,
    },
    drawer: {
      openingFloatPaise: 50000,
      expectedCashPaise: 471000,
      totalSalesPaise: 421000,
      entries: [
        {
          id: 1,
          kind: "sale",
          amountPaise: 421000,
          paymentMethod: "cash",
          ticketId: 102,
          note: "WB-DEMO-002",
          username: "operator",
          createdAt: `${day}T09:41:00.000Z`,
        },
      ],
    },
    safe: { transferredTotalPaise: 0, transfers: [] },
  };
}

export function demoUnavailable(): never {
  throw new Error("Demo mode — this action needs the cabin PC.");
}

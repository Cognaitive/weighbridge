import { LIVE_DEMO, demoLogin, isDemoToken } from "./demo";
import {
  DEMO_PRODUCTS,
  demoCancel,
  demoCloseShift,
  demoDelete,
  demoExportCsv,
  demoOpenShift,
  demoOwnerDashboard,
  demoPatch,
  demoRecharge,
  demoReprint,
  demoShiftView,
  demoTransferSafe,
  loadDemoState,
} from "./demo-store";

/** Empty = Vite proxy to outlet-service :3100 (avoids CORS). */
const API_BASE = import.meta.env.VITE_API_URL ?? "";

export const CABIN_URL = import.meta.env.VITE_CABIN_URL ?? "http://localhost:3100/cabin";

export type LoginUser = {
  id: number;
  username: string;
  role: string;
  displayName: string;
};

export type OwnerPeriod = "today" | "yesterday" | "last3" | "last7" | "last15";

export async function login(username: string, password: string) {
  const demo = demoLogin(username.trim(), password);
  if (LIVE_DEMO) {
    if (!demo) throw new Error("Invalid credentials");
    return demo;
  }
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const ct = res.headers.get("content-type") ?? "";
    if (ct.includes("application/json") && (res.ok || res.status === 400 || res.status === 401)) {
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Login failed");
      }
      return res.json() as Promise<{ token: string; user: LoginUser }>;
    }
  } catch (e) {
    if (e instanceof Error && e.message !== "Failed to fetch" && e.message !== "Load failed") {
      throw e;
    }
  }
  if (demo) return demo;
  throw new Error("Login failed");
}

export type Product = {
  id: number;
  code: string;
  name: string;
};

export type TicketRow = {
  id: number;
  serial: string;
  vehicleNo: string;
  productId?: number;
  productName?: string;
  status: string;
  firstWeightKg?: number;
  grossKg: number | null;
  netKg: number | null;
  firstAt?: string;
  secondAt?: string | null;
  cancelReason?: string | null;
  cancelReasonCode?: string | null;
  cancelReasonLabel?: string | null;
  cancelledAt?: string | null;
  reprintCount?: number;
  ownerSummary?: string | null;
  amount?: number;
  paymentMethod?: string | null;
  paymentRecordedAt?: string | null;
  paymentRef?: string | null;
};

export type OwnerSummary = {
  pendingOnYard: number | null;
  completed: number;
  netKg: number;
  cancelled: number;
  firstWeighings: number;
};

export type RetentionStatus = {
  retentionDays: number;
  warnDaysBeforePurge: number;
  ticketsPurgedOnNextRun: number;
  ticketsInWarningWindow: number;
  soonestPurgeDays: number | null;
  showNotice: boolean;
  message: string | null;
};

export type PaymentTotals = {
  cash: number;
  card: number;
  credit: number;
  b2b: number;
  unpaid: number;
};

export type PaidTicketLine = {
  ticketId: number;
  serial: string;
  vehicleNo: string;
  productName: string;
  netKg: number | null;
  amountPaise: number;
  paymentMethod: string;
  paidAt: string;
  paymentRef: string | null;
};

export type OwnerPaymentsBlock = {
  totalsByMethod: PaymentTotals;
  totalCollectedPaise: number;
  paidCount: number;
  unpaidOutCount: number;
  vehicleCount: number;
  paidTickets: PaidTicketLine[];
  unpaidTickets: { ticketId: number; serial: string; vehicleNo: string; netKg: number | null; completedAt: string | null }[];
};

export type OwnerDashboard = {
  outletCode: string;
  generatedAt: string;
  period: OwnerPeriod;
  periodLabel: string;
  calendarDate: string | null;
  periodStart: string;
  periodEnd: string;
  summary: OwnerSummary;
  retention: RetentionStatus;
  tickets: TicketRow[];
  payments?: OwnerPaymentsBlock;
  shifts?: {
    openShift: { id: number; openedAt: string; openingFloatPaise: number; openedByUsername: string } | null;
    shiftsInPeriod: {
      id: number;
      status: string;
      declaredCashPaise: number | null;
      openingFloatPaise: number;
      openedAt: string;
      closedAt: string | null;
    }[];
  };
};

export async function fetchOwnerDashboard(token: string, period: OwnerPeriod = "today", calendarDate?: string) {
  if (isDemoToken(token)) return demoOwnerDashboard(period, calendarDate);
  const qs = new URLSearchParams({ period });
  if (calendarDate) qs.set("date", calendarDate);
  const res = await fetch(`${API_BASE}/dashboard/owner?${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to load dashboard");
  return res.json() as Promise<OwnerDashboard>;
}

export async function downloadOwnerExport(token: string, period: OwnerPeriod = "last15") {
  if (isDemoToken(token)) {
    const blob = demoExportCsv(period);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `weighbridge-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const res = await fetch(`${API_BASE}/dashboard/owner/export?period=${period}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `weighbridge-${period}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function deleteTicket(token: string, id: number) {
  if (isDemoToken(token)) {
    demoDelete(id);
    return { ok: true };
  }
  const res = await fetch(`${API_BASE}/tickets/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Delete failed");
  }
  return res.json();
}

export async function cancelTicketApi(token: string, id: number, reason: string) {
  if (isDemoToken(token)) {
    demoCancel(id, reason);
    return { ok: true };
  }
  const res = await fetch(`${API_BASE}/tickets/${id}/cancel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Cancel failed");
  }
  return res.json();
}

export async function fetchProducts(token: string) {
  if (isDemoToken(token)) return DEMO_PRODUCTS;
  const res = await fetch(`${API_BASE}/masters/products`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to load materials");
  const j = (await res.json()) as { products: Product[] };
  return j.products;
}

export async function patchTicketApi(
  token: string,
  id: number,
  body: { vehicleNo?: string; productId?: number },
) {
  if (isDemoToken(token)) return demoPatch(id, body);
  const res = await fetch(`${API_BASE}/tickets/${id}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Update failed");
  }
  return res.json() as Promise<{ ticket: TicketRow }>;
}

export type ShiftRecord = {
  id: number;
  status: string;
  openedAt: string;
  closedAt?: string | null;
  openingFloatPaise: number;
  declaredCashPaise?: number | null;
  openedByUsername: string;
  closedByUsername?: string | null;
};

export type DrawerEntryRow = {
  id: number;
  kind: string;
  amountPaise: number;
  paymentMethod?: string | null;
  ticketId?: number | null;
  note?: string | null;
  username?: string | null;
  createdAt: string;
};

export type ShiftMoneyView = {
  shift: ShiftRecord | null;
  drawer: {
    openingFloatPaise: number;
    expectedCashPaise: number;
    totalSalesPaise: number;
    entries: DrawerEntryRow[];
  } | null;
  safe: {
    transferredTotalPaise: number;
    transfers: { id: number; amountPaise: number; note?: string | null; username: string; createdAt: string }[];
  } | null;
};

export async function fetchShiftCurrent(token: string) {
  if (isDemoToken(token)) return demoShiftView();
  const res = await fetch(`${API_BASE}/shifts/current`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Failed to load shift");
  return res.json() as Promise<ShiftMoneyView>;
}

export async function fetchRecentClosedShifts(token: string) {
  if (isDemoToken(token)) return { shifts: loadDemoState().closedShifts };
  const res = await fetch(`${API_BASE}/shifts/recent`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Failed to load shift history");
  return res.json() as Promise<{ shifts: ShiftRecord[] }>;
}

export async function openShiftApi(token: string, openingFloatPaise: number) {
  if (isDemoToken(token)) {
    demoOpenShift(openingFloatPaise, "owner");
    return { ok: true };
  }
  const res = await fetch(`${API_BASE}/shifts/open`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ openingFloatPaise }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Open shift failed");
  }
  return res.json();
}

export async function closeShiftApi(token: string, declaredCashPaise: number, notes?: string) {
  if (isDemoToken(token)) return demoCloseShift(declaredCashPaise, "owner");
  const res = await fetch(`${API_BASE}/shifts/close`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ declaredCashPaise, notes }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Close shift failed");
  }
  return res.json() as Promise<{
    expectedCashPaise: number;
    variancePaise: number;
    shift: ShiftRecord;
  }>;
}

export async function rechargeDrawerApi(token: string, amountPaise: number, note?: string) {
  if (isDemoToken(token)) {
    demoRecharge(amountPaise, "owner", note);
    return { ok: true };
  }
  const res = await fetch(`${API_BASE}/shifts/recharge`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amountPaise, note }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Recharge failed");
  }
  return res.json();
}

export async function transferToSafeApi(token: string, amountPaise: number, note?: string) {
  if (isDemoToken(token)) {
    demoTransferSafe(amountPaise, "owner", note);
    return { ok: true };
  }
  const res = await fetch(`${API_BASE}/shifts/transfer-safe`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amountPaise, note }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Transfer failed");
  }
  return res.json();
}

export async function reprintTicketApi(token: string, id: number) {
  if (isDemoToken(token)) {
    demoReprint(id);
    return { ok: true };
  }
  const res = await fetch(`${API_BASE}/tickets/${id}/reprint`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Reprint failed");
  }
  return res.json();
}
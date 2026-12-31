export type OwnerPeriod = "today" | "yesterday" | "last3" | "last7" | "last15";

function startOfLocalDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfLocalDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function ownerPeriodBounds(period: OwnerPeriod): { start: Date; end: Date; label: string } {
  const now = new Date();
  if (period === "today") {
    return { start: startOfLocalDay(now), end: endOfLocalDay(now), label: "Today" };
  }
  if (period === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return { start: startOfLocalDay(y), end: endOfLocalDay(y), label: "Yesterday" };
  }
  if (period === "last3") {
    const start = new Date(now);
    start.setDate(start.getDate() - 2);
    return { start: startOfLocalDay(start), end: endOfLocalDay(now), label: "Last 3 days" };
  }
  if (period === "last7") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { start: startOfLocalDay(start), end: endOfLocalDay(now), label: "Last 7 days" };
  }
  const start = new Date(now);
  start.setDate(start.getDate() - 14);
  return { start: startOfLocalDay(start), end: endOfLocalDay(now), label: "Last 15 days" };
}

export function ownerCalendarDayBounds(isoDate: string): { start: Date; end: Date; label: string } {
  const [y, m, d] = isoDate.split("-").map(Number);
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d, 23, 59, 59, 999);
  const label = start.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return { start, end, label };
}
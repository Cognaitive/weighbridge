/** P4 — payments & drawer math (pure; no DB). */

export type PaymentMethod = "cash" | "card" | "credit" | "b2b";

export type DrawerEntryKind = "opening" | "sale" | "expense" | "recharge" | "safe_out";

export type DrawerLine = {
  kind: DrawerEntryKind;
  amountPaise: number;
  paymentMethod?: PaymentMethod | null;
};

export function suggestAmountPaise(netKg: number, ratePaisePerTon: number): number {
  if (netKg <= 0 || ratePaisePerTon <= 0) return 0;
  return Math.round((netKg / 1000) * ratePaisePerTon);
}

/** Cash expected in drawer (not card/B2B/credit). */
export function expectedCashInDrawerPaise(lines: DrawerLine[]): number {
  let cash = 0;
  for (const line of lines) {
    const { kind, amountPaise, paymentMethod } = line;
    if (amountPaise <= 0) continue;
    if (kind === "opening" || kind === "recharge") cash += amountPaise;
    else if (kind === "expense" || kind === "safe_out") cash -= amountPaise;
    else if (kind === "sale" && paymentMethod === "cash") cash += amountPaise;
  }
  return cash;
}

export function totalSalesPaise(lines: DrawerLine[]): number {
  return lines
    .filter((l) => l.kind === "sale")
    .reduce((sum, l) => sum + l.amountPaise, 0);
}

export function safeTransferredPaise(lines: DrawerLine[]): number {
  return lines.filter((l) => l.kind === "safe_out").reduce((sum, l) => sum + l.amountPaise, 0);
}
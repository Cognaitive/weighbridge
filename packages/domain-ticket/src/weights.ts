import { TicketRuleError } from "./types.js";

export type GrossTareNet = {
  grossKg: number;
  tareKg: number;
  netKg: number;
};

/** Heavier reading is gross, lighter is tare (BRD W-02). */
export function computeGrossTareNet(firstKg: number, secondKg: number): GrossTareNet {
  const grossKg = Math.max(firstKg, secondKg);
  const tareKg = Math.min(firstKg, secondKg);
  const netKg = grossKg - tareKg;
  return { grossKg, tareKg, netKg };
}

export function assertGrossGreaterThanTare(grossKg: number, tareKg: number): void {
  if (grossKg <= tareKg) {
    throw new TicketRuleError("Gross weight must be greater than tare weight");
  }
}

export function assertTareStep(tareKg: number, driverStatedTare: boolean): void {
  if (driverStatedTare) return;
  if (tareKg % 5 !== 0) {
    throw new TicketRuleError("Tare weight must be a multiple of 5 kg");
  }
}

export function assertNoManualLoadedWeight(
  weightKg: number,
  isLoadedCapture: boolean,
  driverStatedTare: boolean,
): void {
  if (isLoadedCapture && driverStatedTare) {
    throw new TicketRuleError("Loaded (gross) weight cannot be driver-stated");
  }
}
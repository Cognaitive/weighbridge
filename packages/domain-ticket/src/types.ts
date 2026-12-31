export type TicketStatus = "IN" | "OUT" | "C";

export type StabilityConfig = {
  varianceKg: number;
  minReadings: number;
};

/** Matches DharamKanta System_Para: Avg_WtCnt=8, Wt_Varience=10 kg. */
export const DEFAULT_STABILITY: StabilityConfig = {
  varianceKg: 10,
  minReadings: 8,
};

export class TicketRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TicketRuleError";
  }
}
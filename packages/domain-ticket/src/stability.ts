import { TicketRuleError, type StabilityConfig, DEFAULT_STABILITY } from "./types.js";

export function isWeightStable(
  readings: number[],
  config: StabilityConfig = DEFAULT_STABILITY,
): boolean {
  if (readings.length < config.minReadings) return false;
  const slice = readings.slice(-config.minReadings);
  const min = Math.min(...slice);
  const max = Math.max(...slice);
  return max - min <= config.varianceKg;
}

export function assertWeightStable(
  readings: number[],
  config: StabilityConfig = DEFAULT_STABILITY,
): void {
  if (!isWeightStable(readings, config)) {
    throw new TicketRuleError(
      `Weight is not stable (need ${config.minReadings} readings within ${config.varianceKg} kg)`,
    );
  }
}
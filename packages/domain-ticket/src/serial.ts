export function formatSerial(outletCode: string, sequence: number): string {
  const code = outletCode.toUpperCase().trim();
  return `${code}-${String(sequence).padStart(5, "0")}`;
}
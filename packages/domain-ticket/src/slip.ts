export type SlipInput = {
  serial: string;
  vehicleNo: string;
  productName: string;
  status: string;
  firstAt: string;
  secondAt?: string;
  firstWeightKg: number;
  secondWeightKg?: number;
  grossKg?: number;
  tareKg?: number;
  netKg?: number;
  driverStatedTare?: boolean;
  duplicateStamp?: boolean;
};

export function formatSlipText(t: SlipInput): string {
  const lines: string[] = [];
  if (t.duplicateStamp) {
    lines.push("******** DUPLICATE ********", "");
  }
  lines.push(
    "======== WEIGHBRIDGE SLIP ========",
    `Serial   : ${t.serial}`,
    `Vehicle  : ${t.vehicleNo}`,
    `Product  : ${t.productName}`,
    `Status   : ${t.status}`,
    `1st time : ${t.firstAt}`,
    `1st wt   : ${t.firstWeightKg} kg`,
  );
  if (t.secondWeightKg != null && t.grossKg != null && t.tareKg != null && t.netKg != null) {
    lines.push(
      `2nd time : ${t.secondAt ?? ""}`,
      `2nd wt   : ${t.secondWeightKg} kg`,
      `Gross    : ${t.grossKg} kg`,
      `Tare     : ${t.tareKg} kg${t.driverStatedTare ? " (As per driver/party)" : ""}`,
      `Net      : ${t.netKg} kg`,
    );
  }
  lines.push("==================================");
  return lines.join("\n");
}
import fs from "node:fs";
import path from "node:path";

function slipsDir(): string {
  const dir = path.join(process.cwd(), "data", "slips");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** P2: slip file survives service restart (G1). */
export function writeSlipFile(serial: string, text: string): string {
  const file = path.join(slipsDir(), `${serial.replace(/[^A-Za-z0-9-]/g, "_")}.txt`);
  fs.writeFileSync(file, text, "utf8");
  return file;
}
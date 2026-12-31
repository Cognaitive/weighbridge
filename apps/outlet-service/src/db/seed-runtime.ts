import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, schema } from "./index.js";

export function seedIfEmpty(): void {
  const anyUser = db.select().from(schema.users).get();
  if (anyUser) return;

  const users = [
    { username: "operator", password: "operator123", role: "operator" as const, displayName: "Cabin Operator" },
    { username: "manager", password: "manager123", role: "manager" as const, displayName: "Shift Manager" },
    { username: "owner", password: "owner123", role: "owner" as const, displayName: "Owner" },
  ];
  for (const u of users) {
    db.insert(schema.users).values({
      username: u.username,
      passwordHash: bcrypt.hashSync(u.password, 10),
      role: u.role,
      displayName: u.displayName,
    }).run();
  }

  for (const p of [
    { code: "SCRAP", name: "Scrap" },
    { code: "LOHA", name: "Loha" },
    { code: "PARCHUN", name: "Parchun" },
  ]) {
    db.insert(schema.products).values(p).run();
  }

  for (const v of [
    { vehicleNo: "DL01AB1234", haulier: "Test Haulier" },
    { vehicleNo: "RJ14CD5678", haulier: "Sample Transport" },
  ]) {
    db.insert(schema.vehicles).values(v).run();
  }
}
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["operator", "manager", "owner"] }).notNull(),
  displayName: text("display_name").notNull(),
});

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const vehicles = sqliteTable("vehicles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  vehicleNo: text("vehicle_no").notNull().unique(),
  haulier: text("haulier"),
});

export const ticketSerial = sqliteTable("ticket_serial", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  outletCode: text("outlet_code").notNull().unique(),
  lastNumber: integer("last_number").notNull().default(0),
});

export const tickets = sqliteTable("tickets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  serial: text("serial").notNull().unique(),
  vehicleNo: text("vehicle_no").notNull(),
  productId: integer("product_id").notNull(),
  productCode: text("product_code").notNull(),
  productName: text("product_name").notNull(),
  status: text("status", { enum: ["IN", "OUT", "C"] }).notNull(),
  firstWeightKg: integer("first_weight_kg").notNull(),
  secondWeightKg: integer("second_weight_kg"),
  grossKg: integer("gross_kg"),
  tareKg: integer("tare_kg"),
  netKg: integer("net_kg"),
  driverStatedTare: integer("driver_stated_tare", { mode: "boolean" }).default(false),
  firstAt: text("first_at").notNull(),
  secondAt: text("second_at"),
  slipPrintedAt: text("slip_printed_at"),
  cancelReason: text("cancel_reason"),
  cancelledAt: text("cancelled_at"),
  amount: integer("amount").default(0),
  reprintCount: integer("reprint_count").default(0),
  paymentMethod: text("payment_method"),
  paymentRecordedAt: text("payment_recorded_at"),
  shiftId: integer("shift_id"),
  paymentRef: text("payment_ref"),
});

export const shifts = sqliteTable("shifts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  status: text("status", { enum: ["open", "closed"] }).notNull(),
  openedAt: text("opened_at").notNull(),
  closedAt: text("closed_at"),
  openedByUserId: integer("opened_by_user_id").notNull(),
  openedByUsername: text("opened_by_username").notNull(),
  closedByUserId: integer("closed_by_user_id"),
  closedByUsername: text("closed_by_username"),
  openingFloatPaise: integer("opening_float_paise").notNull().default(0),
  declaredCashPaise: integer("declared_cash_paise"),
  closeNotes: text("close_notes"),
});

export const drawerEntries = sqliteTable("drawer_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  shiftId: integer("shift_id").notNull(),
  kind: text("kind").notNull(),
  amountPaise: integer("amount_paise").notNull(),
  paymentMethod: text("payment_method"),
  ticketId: integer("ticket_id"),
  note: text("note"),
  userId: integer("user_id"),
  username: text("username"),
  createdAt: text("created_at").notNull(),
});

export const safeTransfers = sqliteTable("safe_transfers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  shiftId: integer("shift_id").notNull(),
  amountPaise: integer("amount_paise").notNull(),
  note: text("note"),
  userId: integer("user_id").notNull(),
  username: text("username").notNull(),
  createdAt: text("created_at").notNull(),
});

export const cancelReasons = sqliteTable("cancel_reasons", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  label: text("label").notNull(),
});

export const ticketAudit = sqliteTable("ticket_audit", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ticketId: integer("ticket_id").notNull(),
  action: text("action").notNull(),
  userId: integer("user_id"),
  username: text("username"),
  detail: text("detail"),
  createdAt: text("created_at").notNull(),
});

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
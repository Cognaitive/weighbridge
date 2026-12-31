/** P1: create tables if missing (drizzle-kit push alternative for first run). */
import { sqlite } from "./index.js";

export function ensureSchema(): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('operator','manager','owner')),
      display_name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_no TEXT NOT NULL UNIQUE,
      haulier TEXT
    );
    CREATE TABLE IF NOT EXISTS ticket_serial (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_code TEXT NOT NULL UNIQUE,
      last_number INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      serial TEXT NOT NULL UNIQUE,
      vehicle_no TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      product_code TEXT NOT NULL,
      product_name TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('IN','OUT','C')),
      first_weight_kg INTEGER NOT NULL,
      second_weight_kg INTEGER,
      gross_kg INTEGER,
      tare_kg INTEGER,
      net_kg INTEGER,
      driver_stated_tare INTEGER DEFAULT 0,
      first_at TEXT NOT NULL,
      second_at TEXT,
      slip_printed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_tickets_vehicle ON tickets(vehicle_no);
    CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
  `);
}
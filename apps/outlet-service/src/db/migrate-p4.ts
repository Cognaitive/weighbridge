import { sqlite } from "./index.js";

function hasColumn(table: string, col: string): boolean {
  const rows = sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return rows.some((r) => r.name === col);
}

export function ensureP4Schema(): void {
  if (!hasColumn("tickets", "payment_method")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN payment_method TEXT`);
  }
  if (!hasColumn("tickets", "payment_recorded_at")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN payment_recorded_at TEXT`);
  }
  if (!hasColumn("tickets", "shift_id")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN shift_id INTEGER`);
  }
  if (!hasColumn("tickets", "payment_ref")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN payment_ref TEXT`);
  }

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL,
      opened_at TEXT NOT NULL,
      closed_at TEXT,
      opened_by_user_id INTEGER NOT NULL,
      opened_by_username TEXT NOT NULL,
      closed_by_user_id INTEGER,
      closed_by_username TEXT,
      opening_float_paise INTEGER NOT NULL DEFAULT 0,
      declared_cash_paise INTEGER,
      close_notes TEXT
    );
    CREATE TABLE IF NOT EXISTS drawer_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shift_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      amount_paise INTEGER NOT NULL,
      payment_method TEXT,
      ticket_id INTEGER,
      note TEXT,
      user_id INTEGER,
      username TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS safe_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shift_id INTEGER NOT NULL,
      amount_paise INTEGER NOT NULL,
      note TEXT,
      user_id INTEGER NOT NULL,
      username TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}
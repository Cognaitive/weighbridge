import { sqlite } from "./index.js";

function hasColumn(table: string, col: string): boolean {
  const rows = sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return rows.some((r) => r.name === col);
}

export function ensureP3Schema(): void {
  if (!hasColumn("tickets", "cancel_reason")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN cancel_reason TEXT`);
  }
  if (!hasColumn("tickets", "cancelled_at")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN cancelled_at TEXT`);
  }
  if (!hasColumn("tickets", "amount")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN amount INTEGER DEFAULT 0`);
  }
  if (!hasColumn("tickets", "reprint_count")) {
    sqlite.exec(`ALTER TABLE tickets ADD COLUMN reprint_count INTEGER DEFAULT 0`);
  }

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS cancel_reasons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ticket_audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      user_id INTEGER,
      username TEXT,
      detail TEXT,
      created_at TEXT NOT NULL
    );
  `);

  const reasons = [
    ["GST01", "Wrong vehicle entered"],
    ["GST02", "Wrong product"],
    ["GST03", "Weighing error"],
    ["MGR01", "Manager restarted first weight"],
    ["1", "Wrong vehicle number"],
    ["2", "Man on the kanta"],
    ["3", "Charges incorrect"],
    ["4", "Did not come for second weight"],
    ["5", "Other vehicle weight"],
    ["6", "Material incorrect"],
    ["7", "Weight not correct"],
    ["8", "Weight change due to rain"],
    ["9", "S.No. was already allotted"],
    ["10", "Weight change due to diesel input"],
  ];
  const ins = sqlite.prepare(`INSERT OR IGNORE INTO cancel_reasons (code, label) VALUES (?, ?)`);
  for (const [code, label] of reasons) {
    ins.run(code, label);
  }
}
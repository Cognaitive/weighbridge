import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema.js";

function resolveDbPath(): string {
  const url = process.env.DATABASE_URL ?? "file:./data/outlet.db";
  const file = url.replace(/^file:/, "");
  const resolved = path.isAbsolute(file) ? file : path.join(process.cwd(), file);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  return resolved;
}

export const sqlite = new Database(resolveDbPath());
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export { schema };
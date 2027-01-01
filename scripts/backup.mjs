/**
 * CLI backup: creates a JSON snapshot of every business table plus a copy of the
 * SQLite database file. Safe to run from cron while the store is live (WAL mode).
 *
 *   npm run backup
 *   HATSUKI_DATA_DIR=/data node scripts/backup.mjs
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require_ = createRequire(import.meta.url);
const { DatabaseSync } = require_("node:sqlite");

const configured = process.env.HATSUKI_DATA_DIR || "./data";
const dataDir = path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
const dbFile = path.join(dataDir, "hatsuki.db");
const backupDir = path.join(dataDir, "backups");

if (!fs.existsSync(dbFile)) {
  console.error(`[backup] database not found at ${dbFile}`);
  process.exit(1);
}
fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const db = new DatabaseSync(dbFile);
const tables = [
  "products", "orders", "order_events", "messages", "reviews", "announcements",
  "bug_reports", "notifications", "activity_logs", "error_logs", "content", "files",
];
const dump = { generatedAt: new Date().toISOString(), version: 1, source: dbFile };
for (const table of tables) {
  try {
    dump[table] = db.prepare(`SELECT * FROM ${table}`).all().map((row) => ({ ...row }));
  } catch (error) {
    dump[table] = { error: String(error) };
  }
}
const jsonFile = path.join(backupDir, `hatsuki-backup-${stamp}.json`);
fs.writeFileSync(jsonFile, JSON.stringify(dump, null, 2));

// Consistent copy of the database (WAL checkpoint first)
try {
  db.exec("PRAGMA wal_checkpoint(TRUNCATE);");
} catch {
  /* ignore */
}
db.close();
const dbCopy = path.join(backupDir, `hatsuki-${stamp}.db`);
fs.copyFileSync(dbFile, dbCopy);

// Keep the 14 most recent backups
const files = fs
  .readdirSync(backupDir)
  .filter((name) => name.startsWith("hatsuki-"))
  .map((name) => ({ name, time: fs.statSync(path.join(backupDir, name)).mtimeMs }))
  .sort((a, b) => b.time - a.time);
for (const file of files.slice(28)) {
  fs.rmSync(path.join(backupDir, file.name), { force: true });
}

console.log(`[backup] json  → ${jsonFile}`);
console.log(`[backup] sqlite→ ${dbCopy}`);
console.log(`[backup] orders: ${Array.isArray(dump.orders) ? dump.orders.length : 0}`);

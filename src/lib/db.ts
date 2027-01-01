import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

/**
 * Database layer.
 *
 * Uses the SQLite engine that ships with Node (node:sqlite) so the store runs
 * with zero native compilation and zero external services. Every statement is
 * plain SQL, so migrating to Postgres / Supabase later is a dialect swap:
 * see `supabase/schema.sql` for the Postgres mirror of this schema.
 */

const nodeRequire = createRequire(import.meta.url);

type SqlValue = string | number | null | Uint8Array;
type Row = Record<string, unknown>;

interface Stmt {
  all(...params: SqlValue[]): Row[];
  get(...params: SqlValue[]): Row | undefined;
  run(...params: SqlValue[]): { changes: number; lastInsertRowid: number | bigint };
}
interface Db {
  exec(sql: string): void;
  prepare(sql: string): Stmt;
}

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT 'Store Owner',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner',
  totp_secret TEXT,
  totp_enabled INTEGER NOT NULL DEFAULT 0,
  recovery_codes TEXT,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  last_login_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  device_id TEXT,
  ip TEXT,
  user_agent TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_sessions_admin ON sessions(admin_id);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  label TEXT,
  user_agent TEXT,
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  trusted INTEGER NOT NULL DEFAULT 1,
  revoked_at INTEGER
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  robux INTEGER NOT NULL,
  price INTEGER NOT NULL,
  compare_price INTEGER,
  description TEXT,
  badge TEXT,
  delivery_time TEXT DEFAULT '1-5 minutes',
  image TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  roblox_username TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  product_id TEXT,
  product_name TEXT NOT NULL,
  robux INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  amount INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  payment_ref TEXT,
  payer_name TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending_payment',
  admin_notes TEXT,
  delivered_code TEXT,
  delivered_at INTEGER,
  cancelled_reason TEXT,
  refunded_amount INTEGER,
  is_demo INTEGER NOT NULL DEFAULT 0,
  ip TEXT,
  user_agent TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);

CREATE TABLE IF NOT EXISTS order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  status TEXT NOT NULL,
  note TEXT,
  actor TEXT NOT NULL DEFAULT 'system',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'payment_proof',
  order_id TEXT,
  is_public INTEGER NOT NULL DEFAULT 0,
  uploaded_by TEXT NOT NULL DEFAULT 'customer',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  order_ref TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new',
  reply_body TEXT,
  replied_at INTEGER,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  body TEXT NOT NULL,
  product_name TEXT,
  order_ref TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  proof_file_id TEXT,
  admin_reply TEXT,
  created_at INTEGER NOT NULL,
  published_at INTEGER
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'update',
  pinned INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  published_at INTEGER
);

CREATE TABLE IF NOT EXISTS content (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bug_reports (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  page TEXT,
  device_type TEXT,
  contact TEXT,
  screenshot_file_id TEXT,
  user_agent TEXT,
  severity TEXT NOT NULL DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'open',
  admin_notes TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER
);

CREATE TABLE IF NOT EXISTS error_logs (
  id TEXT PRIMARY KEY,
  message TEXT NOT NULL,
  stack TEXT,
  url TEXT,
  user_agent TEXT,
  severity TEXT NOT NULL DEFAULT 'error',
  context TEXT,
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_error_logs_created ON error_logs(created_at);

CREATE TABLE IF NOT EXISTS health_checks (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  latency_ms INTEGER,
  detail TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_health_created ON health_checks(created_at);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  meta TEXT,
  ip TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  read_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL
);
`;

let cached: Db | null = null;

export function dataDir(): string {
  const configured = process.env.HATSUKI_DATA_DIR || "./data";
  const dir = path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function uploadDir(): string {
  const dir = path.join(dataDir(), "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function backupDir(): string {
  const dir = path.join(dataDir(), "backups");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getDb(): Db {
  if (cached) return cached;
  const globalAny = globalThis as unknown as { __hatsukiDb?: Db };
  if (globalAny.__hatsukiDb) {
    cached = globalAny.__hatsukiDb;
    return cached;
  }
  const { DatabaseSync } = nodeRequire("node:sqlite") as {
    DatabaseSync: new (file: string) => Db;
  };
  const file = path.join(dataDir(), "hatsuki.db");
  const db = new DatabaseSync(file);
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);
  globalAny.__hatsukiDb = db;
  cached = db;
  return db;
}

/* ------------------------------------------------------------------ helpers */

export function all<T = Row>(sql: string, ...params: SqlValue[]): T[] {
  // node:sqlite returns null-prototype rows; spread them into plain objects so
  // they can be serialised to client components.
  return getDb()
    .prepare(sql)
    .all(...params)
    .map((row) => ({ ...(row as Row) }) as unknown as T);
}

export function get<T = Row>(sql: string, ...params: SqlValue[]): T | null {
  const row = getDb().prepare(sql).get(...params) as Row | undefined;
  return row ? ({ ...row } as unknown as T) : null;
}

export function run(sql: string, ...params: SqlValue[]): { changes: number } {
  const res = getDb().prepare(sql).run(...params);
  return { changes: Number(res.changes) };
}

export function now(): number {
  return Date.now();
}

export function newId(prefix = ""): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}${hex}`;
}

/** Human facing order reference, e.g. HTK-7K3D-9F2X */
export function orderRef(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (n: number) =>
    Array.from({ length: n }, () => {
      const b = new Uint8Array(1);
      crypto.getRandomValues(b);
      return alphabet[b[0] % alphabet.length];
    }).join("");
  const year = new Date().getFullYear();
  return `HTK-${year}-${pick(4)}${pick(2)}`;
}

export function reportRef(): string {
  const b = new Uint8Array(3);
  crypto.getRandomValues(b);
  return `BUG-${Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function transaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { all, get, now, newId, run } from "./db";

/* ------------------------------------------------------------------ hashing */

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(password, hash);
  } catch {
    return false;
  }
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/* ------------------------------------------------------------------ admins */

export interface AdminRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: string;
  totp_secret: string | null;
  totp_enabled: number;
  recovery_codes: string | null;
  failed_attempts: number;
  locked_until: number | null;
  last_login_at: number | null;
  created_at: number;
}

export function adminCount(): number {
  const row = get<{ c: number }>("SELECT COUNT(*) AS c FROM admins");
  return Number(row?.c ?? 0);
}

export function findAdminByEmail(email: string): AdminRow | null {
  return get<AdminRow>("SELECT * FROM admins WHERE lower(email) = lower(?)", email);
}

export function getAdmin(id: string): AdminRow | null {
  return get<AdminRow>("SELECT * FROM admins WHERE id = ?", id);
}

export function createAdmin(email: string, name: string, password: string): AdminRow {
  const id = newId("adm_");
  run(
    `INSERT INTO admins (id, email, name, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, 'owner', ?)`,
    id,
    email.toLowerCase().trim(),
    name.trim() || "Store Owner",
    hashPassword(password),
    now(),
  );
  return getAdmin(id)!;
}

/* ---------------------------------------------------------------- sessions */

const SESSION_COOKIE = "htk_admin_session";
const DEVICE_COOKIE = "htk_device";
export { SESSION_COOKIE, DEVICE_COOKIE };

export function sessionTtlMs(): number {
  const days = Number(process.env.SESSION_TTL_DAYS || 7);
  return (Number.isFinite(days) && days > 0 ? days : 7) * 24 * 60 * 60 * 1000;
}

export function createSession(
  adminId: string,
  meta: { ip?: string; userAgent?: string; deviceId?: string },
): { token: string; expiresAt: number } {
  const token = randomToken(32);
  const expiresAt = now() + sessionTtlMs();
  run(
    `INSERT INTO sessions (id, admin_id, token_hash, device_id, ip, user_agent, created_at, last_seen_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    newId("ses_"),
    adminId,
    sha256(token),
    meta.deviceId ?? null,
    meta.ip ?? null,
    (meta.userAgent ?? "").slice(0, 300),
    now(),
    now(),
    expiresAt,
  );
  return { token, expiresAt };
}

export interface SessionContext {
  admin: AdminRow;
  sessionId: string;
  deviceId: string | null;
}

export function resolveSession(token: string | undefined | null): SessionContext | null {
  if (!token) return null;
  const row = get<{
    session_id: string;
    admin_id: string;
    expires_at: number;
    revoked_at: number | null;
    device_id: string | null;
  }>("SELECT id AS session_id, admin_id, expires_at, revoked_at, device_id FROM sessions WHERE token_hash = ?", sha256(token));
  if (!row) return null;
  if (row.revoked_at) return null;
  if (row.expires_at < now()) {
    run("DELETE FROM sessions WHERE id = ?", row.session_id);
    return null;
  }
  const admin = getAdmin(row.admin_id);
  if (!admin) return null;
  run("UPDATE sessions SET last_seen_at = ? WHERE id = ?", now(), row.session_id);
  return { admin, sessionId: row.session_id, deviceId: row.device_id };
}

export function revokeSession(sessionId: string): void {
  run("UPDATE sessions SET revoked_at = ? WHERE id = ?", now(), sessionId);
}

export function revokeAllSessions(adminId: string, exceptId?: string): void {
  if (exceptId) {
    run("UPDATE sessions SET revoked_at = ? WHERE admin_id = ? AND id != ? AND revoked_at IS NULL", now(), adminId, exceptId);
  } else {
    run("UPDATE sessions SET revoked_at = ? WHERE admin_id = ? AND revoked_at IS NULL", now(), adminId);
  }
}

export function listSessions(adminId: string) {
  return all<{
    id: string;
    ip: string | null;
    user_agent: string | null;
    created_at: number;
    last_seen_at: number;
    expires_at: number;
    device_id: string | null;
  }>(
    `SELECT id, ip, user_agent, created_at, last_seen_at, expires_at, device_id
     FROM sessions WHERE admin_id = ? AND revoked_at IS NULL AND expires_at > ?
     ORDER BY last_seen_at DESC`,
    adminId,
    now(),
  );
}

/* ------------------------------------------------------------------ devices */

export function registerDevice(adminId: string, deviceId: string, userAgent: string | undefined, label?: string) {
  const existing = get<{ id: string }>("SELECT id FROM devices WHERE id = ?", deviceId);
  if (existing) {
    run("UPDATE devices SET last_seen_at = ?, revoked_at = NULL WHERE id = ?", now(), deviceId);
    return { isNew: false };
  }
  run(
    `INSERT INTO devices (id, admin_id, label, user_agent, first_seen_at, last_seen_at, trusted)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    deviceId,
    adminId,
    label ?? null,
    (userAgent ?? "").slice(0, 300),
    now(),
    now(),
  );
  return { isNew: true };
}

export function listDevices(adminId: string) {
  return all<{
    id: string;
    label: string | null;
    user_agent: string | null;
    first_seen_at: number;
    last_seen_at: number;
    trusted: number;
    revoked_at: number | null;
  }>("SELECT * FROM devices WHERE admin_id = ? ORDER BY last_seen_at DESC", adminId);
}

/* --------------------------------------------------------------------- TOTP */

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateTotpSecret(length = 20): string {
  const bytes = crypto.randomBytes(length);
  let secret = "";
  for (const byte of bytes) secret += BASE32[byte % 32];
  return secret;
}

function base32Decode(input: string): Buffer {
  const clean = input.replace(/=+$/, "").toUpperCase().replace(/\s/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of clean) {
    const idx = BASE32.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function totpAt(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

/** Verifies a 6 digit TOTP with a ±1 step (30s) drift window. */
export function verifyTotp(secret: string, token: string): boolean {
  const clean = token.replace(/\D/g, "");
  if (clean.length !== 6) return false;
  const counter = Math.floor(Date.now() / 30_000);
  for (const drift of [-1, 0, 1]) {
    if (totpAt(secret, counter + drift) === clean) return true;
  }
  return false;
}

export function otpauthUri(secret: string, email: string, issuer = "HATSUKI Admin"): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function generateRecoveryCodes(count = 8): string[] {
  return Array.from({ length: count }, () => {
    const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
    return `${raw.slice(0, 5)}-${raw.slice(5, 10)}`;
  });
}

export function hashRecoveryCodes(codes: string[]): string {
  return JSON.stringify(codes.map((code) => sha256(code.replace(/[^A-Z0-9]/gi, "").toUpperCase())));
}

export function consumeRecoveryCode(admin: AdminRow, code: string): boolean {
  if (!admin.recovery_codes) return false;
  const hashes: string[] = JSON.parse(admin.recovery_codes);
  const candidate = sha256(code.replace(/[^A-Z0-9]/gi, "").toUpperCase());
  const index = hashes.indexOf(candidate);
  if (index === -1) return false;
  hashes.splice(index, 1);
  run("UPDATE admins SET recovery_codes = ? WHERE id = ?", JSON.stringify(hashes), admin.id);
  return true;
}

/* ------------------------------------------------------------- login limits */

export function recordFailedLogin(adminId: string): void {
  const admin = getAdmin(adminId);
  if (!admin) return;
  const attempts = admin.failed_attempts + 1;
  const lock = attempts >= 5 ? now() + 15 * 60 * 1000 : null;
  run("UPDATE admins SET failed_attempts = ?, locked_until = ? WHERE id = ?", attempts, lock, adminId);
}

export function clearFailedLogins(adminId: string): void {
  run("UPDATE admins SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?", now(), adminId);
}

export function isLocked(admin: AdminRow): { locked: boolean; minutesLeft: number } {
  if (!admin.locked_until) return { locked: false, minutesLeft: 0 };
  const left = admin.locked_until - now();
  if (left <= 0) return { locked: false, minutesLeft: 0 };
  return { locked: true, minutesLeft: Math.ceil(left / 60000) };
}

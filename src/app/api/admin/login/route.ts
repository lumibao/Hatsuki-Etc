import { ApiError, assertSameOrigin, clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import {
  clearFailedLogins,
  consumeRecoveryCode,
  createSession,
  findAdminByEmail,
  isLocked,
  recordFailedLogin,
  registerDevice,
  verifyPassword,
  verifyTotp,
} from "@/lib/auth";
import { get, newId, run } from "@/lib/db";
import { logActivity } from "@/lib/logging";
import { createNotification } from "@/lib/notify";
import { isSecureRequest, withCookies } from "@/lib/http";
import { deviceCookie, deviceCookieValue, sessionCookie } from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Administrator sign-in.
 * - Per-IP throttle + per-account lockout after 5 failures.
 * - Optional TOTP second factor (or a one-time recovery code).
 * - New devices are registered and reported to the dashboard.
 */
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`login:${ip}`, 10, 15 * 60 * 1000, "sign-in attempts");

  const body = await readJson<Record<string, unknown>>(req);
  const mail = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const code = String(body.code ?? "").trim();
  if (!mail || !password) throw new ApiError(400, "Enter your email and password.");

  const admin = findAdminByEmail(mail);
  if (!admin) {
    logActivity({ actor: mail, action: "admin.login_failed", meta: { reason: "unknown_account" }, ip });
    throw new ApiError(401, "Incorrect email or password.");
  }

  const lock = isLocked(admin);
  if (lock.locked) {
    throw new ApiError(423, `Too many failed attempts. Try again in ${lock.minutesLeft} minute(s).`);
  }

  if (!verifyPassword(password, admin.password_hash)) {
    recordFailedLogin(admin.id);
    logActivity({ actor: mail, action: "admin.login_failed", meta: { reason: "bad_password" }, ip });
    const remaining = Math.max(0, 5 - (admin.failed_attempts + 1));
    throw new ApiError(401, `Incorrect email or password.${remaining ? ` ${remaining} attempt(s) left.` : " Account locked for 15 minutes."}`);
  }

  const secondFactorEnabled = Boolean(admin.totp_enabled && admin.totp_secret);
  if (secondFactorEnabled) {
    if (!code) {
      return ok({ twoFactorRequired: true });
    }
    const totpOk = admin.totp_secret ? verifyTotp(admin.totp_secret, code) : false;
    const recoveryOk = totpOk ? false : consumeRecoveryCode(admin, code);
    if (!totpOk && !recoveryOk) {
      recordFailedLogin(admin.id);
      logActivity({ actor: mail, action: "admin.login_failed", meta: { reason: "bad_2fa" }, ip });
      throw new ApiError(401, "That verification code is not valid.");
    }
  }

  clearFailedLogins(admin.id);

  const existingDevice = deviceCookie(req);
  const deviceId = existingDevice || `dev_${newId("")}`;
  const { isNew } = registerDevice(admin.id, deviceId, req.headers.get("user-agent") ?? undefined);
  if (isNew) {
    const row = get<{ label: string | null }>("SELECT label FROM devices WHERE id = ?", deviceId);
    createNotification({
      kind: "system",
      title: "New device signed in",
      body: `A new device signed in to your dashboard from IP ${ip}. ${row?.label ? "" : "If this was not you, change your password immediately."}`,
      link: "/admin/security",
    });
  }

  const { token, expiresAt } = createSession(admin.id, {
    ip,
    userAgent: req.headers.get("user-agent") ?? undefined,
    deviceId,
  });
  run("UPDATE devices SET last_seen_at = ? WHERE id = ?", Date.now(), deviceId);
  logActivity({ actor: admin.email, action: "admin.login", target: admin.id, ip });

  const secure = isSecureRequest(req);
  const res = ok({ authenticated: true, admin: { name: admin.name, email: admin.email } });
  return withCookies(res, [sessionCookie(token, expiresAt, secure), deviceCookieValue(deviceId, secure)]);
});

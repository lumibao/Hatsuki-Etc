import { ApiError, assertSameOrigin, clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import {
  adminCount,
  createAdmin,
  createSession,
  registerDevice,
} from "@/lib/auth";
import { newId } from "@/lib/db";
import { logActivity } from "@/lib/logging";
import { isSecureRequest, withCookies } from "@/lib/http";
import { deviceCookieValue, sessionCookie } from "@/lib/server-auth";
import { email, text } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * One-time owner account creation. Only allowed while no administrator exists.
 * If ADMIN_SETUP_TOKEN is set in the environment, it must be supplied too.
 */
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`setup:${ip}`, 5, 30 * 60 * 1000, "setup attempts");

  if (adminCount() > 0) throw new ApiError(409, "An administrator account already exists. Please sign in instead.");

  const body = await readJson<Record<string, unknown>>(req);
  const mail = email(body.email);
  const name = text(body.name, { label: "Your name", required: true, min: 2, max: 60 });
  const password = String(body.password ?? "");
  const setupToken = String(body.setupToken ?? "");

  if (password.length < 10) throw new ApiError(400, "Choose a password with at least 10 characters.");
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new ApiError(400, "Use a mix of letters and numbers in your password.");
  }
  const expected = process.env.ADMIN_SETUP_TOKEN;
  if (expected && setupToken !== expected) {
    throw new ApiError(403, "The setup token is incorrect. Check the ADMIN_SETUP_TOKEN value on your server.");
  }

  const admin = createAdmin(mail, name, password);
  const deviceId = `dev_${newId("")}`;
  registerDevice(admin.id, deviceId, req.headers.get("user-agent") ?? undefined, "First device");
  const { token, expiresAt } = createSession(admin.id, {
    ip,
    userAgent: req.headers.get("user-agent") ?? undefined,
    deviceId,
  });
  logActivity({ actor: mail, action: "admin.created", target: admin.id, ip });

  const secure = isSecureRequest(req);
  const res = ok({ created: true, admin: { email: admin.email, name: admin.name } });
  return withCookies(res, [sessionCookie(token, expiresAt, secure), deviceCookieValue(deviceId, secure)]);
});

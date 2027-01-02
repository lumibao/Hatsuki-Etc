import { clientIp, handler, ok } from "@/lib/api";
import { adminCount, listDevices, SESSION_COOKIE } from "@/lib/auth";
import { getRequestSession } from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public bootstrap endpoint for the admin login screen. */
export const GET = handler(async (req: Request) => {
  const hasAdmin = adminCount() > 0;
  const session = getRequestSession(req);
  return ok({
    hasAdmin,
    needsSetup: !hasAdmin,
    setupTokenRequired: Boolean(process.env.ADMIN_SETUP_TOKEN),
    authenticated: Boolean(session),
    admin: session ? { name: session.admin.name, email: session.admin.email } : null,
    twoFactorEnabled: session ? Boolean(session.admin.totp_enabled) : null,
    cookieName: SESSION_COOKIE,
    ip: clientIp(req),
    deviceCount: session ? listDevices(session.admin.id).length : 0,
  });
});

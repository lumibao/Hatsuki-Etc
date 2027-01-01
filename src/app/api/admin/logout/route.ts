import { assertSameOrigin, handler, ok } from "@/lib/api";
import { logActivity } from "@/lib/logging";
import { isSecureRequest, withCookies } from "@/lib/http";
import { clearedSessionCookie, getRequestSession, sessionCookie } from "@/lib/server-auth";
import { revokeSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const session = getRequestSession(req);
  if (session) {
    revokeSession(session.sessionId);
    logActivity({ actor: session.admin.email, action: "admin.logout", target: session.sessionId });
  }
  const res = ok({ signedOut: true });
  return withCookies(res, [clearedSessionCookie(isSecureRequest(req))]);
});

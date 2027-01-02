import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError } from "./api";
import { DEVICE_COOKIE, SESSION_COOKIE, resolveSession, type SessionContext } from "./auth";

/** Session helper for server components. */
export async function getServerSession(): Promise<SessionContext | null> {
  const store = await cookies();
  return resolveSession(store.get(SESSION_COOKIE)?.value);
}

/** Session helper for server components that must be authenticated. */
export async function requireServerAdmin(): Promise<SessionContext> {
  const session = await getServerSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function getDeviceId(): Promise<string> {
  const store = await cookies();
  return store.get(DEVICE_COOKIE)?.value ?? "";
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

/** Session helper for API route handlers (authoritative, server-side only). */
export function getRequestSession(req: Request): SessionContext | null {
  const jar = parseCookies(req.headers.get("cookie"));
  return resolveSession(jar[SESSION_COOKIE]);
}

/**
 * Every admin API route calls this. The session token is validated against the
 * database on each request, so a guessed or leaked URL grants nothing.
 */
export function requireRequestAdmin(req: Request): SessionContext {
  const session = getRequestSession(req);
  if (!session) throw new ApiError(401, "Administrator session required. Please sign in again.");
  return session;
}

export function deviceCookie(req: Request): string {
  const jar = parseCookies(req.headers.get("cookie"));
  return jar[DEVICE_COOKIE] ?? "";
}

export function sessionCookie(token: string, expiresAt: number, secure: boolean): string {
  const maxAge = Math.max(60, Math.floor((expiresAt - Date.now()) / 1000));
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

export function clearedSessionCookie(secure: boolean): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}

export function deviceCookieValue(deviceId: string, secure: boolean): string {
  return `${DEVICE_COOKIE}=${deviceId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}${secure ? "; Secure" : ""}`;
}

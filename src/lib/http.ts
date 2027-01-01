import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function isSecureRequest(req: Request): boolean {
  if (process.env.COOKIE_SECURE) return process.env.COOKIE_SECURE === "true";
  if (process.env.NODE_ENV !== "production") return false;
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return true;
}

/** Appends one or more Set-Cookie headers to a response. */
export function withCookies(res: NextResponse, cookies: string[]): NextResponse {
  for (const cookie of cookies) {
    if (cookie) res.headers.append("Set-Cookie", cookie);
  }
  return res;
}

export function noStore(res: NextResponse): NextResponse {
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export type RouteContext<T> = { params: Promise<T> };
export type AdminRequest = NextRequest | Request;

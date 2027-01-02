import { NextResponse } from "next/server";
import { get, now, run } from "./db";

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, { ...init, headers: { "Cache-Control": "no-store", ...(init?.headers || {}) } });
}

export function fail(status: number, error: string, details?: unknown) {
  return NextResponse.json({ ok: false, error, details }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Wraps a route handler with structured error handling + logging. */
export function handler<Args extends unknown[]>(
  fn: (req: Request, ...args: Args) => Promise<Response> | Response,
) {
  return async (req: Request, ...args: Args): Promise<Response> => {
    try {
      return await fn(req, ...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return fail(error.status, error.message, error.details);
      }
      const message = error instanceof Error ? error.message : "Unexpected error";
      const stack = error instanceof Error ? error.stack : undefined;
      try {
        run(
          `INSERT INTO error_logs (id, message, stack, url, user_agent, severity, context, created_at)
           VALUES (?, ?, ?, ?, ?, 'error', ?, ?)`,
          `err_${Math.random().toString(36).slice(2)}`,
          message.slice(0, 500),
          stack?.slice(0, 4000) ?? null,
          req.url.slice(0, 500),
          (req.headers.get("user-agent") || "").slice(0, 300),
          JSON.stringify({ method: req.method }),
          now(),
        );
      } catch {
        /* logging must never break the response */
      }
      console.error("[api]", message, stack);
      return fail(500, "Something went wrong on our side. Please try again or report the problem.");
    }
  };
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 60);
  return (req.headers.get("x-real-ip") || "unknown").slice(0, 60);
}

/**
 * CSRF / cross-site POST protection: cookies are SameSite=Lax and every
 * mutation must originate from our own origin.
 */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin) return; // same-origin form posts / curl without Origin header
  try {
    const originHost = new URL(origin).host;
    if (host && originHost !== host) throw new ApiError(403, "Cross-site request blocked.");
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(403, "Invalid origin.");
  }
}

export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 256_000): Promise<T> {
  const type = req.headers.get("content-type") || "";
  if (!type.includes("application/json")) throw new ApiError(415, "Expected a JSON request body.");
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "Request body too large.");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(400, "Malformed JSON body.");
  }
}

/* ------------------------------------------------------------------ limiter */

export interface LimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Fixed-window rate limiter persisted in SQLite so it survives restarts and is
 * shared across requests. Intended for sensitive actions only.
 */
export function rateLimit(key: string, max: number, windowMs: number): LimitResult {
  const ts = now();
  const row = get<{ count: number; window_start: number }>("SELECT count, window_start FROM rate_limits WHERE key = ?", key);
  if (!row || ts - row.window_start > windowMs) {
    run(
      "INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = ?",
      key,
      ts,
      ts,
    );
    return { allowed: true, remaining: max - 1, retryAfterSeconds: 0 };
  }
  if (row.count >= max) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (ts - row.window_start)) / 1000)),
    };
  }
  run("UPDATE rate_limits SET count = count + 1 WHERE key = ?", key);
  return { allowed: true, remaining: max - row.count - 1, retryAfterSeconds: 0 };
}

export function enforceLimit(key: string, max: number, windowMs: number, label = "requests"): void {
  const result = rateLimit(key, max, windowMs);
  if (!result.allowed) {
    throw new ApiError(
      429,
      `Too many ${label}. Please wait ${Math.ceil(result.retryAfterSeconds / 60) || 1} minute(s) and try again.`,
    );
  }
}

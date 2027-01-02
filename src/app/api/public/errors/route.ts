import { clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import { logError } from "@/lib/logging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Client-side error beacon (React error boundary + window.onerror). */
export const POST = handler(async (req: Request) => {
  const ip = clientIp(req);
  enforceLimit(`errors:${ip}`, 30, 60 * 1000, "error reports");

  const body = await readJson<Record<string, unknown>>(req, 64_000);
  const message = String(body.message ?? "Unknown client error").slice(0, 500);
  logError({
    message,
    stack: typeof body.stack === "string" ? body.stack.slice(0, 4000) : undefined,
    url: typeof body.url === "string" ? body.url.slice(0, 500) : undefined,
    userAgent: req.headers.get("user-agent") ?? undefined,
    severity: body.severity === "fatal" ? "fatal" : "error",
    context: { source: "client", ...(typeof body.context === "object" ? body.context : {}) },
  });
  return ok({ logged: true });
});

import { NextResponse } from "next/server";
import { get, newId, now, run } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Health endpoint used by uptime monitors (UptimeRobot, BetterStack) and by the
 * admin Health page. Records a check so uptime history survives restarts.
 */
export async function GET() {
  const started = Date.now();
  let dbOk = true;
  let orders24h = 0;
  let dbLatency = 0;
  try {
    const t0 = Date.now();
    const row = get<{ c: number }>("SELECT COUNT(*) AS c FROM orders WHERE created_at >= ?", now() - 86_400_000);
    dbLatency = Date.now() - t0;
    orders24h = Number(row?.c ?? 0);
  } catch {
    dbOk = false;
  }
  const latency = Date.now() - started;
  const status = dbOk ? "ok" : "degraded";

  try {
    run(
      "INSERT INTO health_checks (id, kind, status, latency_ms, detail, created_at) VALUES (?, 'http', ?, ?, ?, ?)",
      newId("hlt_"),
      status,
      latency,
      JSON.stringify({ dbLatency, orders24h }),
      now(),
    );
    // keep the table small
    run("DELETE FROM health_checks WHERE created_at < ?", now() - 30 * 86_400_000);
  } catch {
    /* ignore */
  }

  return NextResponse.json(
    {
      status,
      service: "hatsuki-instant-codes",
      version: "1.0.0",
      database: dbOk ? "connected" : "error",
      latencyMs: latency,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    { status: dbOk ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

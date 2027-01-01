import { all, get } from "./db";
import type { DashboardStats } from "./types";

function scalar(sql: string, ...params: (string | number)[]): number {
  const row = get<Record<string, number>>(sql, ...params);
  if (!row) return 0;
  const first = Object.values(row)[0];
  return Number(first ?? 0);
}

export function getDashboardStats(): DashboardStats {
  const status = (s: string) => scalar("SELECT COUNT(*) AS c FROM orders WHERE status = ? AND is_demo = 0", s);
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const dayStart = startOfDay.getTime();

  return {
    totalOrders: scalar("SELECT COUNT(*) AS c FROM orders WHERE is_demo = 0"),
    pendingOrders: status("pending_payment"),
    verificationOrders: status("payment_verification"),
    processingOrders: status("processing"),
    completedOrders: status("completed"),
    cancelledOrders: status("cancelled"),
    refundRequested: status("refund_requested"),
    refundedOrders: status("refunded"),
    grossRevenue: scalar(
      "SELECT COALESCE(SUM(amount), 0) AS s FROM orders WHERE is_demo = 0 AND status NOT IN ('cancelled','refunded')",
    ),
    confirmedRevenue: scalar(
      "SELECT COALESCE(SUM(amount), 0) AS s FROM orders WHERE is_demo = 0 AND status IN ('processing','completed')",
    ),
    todayOrders: scalar("SELECT COUNT(*) AS c FROM orders WHERE is_demo = 0 AND created_at >= ?", dayStart),
    todayRevenue: scalar(
      "SELECT COALESCE(SUM(amount), 0) AS s FROM orders WHERE is_demo = 0 AND status IN ('processing','completed') AND created_at >= ?",
      dayStart,
    ),
    unreadMessages: scalar("SELECT COUNT(*) AS c FROM messages WHERE read_at IS NULL"),
    openBugReports: scalar("SELECT COUNT(*) AS c FROM bug_reports WHERE status = 'open'"),
    pendingReviews: scalar("SELECT COUNT(*) AS c FROM reviews WHERE status = 'pending'"),
    unreadNotifications: scalar("SELECT COUNT(*) AS c FROM notifications WHERE read_at IS NULL"),
    errorCount24h: scalar("SELECT COUNT(*) AS c FROM error_logs WHERE created_at >= ?", Date.now() - 86_400_000),
    customers: scalar("SELECT COUNT(DISTINCT lower(email)) AS c FROM orders WHERE is_demo = 0"),
  };
}

export interface RevenuePoint {
  day: string;
  revenue: number;
  orders: number;
}

/** Last 7 days of confirmed revenue for the dashboard chart. */
export function getRevenueTrend(days = 7): RevenuePoint[] {
  const rows = all<{ day: string; revenue: number; orders: number }>(
    `SELECT strftime('%Y-%m-%d', created_at / 1000, 'unixepoch') AS day,
            COALESCE(SUM(CASE WHEN status IN ('processing','completed') THEN amount ELSE 0 END), 0) AS revenue,
            COUNT(*) AS orders
     FROM orders
     WHERE is_demo = 0 AND created_at >= ?
     GROUP BY day ORDER BY day ASC`,
    Date.now() - days * 86_400_000,
  );
  const map = new Map(rows.map((r) => [r.day, r]));
  const out: RevenuePoint[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(Date.now() - i * 86_400_000);
    const key = date.toISOString().slice(0, 10);
    const row = map.get(key);
    out.push({ day: key, revenue: Number(row?.revenue ?? 0), orders: Number(row?.orders ?? 0) });
  }
  return out;
}

export function getHealthSummary() {
  const since = Date.now() - 24 * 3600 * 1000;
  const checks = all<{ kind: string; status: string; latency_ms: number | null; created_at: number }>(
    "SELECT kind, status, latency_ms, created_at FROM health_checks WHERE created_at >= ? ORDER BY created_at DESC LIMIT 500",
    since,
  );
  const total = checks.length;
  const failures = checks.filter((c) => c.status !== "ok").length;
  const avgLatency = total ? Math.round(checks.reduce((sum, c) => sum + (c.latency_ms ?? 0), 0) / total) : 0;
  return {
    checks24h: total,
    failures24h: failures,
    uptimePct: total ? Number((((total - failures) / total) * 100).toFixed(2)) : 100,
    avgLatencyMs: avgLatency,
  };
}

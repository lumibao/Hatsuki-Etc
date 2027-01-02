import { all, newId, now, run } from "./db";

export function logActivity(params: {
  actor: string;
  action: string;
  target?: string;
  meta?: Record<string, unknown> | string;
  ip?: string;
}): void {
  try {
    run(
      `INSERT INTO activity_logs (id, actor, action, target, meta, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      newId("log_"),
      params.actor.slice(0, 120),
      params.action.slice(0, 120),
      params.target?.slice(0, 200) ?? null,
      typeof params.meta === "string" ? params.meta.slice(0, 1000) : JSON.stringify(params.meta ?? {}).slice(0, 1000),
      params.ip?.slice(0, 60) ?? null,
      now(),
    );
  } catch (error) {
    console.error("[activity-log]", error);
  }
}

export function listActivity(limit = 100) {
  return all<{
    id: string;
    actor: string;
    action: string;
    target: string | null;
    meta: string | null;
    ip: string | null;
    created_at: number;
  }>("SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT ?", limit);
}

export function logError(params: {
  message: string;
  stack?: string;
  url?: string;
  userAgent?: string;
  severity?: "info" | "warning" | "error" | "fatal";
  context?: unknown;
}): void {
  run(
    `INSERT INTO error_logs (id, message, stack, url, user_agent, severity, context, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    newId("err_"),
    params.message.slice(0, 500),
    params.stack?.slice(0, 5000) ?? null,
    params.url?.slice(0, 500) ?? null,
    params.userAgent?.slice(0, 300) ?? null,
    params.severity ?? "error",
    JSON.stringify(params.context ?? {}).slice(0, 2000),
    now(),
  );
}

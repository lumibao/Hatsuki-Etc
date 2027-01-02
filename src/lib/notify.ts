import { all, get, now, newId, run } from "./db";

/** Server-sent-event subscribers for real-time admin notifications. */
type Listener = (payload: string) => void;
const bus = new Map<string, Set<Listener>>();

export function subscribe(channel: string, listener: Listener): () => void {
  const set = bus.get(channel) ?? new Set<Listener>();
  set.add(listener);
  bus.set(channel, set);
  return () => {
    set.delete(listener);
    if (set.size === 0) bus.delete(channel);
  };
}

export function publish(channel: string, event: string, data: unknown): void {
  const set = bus.get(channel);
  if (!set) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const listener of set) {
    try {
      listener(payload);
    } catch {
      /* ignore broken connections */
    }
  }
}

export interface NotificationInput {
  kind: "order" | "message" | "payment" | "review" | "bug" | "system" | "refund";
  title: string;
  body?: string;
  link?: string;
}

export function createNotification(input: NotificationInput) {
  const id = newId("ntf_");
  run(
    `INSERT INTO notifications (id, kind, title, body, link, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    id,
    input.kind,
    input.title.slice(0, 200),
    (input.body ?? "").slice(0, 500),
    input.link ?? null,
    now(),
  );
  const row = get(`SELECT * FROM notifications WHERE id = ?`, id);
  publish("admin", "notification", row);
  publish("admin", "counts", countsSnapshot());
  // Optional email alert (only if SMTP is configured).
  void maybeEmailAlert(input);
  return row;
}

export function listNotifications(limit = 50) {
  return all(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT ?`, limit);
}

export function unreadNotificationCount(): number {
  const row = get<{ c: number }>("SELECT COUNT(*) AS c FROM notifications WHERE read_at IS NULL");
  return Number(row?.c ?? 0);
}

export function markNotificationsRead(ids?: string[]) {
  if (ids && ids.length) {
    for (const id of ids) run("UPDATE notifications SET read_at = ? WHERE id = ? AND read_at IS NULL", now(), id);
  } else {
    run("UPDATE notifications SET read_at = ? WHERE read_at IS NULL", now());
  }
  publish("admin", "counts", countsSnapshot());
}

export function countsSnapshot() {
  const count = (sql: string) => {
    const row = get<{ c: number }>(sql);
    return Number(row?.c ?? 0);
  };
  return {
    notifications: count("SELECT COUNT(*) AS c FROM notifications WHERE read_at IS NULL"),
    newOrders: count("SELECT COUNT(*) AS c FROM orders WHERE status = 'pending_payment'"),
    toVerify: count("SELECT COUNT(*) AS c FROM orders WHERE status = 'payment_verification'"),
    messages: count("SELECT COUNT(*) AS c FROM messages WHERE read_at IS NULL"),
    bugs: count("SELECT COUNT(*) AS c FROM bug_reports WHERE status = 'open'"),
    reviews: count("SELECT COUNT(*) AS c FROM reviews WHERE status = 'pending'"),
  };
}

/**
 * Email alerts are optional. When SMTP_HOST is configured the store sends a
 * plain notification through a generic SMTP relay; otherwise alerts stay
 * inside the dashboard (real-time + notification centre).
 */
async function maybeEmailAlert(input: NotificationInput): Promise<void> {
  const host = process.env.SMTP_HOST;
  const to = process.env.ADMIN_ALERT_EMAIL;
  if (!host || !to) return;
  try {
    const { sendMail } = await import("./mail");
    await sendMail({
      to,
      subject: `[HATSUKI] ${input.title}`,
      text: `${input.title}\n\n${input.body ?? ""}\n\nOpen the dashboard: ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin`,
    });
  } catch (error) {
    console.error("[notify] email alert failed", error);
  }
}

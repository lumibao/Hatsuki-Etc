import { assertSameOrigin, clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import { newId, now, run } from "@/lib/db";
import { createNotification } from "@/lib/notify";
import { logActivity } from "@/lib/logging";
import { email, text } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`message:${ip}`, 5, 10 * 60 * 1000, "messages");

  const body = await readJson<Record<string, unknown>>(req);
  const name = text(body.name, { label: "Your name", required: true, min: 2, max: 80 });
  const mail = email(body.email);
  const subject = text(body.subject, { label: "Subject", required: true, min: 3, max: 120 });
  const message = text(body.body, { label: "Message", required: true, min: 10, max: 2000 });
  const orderRef = text(body.orderRef, { label: "Order reference", max: 30 });

  const id = newId("msg_");
  run(
    `INSERT INTO messages (id, name, email, subject, body, order_ref, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id,
    name,
    mail,
    subject,
    message,
    orderRef || null,
    now(),
  );

  createNotification({
    kind: "message",
    title: `New message from ${name}`,
    body: `${subject} — ${message.slice(0, 120)}${message.length > 120 ? "…" : ""}`,
    link: "/admin/messages",
  });
  logActivity({ actor: mail, action: "message.created", target: id, ip });

  return ok({ id, received: true });
});

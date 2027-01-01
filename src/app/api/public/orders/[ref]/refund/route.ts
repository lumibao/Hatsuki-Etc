import { ApiError, assertSameOrigin, clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import { addOrderEvent, getOrderByRef, toPublicOrder } from "@/lib/orders";
import { createNotification } from "@/lib/notify";
import { logActivity } from "@/lib/logging";
import { formatPeso } from "@/lib/format";
import { text } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Customer-initiated refund request. The owner reviews it — nothing is refunded automatically. */
export const POST = handler(async (req: Request, ctx: { params: Promise<{ ref: string }> }) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`refund:${ip}`, 3, 30 * 60 * 1000, "refund requests");

  const { ref } = await ctx.params;
  const order = getOrderByRef(decodeURIComponent(ref));
  if (!order) throw new ApiError(404, "Order not found.");
  if (!["processing", "completed"].includes(order.status)) {
    throw new ApiError(409, "A refund can only be requested for a paid order. Message support if payment was sent but not recorded.");
  }

  const body = await readJson<Record<string, unknown>>(req);
  const reason = text(body.reason, { label: "Reason", required: true, min: 10, max: 600 });

  addOrderEvent(order.id, "refund_requested", `Refund requested by customer: ${reason}`, "customer", ip);
  createNotification({
    kind: "refund",
    title: `Refund requested · ${order.ref}`,
    body: `${order.customer_name} · ${formatPeso(order.amount)} · ${reason.slice(0, 120)}`,
    link: `/admin/orders/${order.id}`,
  });
  logActivity({ actor: order.email, action: "order.refund_requested", target: order.ref, ip });

  return ok(toPublicOrder(getOrderByRef(order.ref)!));
});

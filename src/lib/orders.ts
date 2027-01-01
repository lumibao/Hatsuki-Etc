import { ApiError } from "./api";
import { all, get, newId, now, orderRef, run, transaction } from "./db";
import { createNotification } from "./notify";
import { logActivity } from "./logging";
import { getProductBySlug, getProductById } from "./site-data";
import { formatPeso } from "./format";
import type { OrderStatus, PublicOrder, OrderRow, PaymentMethod } from "./types";
import { ORDER_STATUS_META } from "./types";
import { canTransition as allowedTransition } from "./transitions";

export { canTransition, ORDER_TRANSITIONS } from "./transitions";

export interface CreateOrderInput {
  productSlug: string;
  quantity?: number;
  customerName: string;
  robloxUsername: string;
  email: string;
  phone?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export function createOrder(input: CreateOrderInput, meta: { ip?: string; userAgent?: string }): OrderRow {
  const product = getProductBySlug(input.productSlug);
  if (!product) throw new ApiError(404, "That Robux package is no longer available.");
  const quantity = Math.min(Math.max(1, input.quantity ?? 1), 10);
  const amount = product.price * quantity;

  const id = newId("ord_");
  let ref = orderRef();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const clash = get<{ id: string }>("SELECT id FROM orders WHERE ref = ?", ref);
    if (!clash) break;
    ref = orderRef();
  }

  transaction(() => {
    run(
      `INSERT INTO orders (
        id, ref, customer_name, roblox_username, email, phone, product_id, product_name, robux, quantity,
        amount, payment_method, notes, status, ip, user_agent, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?, ?)`,
      id,
      ref,
      input.customerName,
      input.robloxUsername,
      input.email.toLowerCase(),
      input.phone ?? null,
      product.id,
      product.name,
      product.robux,
      quantity,
      amount,
      input.paymentMethod,
      input.notes ?? null,
      meta.ip ?? null,
      (meta.userAgent ?? "").slice(0, 300),
      now(),
      now(),
    );
    run(
      `INSERT INTO order_events (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      newId("evt_"),
      id,
      "pending_payment",
      "Order submitted by customer. Awaiting GCash/Maya payment.",
      "customer",
      now(),
    );
  });

  createNotification({
    kind: "order",
    title: `New order ${ref}`,
    body: `${input.customerName} ordered ${product.name} (${formatPeso(amount)}) via ${input.paymentMethod.toUpperCase()}.`,
    link: `/admin/orders/${id}`,
  });
  logActivity({
    actor: input.email,
    action: "order.created",
    target: ref,
    meta: { product: product.name, amount, method: input.paymentMethod },
    ip: meta.ip,
  });

  return getOrderById(id)!;
}

export function getOrderById(id: string): OrderRow | null {
  return get<OrderRow>("SELECT * FROM orders WHERE id = ?", id);
}

export function getOrderByRef(ref: string): OrderRow | null {
  return get<OrderRow>("SELECT * FROM orders WHERE ref = ?", ref.trim().toUpperCase());
}

export function orderEvents(orderId: string) {
  return all<{ id: string; status: OrderStatus; note: string | null; actor: string; created_at: number }>(
    "SELECT id, status, note, actor, created_at FROM order_events WHERE order_id = ? ORDER BY created_at ASC",
    orderId,
  );
}

export function hasPaymentProof(orderId: string): boolean {
  const row = get<{ c: number }>(
    "SELECT COUNT(*) AS c FROM files WHERE order_id = ? AND purpose = 'payment_proof'",
    orderId,
  );
  return Number(row?.c ?? 0) > 0;
}

/** Customer facing projection — never exposes internal notes, IPs or other customers. */
export function toPublicOrder(order: OrderRow): PublicOrder {
  return {
    ref: order.ref,
    customer_name: order.customer_name,
    roblox_username: order.roblox_username,
    product_name: order.product_name,
    robux: order.robux,
    quantity: order.quantity,
    amount: order.amount,
    payment_method: order.payment_method,
    status: order.status,
    payment_ref: order.payment_ref,
    delivered_code: order.status === "completed" ? order.delivered_code : null,
    created_at: order.created_at,
    updated_at: order.updated_at,
    events: orderEvents(order.id).map((e) => ({
      status: e.status,
      note: e.note,
      created_at: e.created_at,
      actor: e.actor,
    })),
    has_proof: hasPaymentProof(order.id),
  };
}

export function addOrderEvent(orderId: string, status: OrderStatus, note: string | null, actor: string, ip?: string) {
  run(
    `INSERT INTO order_events (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    newId("evt_"),
    orderId,
    status,
    note,
    actor,
    now(),
  );
  run("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?", status, now(), orderId);
  logActivity({ actor, action: "order.status", target: orderId, meta: { status, note }, ip });
}

export function submitPaymentProof(
  order: OrderRow,
  input: { paymentRef?: string; payerName?: string; note?: string },
  meta: { ip?: string },
): void {
  if (order.status !== "pending_payment" && order.status !== "payment_verification") {
    throw new ApiError(409, `This order can no longer accept payment proof (status: ${order.status}).`);
  }
  run(
    "UPDATE orders SET payment_ref = COALESCE(?, payment_ref), payer_name = COALESCE(?, payer_name), updated_at = ? WHERE id = ?",
    input.paymentRef || null,
    input.payerName || null,
    now(),
    order.id,
  );
  if (order.status === "pending_payment") {
    addOrderEvent(
      order.id,
      "payment_verification",
      input.note || "Payment proof submitted by customer. Waiting for manual verification.",
      "customer",
      meta.ip,
    );
    createNotification({
      kind: "payment",
      title: `Payment proof for ${order.ref}`,
      body: `${order.customer_name} submitted proof for ${formatPeso(order.amount)}. Verify the transfer in the dashboard.`,
      link: `/admin/orders/${order.id}`,
    });
  } else {
    addOrderEvent(order.id, "payment_verification", "Additional payment details submitted by customer.", "customer", meta.ip);
    createNotification({
      kind: "payment",
      title: `Updated proof for ${order.ref}`,
      body: `${order.customer_name} re-submitted payment details.`,
      link: `/admin/orders/${order.id}`,
    });
  }
}

export interface AdminTransitionInput {
  status: OrderStatus;
  note?: string;
  deliveredCode?: string;
  refundedAmount?: number;
  cancelReason?: string;
}

export function adminTransition(order: OrderRow, input: AdminTransitionInput, actor: string, ip?: string): OrderRow {
  if (order.status === input.status) throw new ApiError(400, "Order is already in that status.");
  if (!allowedTransition(order.status, input.status)) {
    throw new ApiError(
      400,
      `Cannot move an order from "${ORDER_STATUS_META[order.status].label}" to "${ORDER_STATUS_META[input.status].label}".`,
    );
  }
  if (input.status === "completed" && order.status !== "processing" && order.status !== "refund_requested") {
    throw new ApiError(400, "Move the order to Processing and verify payment before completing it.");
  }

  transaction(() => {
    run(
      `UPDATE orders SET
         status = ?, admin_notes = COALESCE(?, admin_notes),
         delivered_code = COALESCE(?, delivered_code),
         delivered_at = CASE WHEN ? = 'completed' THEN ? ELSE delivered_at END,
         completed_at = CASE WHEN ? = 'completed' THEN ? ELSE completed_at END,
         cancelled_reason = COALESCE(?, cancelled_reason),
         refunded_amount = COALESCE(?, refunded_amount),
         updated_at = ?
       WHERE id = ?`,
      input.status,
      input.note || null,
      input.deliveredCode || null,
      input.status,
      now(),
      input.status,
      now(),
      input.status === "cancelled" ? input.cancelReason ?? input.note ?? "Cancelled by store" : null,
      input.status === "refunded" ? input.refundedAmount ?? order.amount : null,
      now(),
      order.id,
    );
    run(
      `INSERT INTO order_events (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      newId("evt_"),
      order.id,
      input.status,
      input.note || null,
      actor,
      now(),
    );
  });

  logActivity({
    actor,
    action: "order.transition",
    target: order.ref,
    meta: { from: order.status, to: input.status, note: input.note ?? null },
    ip,
  });

  createNotification({
    kind: input.status === "refunded" || input.status === "refund_requested" ? "refund" : "order",
    title: `${order.ref} → ${ORDER_STATUS_META[input.status].label}`,
    body: `${order.customer_name} · ${formatPeso(order.amount)}`,
    link: `/admin/orders/${order.id}`,
  });

  return getOrderById(order.id)!;
}

export interface OrderFilters {
  status?: OrderStatus | "all";
  search?: string;
  limit?: number;
}

export function listOrders(filters: OrderFilters = {}): OrderRow[] {
  const clauses: string[] = ["is_demo = 0"];
  const params: (string | number)[] = [];
  if (filters.status && filters.status !== "all") {
    clauses.push("status = ?");
    params.push(filters.status);
  }
  if (filters.search) {
    clauses.push("(ref LIKE ? OR customer_name LIKE ? OR email LIKE ? OR roblox_username LIKE ?)");
    const like = `%${filters.search.trim()}%`;
    params.push(like, like, like, like);
  }
  const limit = Math.min(Math.max(filters.limit ?? 100, 1), 500);
  params.push(limit);
  return all<OrderRow>(
    `SELECT * FROM orders WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC LIMIT ?`,
    ...params,
  );
}

export function countOrdersByStatus() {
  const rows = all<{ status: OrderStatus; c: number }>(
    "SELECT status, COUNT(*) AS c FROM orders WHERE is_demo = 0 GROUP BY status",
  );
  const map = new Map<OrderStatus, number>();
  for (const row of rows) map.set(row.status, Number(row.c));
  return map;
}

export function productForOrder(order: OrderRow) {
  return order.product_id ? getProductById(order.product_id) : null;
}

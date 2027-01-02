import type { OrderStatus } from "./types";

/**
 * Explicit order state machine (client + server safe).
 * Nothing can jump straight to "completed" from pending payment, and only the
 * owner can move an order forward.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["payment_verification", "cancelled"],
  payment_verification: ["processing", "pending_payment", "cancelled"],
  processing: ["completed", "cancelled", "refund_requested"],
  completed: ["refund_requested"],
  cancelled: [],
  refund_requested: ["refunded", "completed"],
  refunded: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export const CUSTOMER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["payment_verification"],
  payment_verification: [],
  processing: ["refund_requested"],
  completed: ["refund_requested"],
  cancelled: [],
  refund_requested: [],
  refunded: [],
};

export const TRANSITION_LABELS: Partial<Record<OrderStatus, { label: string; tone: "primary" | "ghost" | "danger" | "success"; hint: string }>> = {
  payment_verification: {
    label: "Request new proof",
    tone: "ghost",
    hint: "Send the order back to Pending Payment so the customer can re-upload a receipt.",
  },
  processing: {
    label: "Verify payment & process",
    tone: "primary",
    hint: "Confirm you matched the GCash/Maya transfer to this order. The customer will see Processing.",
  },
  completed: {
    label: "Deliver & mark completed",
    tone: "success",
    hint: "Paste the code or delivery note. Only do this after the customer actually received the Robux.",
  },
  cancelled: {
    label: "Cancel order",
    tone: "danger",
    hint: "Cancel when payment never arrived or the customer backed out.",
  },
  refund_requested: {
    label: "Mark refund requested",
    tone: "ghost",
    hint: "Log a customer refund request. The customer sees Refund Requested on their order page.",
  },
  refunded: {
    label: "Mark refunded",
    tone: "ghost",
    hint: "Confirm the money was sent back to the customer's GCash/Maya account.",
  },
  pending_payment: {
    label: "Send back to pending payment",
    tone: "ghost",
    hint: "Use when the proof does not match the transfer.",
  },
};

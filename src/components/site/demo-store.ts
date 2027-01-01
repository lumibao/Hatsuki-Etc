"use client";

import type { PublicOrder } from "@/lib/types";
import type { BugInput, MessageInput, OrderInput, ProofInput, ReviewInput, StoreAdapter } from "./store";
import { demoProducts } from "./store";

/**
 * Demo adapter — everything stays in the browser. No request ever reaches the
 * server, no real order exists, and no customer data is created.
 */

const KEY = "hatsuki_demo_state_v1";

interface DemoOrder {
  ref: string;
  customerName: string;
  robloxUsername: string;
  email: string;
  productName: string;
  robux: number;
  quantity: number;
  amount: number;
  paymentMethod: "gcash" | "maya";
  status: PublicOrder["status"];
  paymentRef: string | null;
  deliveredCode: string | null;
  createdAt: number;
  schedule: { status: PublicOrder["status"]; at: number | null; note: string | null; actor: string }[];
  hasProof: boolean;
}

interface DemoState {
  orders: DemoOrder[];
  messages: number;
  bugs: { ref: string; description: string; page: string; createdAt: number }[];
  reviews: number;
}

function emptyState(): DemoState {
  return { orders: [], messages: 0, bugs: [], reviews: 0 };
}

function read(): DemoState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as DemoState;
    return { ...emptyState(), ...parsed };
  } catch {
    return emptyState();
  }
}

function write(state: DemoState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function demoStateSnapshot(): DemoState {
  return read();
}

export function resetDemoState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}

function randomRef(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `DEMO-2027-${out}`;
}

function toPublic(order: DemoOrder): PublicOrder {
  return {
    ref: order.ref,
    customer_name: order.customerName,
    roblox_username: order.robloxUsername,
    product_name: order.productName,
    robux: order.robux,
    quantity: order.quantity,
    amount: order.amount,
    payment_method: order.paymentMethod,
    status: order.status,
    payment_ref: order.paymentRef,
    delivered_code: order.status === "completed" ? order.deliveredCode : null,
    created_at: order.createdAt,
    updated_at: order.createdAt,
    has_proof: order.hasProof,
    events: order.schedule
      .filter((s) => s.at !== null)
      .map((s) => ({ status: s.status, note: s.note, created_at: s.at as number, actor: s.actor })),
  };
}

function delay(ms = 420): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createDemoAdapter(): StoreAdapter {
  return {
    async createOrder(input: OrderInput) {
      await delay();
      const product = demoProducts().find((p) => p.slug === input.productSlug);
      if (!product) throw new Error("That package is not available in the demo catalogue.");
      const state = read();
      const ref = randomRef();
      const amount = product.price * input.quantity;
      const order: DemoOrder = {
        ref,
        customerName: input.customerName,
        robloxUsername: input.robloxUsername,
        email: input.email,
        productName: product.name,
        robux: product.robux,
        quantity: input.quantity,
        amount,
        paymentMethod: input.paymentMethod,
        status: "pending_payment",
        paymentRef: null,
        deliveredCode: null,
        createdAt: Date.now(),
        hasProof: false,
        schedule: [
          {
            status: "pending_payment",
            at: Date.now(),
            note: "Demo order created locally. Nothing was sent to the store.",
            actor: "demo",
          },
          { status: "payment_verification", at: null, note: null, actor: "demo" },
          { status: "processing", at: null, note: null, actor: "demo" },
          { status: "completed", at: null, note: null, actor: "demo" },
        ],
      };
      state.orders.unshift(order);
      write(state);
      return { ref, amount };
    },

    async getOrder(ref: string) {
      await delay(220);
      const state = read();
      const order = state.orders.find((o) => o.ref.toUpperCase() === ref.trim().toUpperCase());
      if (!order) throw new Error("No demo order with that reference. Demo orders live only in this browser.");
      return toPublic(order);
    },

    async submitProof(ref: string, input: ProofInput) {
      await delay();
      const state = read();
      const order = state.orders.find((o) => o.ref.toUpperCase() === ref.trim().toUpperCase());
      if (!order) throw new Error("Demo order not found in this browser.");
      order.hasProof = Boolean(input.file) || order.hasProof;
      order.paymentRef = input.paymentRef || order.paymentRef;
      if (order.status === "pending_payment") {
        order.status = "payment_verification";
        const slot = order.schedule.find((s) => s.status === "payment_verification");
        if (slot) {
          slot.at = Date.now();
          slot.note = "Demo: proof captured in your browser only. An admin would verify this manually.";
          slot.actor = "customer";
        }
      }
      write(state);
      return toPublic(order);
    },

    async sendMessage() {
      await delay();
      const state = read();
      state.messages += 1;
      write(state);
    },

    async submitReview() {
      await delay();
      const state = read();
      state.reviews += 1;
      write(state);
      return { pending: true };
    },

    async requestRefund(ref: string, reason: string) {
      await delay();
      const state = read();
      const order = state.orders.find((o) => o.ref.toUpperCase() === ref.trim().toUpperCase());
      if (!order) throw new Error("Demo order not found in this browser.");
      if (!["processing", "completed"].includes(order.status)) {
        throw new Error("A refund can only be requested for a paid order.");
      }
      order.status = "refund_requested";
      order.schedule.push({
        status: "refund_requested",
        at: Date.now(),
        note: `Demo: refund requested — ${reason}`,
        actor: "customer",
      });
      write(state);
      return toPublic(order);
    },

    async reportBug(input: BugInput) {
      await delay();
      const state = read();
      const ref = `DEMO-BUG-${Math.floor(Math.random() * 9000 + 1000)}`;
      state.bugs.unshift({ ref, description: input.description, page: input.page, createdAt: Date.now() });
      write(state);
      return { ref };
    },
  };
}

/** Lets the demo visitor walk an order through the workflow without admin access. */
export function advanceDemoOrder(ref: string): PublicOrder | null {
  const state = read();
  const order = state.orders.find((o) => o.ref.toUpperCase() === ref.toUpperCase());
  if (!order) return null;
  const order2: PublicOrder["status"][] = ["pending_payment", "payment_verification", "processing", "completed"];
  const currentIndex = order2.indexOf(order.status);
  if (currentIndex < 0 || currentIndex >= order2.length - 1) return toPublic(order);
  const next = order2[currentIndex + 1];
  order.status = next;
  const slot = order.schedule.find((s) => s.status === next);
  if (slot) {
    slot.at = Date.now();
    slot.actor = "admin (simulated)";
    slot.note =
      next === "processing"
        ? "Demo: payment marked as verified (simulated admin action)."
        : next === "completed"
          ? "Demo: code delivered. In the live store this requires the owner's confirmation."
          : "Demo: proof reviewed (simulated).";
  }
  if (next === "completed") order.deliveredCode = "DEMO-CODE-4F7K-92QX";
  write(state);
  return toPublic(order);
}

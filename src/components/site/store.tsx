"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { SiteData, PublicOrder, PaymentMethod } from "@/lib/types";
import { SEED_ANNOUNCEMENTS, SEED_PRODUCTS, SAMPLE_REVIEWS, DEFAULT_CONTENT } from "@/lib/brand";
import type { AnnouncementRow, Product, ReviewRow } from "@/lib/types";

export type StoreMode = "live" | "demo";

export interface OrderInput {
  productSlug: string;
  quantity: number;
  customerName: string;
  robloxUsername: string;
  email: string;
  phone?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface ProofInput {
  paymentRef?: string;
  payerName?: string;
  note?: string;
  file?: File | null;
}

export interface MessageInput {
  name: string;
  email: string;
  subject: string;
  body: string;
  orderRef?: string;
}

export interface ReviewInput {
  name: string;
  email?: string;
  rating: number;
  body: string;
  productName?: string;
  orderRef?: string;
}

export interface BugInput {
  description: string;
  page: string;
  deviceType: string;
  contact?: string;
  severity?: string;
  screenshot?: File | null;
}

export interface StoreAdapter {
  createOrder(input: OrderInput): Promise<{ ref: string; amount: number }>;
  getOrder(ref: string): Promise<PublicOrder>;
  submitProof(ref: string, input: ProofInput): Promise<PublicOrder>;
  sendMessage(input: MessageInput): Promise<void>;
  submitReview(input: ReviewInput): Promise<{ pending: boolean }>;
  reportBug(input: BugInput): Promise<{ ref: string }>;
  requestRefund(ref: string, reason: string): Promise<PublicOrder>;
}

export interface StoreValue {
  mode: StoreMode;
  data: SiteData;
  adapter: StoreAdapter;
  /** Prefixes internal links for the active mode ("" or "/demo"). */
  href: (path: string) => string;
  refresh: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

export function useHref() {
  return useStore().href;
}

export function StoreProvider({
  mode,
  data,
  adapter,
  base,
  refresh,
  children,
}: {
  mode: StoreMode;
  data: SiteData;
  adapter: StoreAdapter;
  base: string;
  refresh?: () => void;
  children: React.ReactNode;
}) {
  const href = useCallback(
    (path: string) => {
      if (!path.startsWith("/")) return path;
      if (mode === "live") return path;
      return path === "/" ? base : `${base}${path}`;
    },
    [base, mode],
  );

  const value = useMemo<StoreValue>(
    () => ({ mode, data, adapter, href, refresh: refresh ?? (() => window.location.reload()) }),
    [mode, data, adapter, href, refresh],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/* --------------------------------------------------------------- live API */

async function parse<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; data?: T; error?: string };
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || "Something went wrong. Please try again.");
  }
  return json.data as T;
}

export const liveAdapter: StoreAdapter = {
  async createOrder(input) {
    const res = await fetch("/api/public/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = await parse<{ ref: string; amount: number }>(res);
    return { ref: data.ref, amount: data.amount };
  },
  async getOrder(ref) {
    const res = await fetch(`/api/public/orders/${encodeURIComponent(ref)}`, { cache: "no-store" });
    return parse<PublicOrder>(res);
  },
  async submitProof(ref, input) {
    const form = new FormData();
    if (input.paymentRef) form.set("paymentRef", input.paymentRef);
    if (input.payerName) form.set("payerName", input.payerName);
    if (input.note) form.set("note", input.note);
    if (input.file) form.set("file", input.file);
    const res = await fetch(`/api/public/orders/${encodeURIComponent(ref)}/proof`, {
      method: "POST",
      body: form,
    });
    return parse<PublicOrder>(res);
  },
  async sendMessage(input) {
    const res = await fetch("/api/public/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    await parse(res);
  },
  async submitReview(input) {
    const res = await fetch("/api/public/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = await parse<{ pending: boolean }>(res);
    return { pending: Boolean(data?.pending) };
  },
  async requestRefund(ref, reason) {
    const res = await fetch(`/api/public/orders/${encodeURIComponent(ref)}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    return parse<PublicOrder>(res);
  },
  async reportBug(input) {
    const form = new FormData();
    form.set("description", input.description);
    form.set("page", input.page);
    form.set("deviceType", input.deviceType);
    if (input.contact) form.set("contact", input.contact);
    if (input.severity) form.set("severity", input.severity);
    if (input.screenshot) form.set("screenshot", input.screenshot);
    const res = await fetch("/api/public/bugs", { method: "POST", body: form });
    const data = await parse<{ ref: string }>(res);
    return { ref: data.ref };
  },
};

/* ------------------------------------------------------------- demo seed */

const nowMs = Date.now();

export function demoProducts(): Product[] {
  return SEED_PRODUCTS.map((product, index) => ({
    id: `demo_prd_${index}`,
    slug: product.slug,
    name: product.name,
    robux: product.robux,
    price: product.price,
    compare_price: product.compare,
    description: product.description,
    badge: product.badge,
    delivery_time: "1–5 minutes",
    image: null,
    active: 1,
    featured: product.featured,
    sort_order: index,
    created_at: nowMs,
    updated_at: nowMs,
  }));
}

export function demoReviews(): ReviewRow[] {
  return SAMPLE_REVIEWS.map((review, index) => ({
    id: `demo_rev_${index}`,
    customer_name: review.name,
    rating: review.rating,
    body: review.body,
    product_name: review.product,
    order_ref: `DEMO-REF-${1000 + index}`,
    verified: 1,
    status: "published" as const,
    proof_file_id: null,
    admin_reply: null,
    created_at: nowMs - (index + 1) * 86_400_000,
    published_at: nowMs - (index + 1) * 86_400_000,
  }));
}

export function demoAnnouncements(): AnnouncementRow[] {
  return [
    ...SEED_ANNOUNCEMENTS,
    {
      title: "Demo mode announcement",
      body:
        "This announcement is part of the demo dataset. In the live store, announcements are published from the admin dashboard and appear here instantly.",
      kind: "promo",
      pinned: 0,
    },
  ].map((item, index) => ({
    id: `demo_ann_${index}`,
    title: item.title,
    body: item.body,
    kind: item.kind,
    pinned: item.pinned,
    published: 1,
    created_at: nowMs - index * 3_600_000,
    published_at: nowMs - index * 3_600_000,
  }));
}

export function demoData(): SiteData {
  const reviews = demoReviews();
  return {
    products: demoProducts(),
    reviews,
    announcements: demoAnnouncements(),
    content: { ...DEFAULT_CONTENT, announcement_bar: "DEMO MODE — sample data only, nothing is sent to the store owner" },
    stats: {
      ordersDelivered: 1284,
      robuxDelivered: 612_400,
      reviewsCount: reviews.length,
      averageRating: 4.9,
    },
  };
}

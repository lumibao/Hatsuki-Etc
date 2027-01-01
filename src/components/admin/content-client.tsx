"use client";

import { useState } from "react";
import type { SiteContent } from "@/lib/types";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";

const GROUPS: { title: string; hint: string; fields: { key: keyof SiteContent; label: string; type?: "text" | "textarea" | "toggle"; placeholder?: string }[] }[] = [
  {
    title: "Brand & hero",
    hint: "The first thing customers read. Keep it specific and honest.",
    fields: [
      { key: "brand_name", label: "Brand name" },
      { key: "tagline", label: "Tagline" },
      { key: "hero_badge", label: "Hero badge text" },
      { key: "hero_title", label: "Hero headline", type: "textarea" },
      { key: "hero_subtitle", label: "Hero subheadline", type: "textarea" },
      { key: "trust_note", label: "Trust note (footer/support card)", type: "textarea" },
    ],
  },
  {
    title: "Payment accounts",
    hint: "Customers copy these numbers on the checkout and order pages. Double-check them.",
    fields: [
      { key: "gcash_name", label: "GCash account name" },
      { key: "gcash_number", label: "GCash number" },
      { key: "maya_name", label: "Maya account name" },
      { key: "maya_number", label: "Maya number" },
      { key: "payment_note", label: "Payment safety note", type: "textarea" },
    ],
  },
  {
    title: "Delivery & support",
    hint: "Shown on the delivery information and contact sections.",
    fields: [
      { key: "delivery_note", label: "Delivery note", type: "textarea" },
      { key: "hours", label: "Support hours" },
      { key: "support_email", label: "Support email" },
      { key: "support_phone", label: "Support mobile / Viber" },
      { key: "facebook_url", label: "Facebook page URL" },
      { key: "messenger_url", label: "Messenger link" },
      { key: "refund_policy_summary", label: "Refund summary", type: "textarea" },
    ],
  },
  {
    title: "Announcement bar",
    hint: "The scrolling strip at the very top of every page.",
    fields: [
      { key: "announcement_active", label: "Show announcement bar", type: "toggle" },
      { key: "announcement_bar", label: "Announcement bar text", type: "textarea" },
    ],
  },
];

export function ContentClient({ content }: { content: SiteContent }) {
  const { push } = useToast();
  const { run, busy, error } = useAdminAction((message) => push(message, "success"));
  const [form, setForm] = useState<Record<string, string | boolean>>({ ...content });

  const save = async () => {
    const payload: Record<string, unknown> = {};
    for (const group of GROUPS) {
      for (const field of group.fields) payload[field.key as string] = form[field.key as string];
    }
    await run("content.update", { values: payload }, "Website content saved");
  };

  return (
    <div className="stack" style={{ gap: 14 }}>
      {GROUPS.map((group) => (
        <section key={group.title} className="admin-panel">
          <div className="admin-panel__head">
            <span className="admin-panel__title">{group.title}</span>
            <span className="tiny muted">{group.hint}</span>
          </div>
          <div className="admin-panel__body" style={{ display: "grid", gap: 12 }}>
            {group.fields.map((field) => {
              const value = form[field.key as string];
              if (field.type === "toggle") {
                return (
                  <label key={field.key as string} className="choice">
                    <input
                      type="checkbox"
                      checked={Boolean(value)}
                      onChange={(event) => setForm({ ...form, [field.key as string]: event.target.checked })}
                    />
                    {field.label}
                  </label>
                );
              }
              if (field.type === "textarea") {
                return (
                  <div key={field.key as string} className="field">
                    <label className="label">{field.label}</label>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 78 }}
                      value={String(value ?? "")}
                      onChange={(event) => setForm({ ...form, [field.key as string]: event.target.value })}
                      maxLength={1200}
                    />
                  </div>
                );
              }
              return (
                <div key={field.key as string} className="field">
                  <label className="label">{field.label}</label>
                  <input
                    className="input"
                    value={String(value ?? "")}
                    onChange={(event) => setForm({ ...form, [field.key as string]: event.target.value })}
                    maxLength={300}
                  />
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {error ? <div className="alert alert--error">{error}</div> : null}

      <div className="row" style={{ gap: 10, position: "sticky", bottom: 78 }}>
        <button type="button" className="btn btn--block" disabled={busy !== null} onClick={save}>
          {busy ? <span className="spinner" /> : null} Save all content
        </button>
      </div>
      <p className="hint">Changes appear on the storefront on the next page load — no deployment needed.</p>
    </div>
  );
}

"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { formatPeso } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { Modal } from "../ui/modal";
import { IconEdit, IconPlus, IconTrash } from "../ui/icons";

interface Draft {
  id?: string;
  name: string;
  robux: string;
  price: string;
  comparePrice: string;
  description: string;
  badge: string;
  deliveryTime: string;
  active: boolean;
  featured: boolean;
  sortOrder: string;
}

const EMPTY: Draft = {
  name: "",
  robux: "",
  price: "",
  comparePrice: "",
  description: "",
  badge: "",
  deliveryTime: "1–5 minutes",
  active: true,
  featured: false,
  sortOrder: "0",
};

export function ProductsClient({ products }: { products: Product[] }) {
  const { push } = useToast();
  const { run, busy, error } = useAdminAction((message) => push(message, "success"));
  const [draft, setDraft] = useState<Draft | null>(null);

  const openEdit = (product: Product) =>
    setDraft({
      id: product.id,
      name: product.name,
      robux: String(product.robux),
      price: (product.price / 100).toString(),
      comparePrice: product.compare_price ? (product.compare_price / 100).toString() : "",
      description: product.description ?? "",
      badge: product.badge ?? "",
      deliveryTime: product.delivery_time ?? "1–5 minutes",
      active: Boolean(product.active),
      featured: Boolean(product.featured),
      sortOrder: String(product.sort_order),
    });

  const save = async () => {
    if (!draft) return;
    const payload = {
      name: draft.name,
      robux: draft.robux,
      price: draft.price,
      comparePrice: draft.comparePrice,
      description: draft.description,
      badge: draft.badge,
      deliveryTime: draft.deliveryTime,
      active: draft.active,
      featured: draft.featured,
      sortOrder: draft.sortOrder,
    };
    const result = draft.id
      ? await run("product.update", { id: draft.id, ...payload }, "Package updated")
      : await run("product.create", payload, "Package created");
    if (result) setDraft(null);
  };

  return (
    <>
      <div className="row row--between row--wrap" style={{ gap: 10 }}>
        <p className="small muted">
          {products.length} package{products.length === 1 ? "" : "s"} · prices are in pesos and shown instantly on the storefront.
        </p>
        <button type="button" className="btn btn--sm" onClick={() => setDraft({ ...EMPTY })}>
          <IconPlus size={15} /> Add package
        </button>
      </div>

      <div className="stack" style={{ gap: 10 }}>
        {products.map((product) => (
          <section key={product.id} className="admin-panel">
            <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
              <div className="row row--between row--wrap" style={{ gap: 10 }}>
                <div>
                  <div className="admin-row__title">
                    {product.name}
                    {product.badge ? <span className="badge badge--cyan">{product.badge}</span> : null}
                    {product.featured ? <span className="badge badge--violet">featured</span> : null}
                    {!product.active ? <span className="badge badge--red">hidden</span> : null}
                  </div>
                  <div className="admin-row__meta">
                    <span>{product.robux.toLocaleString("en-PH")} Robux</span>
                    <span>·</span>
                    <span>{product.delivery_time}</span>
                    <span>·</span>
                    <span className="mono">/{product.slug}</span>
                  </div>
                </div>
                <div className="row" style={{ gap: 10 }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700 }}>{formatPeso(product.price)}</div>
                    {product.compare_price ? (
                      <div className="tiny muted" style={{ textDecoration: "line-through" }}>
                        {formatPeso(product.compare_price)}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
              <p className="small muted">{product.description}</p>
              <div className="row row--wrap" style={{ gap: 6 }}>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(product)}>
                  <IconEdit size={14} /> Edit
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={busy !== null}
                  onClick={() => void run("product.update", { id: product.id, active: !product.active }, product.active ? "Package hidden" : "Package shown")}
                >
                  {product.active ? "Hide from store" : "Show in store"}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={busy !== null}
                  onClick={() => void run("product.update", { id: product.id, featured: !product.featured }, "Featured updated")}
                >
                  {product.featured ? "Unfeature" : "Feature on home"}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={busy !== null}
                  onClick={() => {
                    if (window.confirm(`Delete ${product.name}? Existing orders keep their history.`)) {
                      void run("product.delete", { id: product.id }, "Package deleted");
                    }
                  }}
                >
                  <IconTrash size={14} /> Delete
                </button>
              </div>
            </div>
          </section>
        ))}
      </div>

      <Modal
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit package" : "New package"}
        subtitle="Changes go live on the storefront immediately."
      >
        {draft ? (
          <div className="stack" style={{ gap: 12 }}>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Package name</label>
                <input className="input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="800 Robux" />
              </div>
              <div className="field">
                <label className="label">Robux amount</label>
                <input className="input" inputMode="numeric" value={draft.robux} onChange={(event) => setDraft({ ...draft, robux: event.target.value })} placeholder="800" />
              </div>
              <div className="field">
                <label className="label">Price (₱)</label>
                <input className="input" inputMode="decimal" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} placeholder="650" />
              </div>
              <div className="field">
                <label className="label">Compare-at price (₱, optional)</label>
                <input className="input" inputMode="decimal" value={draft.comparePrice} onChange={(event) => setDraft({ ...draft, comparePrice: event.target.value })} placeholder="700" />
              </div>
              <div className="field">
                <label className="label">Badge (optional)</label>
                <input className="input" value={draft.badge} onChange={(event) => setDraft({ ...draft, badge: event.target.value })} placeholder="Popular" maxLength={24} />
              </div>
              <div className="field">
                <label className="label">Delivery time</label>
                <input className="input" value={draft.deliveryTime} onChange={(event) => setDraft({ ...draft, deliveryTime: event.target.value })} placeholder="1–5 minutes" maxLength={40} />
              </div>
            </div>
            <div className="field">
              <label className="label">Description</label>
              <textarea className="textarea" style={{ minHeight: 70 }} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} maxLength={400} />
            </div>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <label className="choice">
                <input type="checkbox" checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} />
                Visible in store
              </label>
              <label className="choice">
                <input type="checkbox" checked={draft.featured} onChange={(event) => setDraft({ ...draft, featured: event.target.checked })} />
                Feature on home
              </label>
            </div>
            <div className="field">
              <label className="label">Sort order (lower shows first)</label>
              <input className="input" inputMode="numeric" value={draft.sortOrder} onChange={(event) => setDraft({ ...draft, sortOrder: event.target.value })} />
            </div>
            {error ? <div className="alert alert--error">{error}</div> : null}
            <button type="button" className="btn btn--block" disabled={busy !== null} onClick={save}>
              {busy ? <span className="spinner" /> : null} Save package
            </button>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

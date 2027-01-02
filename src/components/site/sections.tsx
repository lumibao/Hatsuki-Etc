"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FAQ_ITEMS, ORDER_STEPS } from "@/lib/brand";
import { formatDateTime, formatNumber, formatPeso, robuxLabel } from "@/lib/format";
import type { Product, ReviewRow } from "@/lib/types";
import { useStore } from "./store";
import { Modal } from "../ui/modal";
import { useToast } from "../ui/toast";
import {
  IconArrowRight,
  IconBolt,
  IconChat,
  IconCheck,
  IconClock,
  IconCopy,
  IconMail,
  IconPhone,
  IconShield,
  IconStar,
  IconWallet,
} from "../ui/icons";

/* ------------------------------------------------------------------ helpers */

export function SectionHead({
  eyebrow,
  title,
  subtitle,
  center,
  action,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  center?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={`section-head ${center ? "section-head--center" : ""}`}
      style={action ? { maxWidth: "none", flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 16 } : undefined}
    >
      <div className={`stack ${center ? "center" : ""}`} style={{ gap: 12, maxWidth: 720, alignItems: center ? "center" : undefined }}>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h2 className="h2">{title}</h2>
        {subtitle ? <p className="lead">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <IconStar key={value} size={14} style={{ opacity: value <= rating ? 1 : 0.22 }} />
      ))}
    </span>
  );
}

export function CopyRow({ value, label }: { value: string; label?: string }) {
  const { push } = useToast();
  return (
    <div className="copy-row">
      <span>
        {label ? <span className="tiny muted" style={{ display: "block" }}>{label}</span> : null}
        {value}
      </span>
      <button
        type="button"
        className="icon-btn"
        style={{ width: 32, height: 32 }}
        aria-label={`Copy ${label ?? value}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            push("Copied to clipboard", "success");
          } catch {
            push("Copy failed — select the text manually.", "error");
          }
        }}
      >
        <IconCopy size={14} />
      </button>
    </div>
  );
}

/* ----------------------------------------------------------------- trust bar */

export function TrustBar() {
  const { data } = useStore();
  const items = [
    { icon: <IconBolt size={16} />, label: "1–5 min average delivery" },
    { icon: <IconShield size={16} />, label: "Manual payment verification" },
    { icon: <IconClock size={16} />, label: data.content.hours },
    { icon: <IconWallet size={16} />, label: "GCash & Maya accepted" },
  ];
  return (
    <div className="trust-bar">
      {items.map((item) => (
        <div key={item.label} className="trust-item">
          {item.icon}
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- price table */

export function PriceTable({ products, compact }: { products: Product[]; compact?: boolean }) {
  const href = useStore().href;
  return (
    <div className="table-wrap" style={{ background: "rgba(8,13,32,0.55)" }}>
      <div style={{ minWidth: compact ? undefined : 560 }}>
        <div className="price-row price-row--head">
          <span>Robux package</span>
          <span>Price</span>
          <span>Rate / 100 Robux</span>
          <span />
        </div>
        {products.map((product) => (
          <div key={product.id} className="price-row">
            <span className="price-row__robux">
              {robuxLabel(product.robux)}
              {product.badge ? (
                <span className="badge badge--violet" style={{ marginLeft: 8 }}>
                  {product.badge}
                </span>
              ) : null}
            </span>
            <span className="price-row__price">
              {formatPeso(product.price)}
              {product.compare_price && product.compare_price > product.price ? (
                <span className="product-card__compare" style={{ marginLeft: 8, fontSize: 12 }}>
                  {formatPeso(product.compare_price)}
                </span>
              ) : null}
            </span>
            <span className="price-row__rate">
              ≈ {formatPeso(Math.round((product.price / product.robux) * 100))}
            </span>
            <Link href={href(`/order/${product.slug}`)} className="btn btn--ghost btn--sm">
              <span className="price-row__btn-label">Order</span>
              <IconArrowRight size={14} />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- steps */

export function StepsSection({ id = "how-to-order" }: { id?: string }) {
  const href = useStore().href;
  return (
    <section className="section" id={id}>
      <div className="container">
        <SectionHead
          eyebrow="How to order"
          title="Four steps from payment to Robux"
          subtitle="No account needed. Every order gets a reference number you can track at any time."
        />
        <div className="grid grid-4">
          {ORDER_STEPS.map((step, index) => (
            <div key={step.title} className="step-card reveal" style={{ animationDelay: `${index * 60}ms` }}>
              <span className="step-card__num">STEP {String(index + 1).padStart(2, "0")}</span>
              <h3 className="step-card__title">{step.title}</h3>
              <p className="step-card__body">{step.body}</p>
            </div>
          ))}
        </div>
        <div className="card" style={{ marginTop: 22, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h3 className="h3">Ready to order?</h3>
            <p className="small muted">Pick a package and you will have a reference number in under a minute.</p>
          </div>
          <Link href={href("/products")} className="btn">
            <IconBolt size={16} /> Browse Robux packages
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ payments */

export function PaymentsSection({ showNote = true }: { showNote?: boolean }) {
  const { data } = useStore();
  return (
    <section className="section" id="payments">
      <div className="container">
        <SectionHead
          eyebrow="Payment methods"
          title="GCash & Maya — verified by a human"
          subtitle="Send the exact amount to one of the official accounts below, then upload your receipt on the order page. Payments are checked manually before any code is released."
        />
        <div className="grid grid-2">
          <div className="pay-card">
            <div className="pay-card__logo pay-card__logo--gcash">GCash</div>
            <div className="stack" style={{ gap: 6, flex: 1 }}>
              <span className="small muted">Account name</span>
              <strong>{data.content.gcash_name}</strong>
              <span className="small muted">Number</span>
              <strong className="mono">{data.content.gcash_number}</strong>
            </div>
          </div>
          <div className="pay-card">
            <div className="pay-card__logo pay-card__logo--maya">Maya</div>
            <div className="stack" style={{ gap: 6, flex: 1 }}>
              <span className="small muted">Account name</span>
              <strong>{data.content.maya_name}</strong>
              <span className="small muted">Number</span>
              <strong className="mono">{data.content.maya_number}</strong>
            </div>
          </div>
        </div>
        {showNote ? (
          <div className="alert alert--warn" style={{ marginTop: 18 }}>
            <IconShield size={18} />
            <div>
              <strong>Safety reminder.</strong> {data.content.payment_note}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------- reviews */

export function ReviewsSection({
  reviews,
  limit,
  showForm = true,
  id = "reviews",
}: {
  reviews: ReviewRow[];
  limit?: number;
  showForm?: boolean;
  id?: string;
}) {
  const { data } = useStore();
  const [open, setOpen] = useState(false);
  const list = limit ? reviews.slice(0, limit) : reviews;
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <section className="section" id={id}>
      <div className="container">
        <SectionHead
          eyebrow="Customer reviews"
          title="Verified transactions, real feedback"
          subtitle={
            reviews.length
              ? `${formatNumber(reviews.length)} published review${reviews.length === 1 ? "" : "s"} · ${average.toFixed(1)} average rating. Reviews from completed orders are marked as verified purchases.`
              : "Reviews open after the first delivered orders. Be the first to share your experience."
          }
          action={
            showForm ? (
              <button type="button" className="btn btn--ghost" onClick={() => setOpen(true)}>
                <IconStar size={15} /> Write a review
              </button>
            ) : null
          }
        />

        {list.length ? (
          <div className="grid grid-3">
            {list.map((review, index) => (
              <article key={review.id} className="review-card reveal" style={{ animationDelay: `${index * 40}ms` }}>
                <div className="row row--between">
                  <Stars rating={review.rating} />
                  {review.verified ? <span className="badge badge--green">Verified purchase</span> : null}
                </div>
                {review.proof_file_id ? (
                  <a className="badge badge--cyan" href={`/api/proofs/${review.proof_file_id}`} target="_blank" rel="noreferrer">
                    View transaction proof
                  </a>
                ) : null}
                <p className="review-card__body">“{review.body}”</p>
                {review.admin_reply ? (
                  <div className="alert alert--info" style={{ fontSize: 13 }}>
                    <strong>HATSUKI:</strong> {review.admin_reply}
                  </div>
                ) : null}
                <div className="review-card__foot">
                  <span className="avatar">{review.customer_name.slice(0, 1).toUpperCase()}</span>
                  <div className="stack" style={{ gap: 0 }}>
                    <strong className="small">{review.customer_name}</strong>
                    <span className="tiny muted">
                      {review.product_name ? `${review.product_name} · ` : ""}
                      {formatDateTime(review.published_at ?? review.created_at)}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <IconStar size={22} />
            <strong>No reviews published yet</strong>
            <p className="small">Completed orders can submit a review, and the store owner publishes it after checking the order reference.</p>
          </div>
        )}

        {data.stats.reviewsCount > 0 ? (
          <p className="tiny muted center" style={{ marginTop: 18 }}>
            Every review is moderated. Store owner replies appear under the review.
          </p>
        ) : null}
      </div>
      <ReviewModal open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

function ReviewModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { adapter, mode, data } = useStore();
  const { push } = useToast();
  const [form, setForm] = useState({ name: "", email: "", rating: 5, body: "", productName: "", orderRef: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await adapter.submitReview(form);
      setDone(true);
      push(mode === "demo" ? "Demo review saved locally" : "Review submitted for moderation", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the review.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        onClose();
        setDone(false);
      }}
      title={done ? "Thank you!" : "Write a review"}
      subtitle={done ? undefined : "Reviews are published after the owner checks them. Include your order reference to get a verified badge."}
    >
      {done ? (
        <div className="stack" style={{ gap: 14 }}>
          <div className="alert alert--success">
            <IconCheck size={18} />
            <div>
              <strong>Review received</strong>
              <div className="small">It will appear once the store owner publishes it.</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--block"
            onClick={() => {
              onClose();
              setDone(false);
            }}
          >
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
          <div className="field">
            <span className="label">Your rating</span>
            <div className="row" style={{ gap: 6 }}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} star${value === 1 ? "" : "s"}`}
                  className="icon-btn"
                  style={{ color: value <= form.rating ? "#fbbf24" : "var(--muted)", width: 38, height: 38 }}
                  onClick={() => setForm({ ...form, rating: value })}
                >
                  <IconStar size={18} />
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="label" htmlFor="rv-name">
                Display name
              </label>
              <input
                id="rv-name"
                className="input"
                required
                maxLength={40}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="e.g. Mika R."
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="rv-email">
                Email (optional, not shown)
              </label>
              <input
                id="rv-email"
                className="input"
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="you@email.com"
              />
            </div>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="label" htmlFor="rv-product">
                Package ordered
              </label>
              <select
                id="rv-product"
                className="select"
                value={form.productName}
                onChange={(event) => setForm({ ...form, productName: event.target.value })}
              >
                <option value="">Select a package</option>
                {data.products.map((product) => (
                  <option key={product.id} value={product.name}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="rv-ref">
                Order reference
              </label>
              <input
                id="rv-ref"
                className="input mono"
                value={form.orderRef}
                onChange={(event) => setForm({ ...form, orderRef: event.target.value.toUpperCase() })}
                placeholder="HTK-2027-XXXXX"
              />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="rv-body">
              Your review
            </label>
            <textarea
              id="rv-body"
              className="textarea"
              required
              minLength={15}
              maxLength={800}
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              placeholder="How fast was the delivery? Did the code work? Anything the next customer should know?"
            />
          </div>
          {error ? <div className="alert alert--error">{error}</div> : null}
          <button className="btn btn--block" type="submit" disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            {busy ? "Submitting…" : "Submit review"}
          </button>
        </form>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------------ FAQ */

export function FaqSection({ limit, id = "faq" }: { limit?: number; id?: string }) {
  const [category, setCategory] = useState("All");
  const categories = useMemo(() => ["All", ...Array.from(new Set(FAQ_ITEMS.map((item) => item.category)))], []);
  const items = FAQ_ITEMS.filter((item) => category === "All" || item.category === category).slice(0, limit);

  return (
    <section className="section" id={id}>
      <div className="container">
        <SectionHead
          eyebrow="FAQ"
          title="Answers before you pay"
          subtitle="Still unsure? Send a message and the owner replies personally."
        />
        <div className="row row--wrap" style={{ gap: 8, marginBottom: 20 }}>
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`badge ${category === item ? "badge--cyan" : ""}`}
              style={{ cursor: "pointer", padding: "8px 14px", fontSize: 12.5 }}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="stack" style={{ gap: 10 }}>
          {items.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>{item.q}</summary>
              <div className="faq-item__body">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- announcements */

export function AnnouncementsSection({ limit, id = "announcements" }: { limit?: number; id?: string }) {
  const { data } = useStore();
  const items = limit ? data.announcements.slice(0, limit) : data.announcements;
  const kindBadge: Record<string, string> = {
    update: "badge--cyan",
    safety: "badge--amber",
    feature: "badge--violet",
    promo: "badge--green",
    maintenance: "badge--red",
  };

  return (
    <section className="section" id={id}>
      <div className="container">
        <SectionHead
          eyebrow="Announcements"
          title="Store updates"
          subtitle="Policy changes, delivery windows and new features — published straight from the owner's dashboard."
        />
        {items.length ? (
          <div className="stack" style={{ gap: 12 }}>
            {items.map((item, index) => (
              <article key={item.id} className="card card--flat reveal" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="row row--between row--wrap" style={{ gap: 10 }}>
                  <div className="row row--wrap" style={{ gap: 8 }}>
                    <span className={`badge ${kindBadge[item.kind] ?? "badge--cyan"}`}>{item.kind}</span>
                    {item.pinned ? <span className="badge badge--violet">Pinned</span> : null}
                  </div>
                  <span className="tiny muted">{formatDateTime(item.published_at ?? item.created_at)}</span>
                </div>
                <h3 className="h3" style={{ marginTop: 10 }}>
                  {item.title}
                </h3>
                <p className="small muted" style={{ marginTop: 6, lineHeight: 1.7 }}>
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <IconChat size={22} />
            <strong>No announcements right now</strong>
            <p className="small">Store updates will appear here as soon as they are published.</p>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------- contact */

export function ContactSection({ id = "contact" }: { id?: string }) {
  const { data, adapter, mode } = useStore();
  const { push } = useToast();
  const [form, setForm] = useState({ name: "", email: "", subject: "", body: "", orderRef: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await adapter.sendMessage(form);
      setSent(true);
      setForm({ name: "", email: "", subject: "", body: "", orderRef: "" });
      push(mode === "demo" ? "Demo message saved locally" : "Message sent to the owner", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the message.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section" id={id}>
      <div className="container">
        <SectionHead
          eyebrow="Contact & support"
          title="Talk to a real person"
          subtitle="Messages land directly in the owner's dashboard. Include your order reference for faster help."
        />
        <div className="grid" style={{ gridTemplateColumns: "minmax(0, 1fr)", gap: 18 }}>
          <div className="stack" style={{ gap: 12 }}>
            <a className="pay-card" href={`mailto:${data.content.support_email}`}>
              <div className="pay-card__logo" style={{ background: "rgba(34,225,255,0.12)", border: "1px solid rgba(34,225,255,0.3)", color: "#6cf0ff" }}>
                <IconMail size={20} />
              </div>
              <div className="stack" style={{ gap: 2 }}>
                <span className="tiny muted">Email</span>
                <strong>{data.content.support_email}</strong>
              </div>
            </a>
            <a className="pay-card" href={`tel:${data.content.support_phone.replace(/\s/g, "")}`}>
              <div className="pay-card__logo" style={{ background: "rgba(164,114,255,0.12)", border: "1px solid rgba(164,114,255,0.3)", color: "#c9a8ff" }}>
                <IconPhone size={20} />
              </div>
              <div className="stack" style={{ gap: 2 }}>
                <span className="tiny muted">Mobile / Viber</span>
                <strong>{data.content.support_phone}</strong>
              </div>
            </a>
            <a className="pay-card" href={data.content.messenger_url} target="_blank" rel="noopener noreferrer">
              <div className="pay-card__logo" style={{ background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.3)", color: "#6ee7b7" }}>
                <IconChat size={20} />
              </div>
              <div className="stack" style={{ gap: 2 }}>
                <span className="tiny muted">Messenger</span>
                <strong>Chat with HATSUKI</strong>
              </div>
            </a>
            <div className="card card--flat">
              <div className="footer__col-title">Support hours</div>
              <p className="small">{data.content.hours}</p>
              <p className="tiny muted" style={{ marginTop: 8 }}>
                {data.content.delivery_note}
              </p>
            </div>
          </div>

          <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="label" htmlFor="ct-name">
                  Your name
                </label>
                <input
                  id="ct-name"
                  className="input"
                  required
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="Juan Dela Cruz"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="ct-email">
                  Email address
                </label>
                <input
                  id="ct-email"
                  className="input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  placeholder="you@email.com"
                />
              </div>
            </div>
            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="label" htmlFor="ct-subject">
                  Subject
                </label>
                <input
                  id="ct-subject"
                  className="input"
                  required
                  value={form.subject}
                  onChange={(event) => setForm({ ...form, subject: event.target.value })}
                  placeholder="Payment follow-up, code issue, question…"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="ct-ref">
                  Order reference (optional)
                </label>
                <input
                  id="ct-ref"
                  className="input mono"
                  value={form.orderRef}
                  onChange={(event) => setForm({ ...form, orderRef: event.target.value.toUpperCase() })}
                  placeholder="HTK-2027-XXXXX"
                />
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="ct-body">
                Message
              </label>
              <textarea
                id="ct-body"
                className="textarea"
                required
                minLength={10}
                maxLength={2000}
                value={form.body}
                onChange={(event) => setForm({ ...form, body: event.target.value })}
                placeholder="Tell us what you need help with."
              />
            </div>
            {error ? <div className="alert alert--error">{error}</div> : null}
            {sent ? (
              <div className="alert alert--success">
                <IconCheck size={18} />
                <div>
                  <strong>Message sent</strong>
                  <div className="small">
                    {mode === "demo"
                      ? "Demo mode — nothing left this browser."
                      : "The owner sees it in the dashboard. We usually reply within a few hours."}
                  </div>
                </div>
              </div>
            ) : null}
            <button className="btn btn--block" type="submit" disabled={busy}>
              {busy ? <span className="spinner" /> : null}
              {busy ? "Sending…" : "Send message"}
            </button>
            <p className="hint">Never send your Roblox password, OTP or GCash PIN in a message.</p>
          </form>
        </div>
      </div>
    </section>
  );
}

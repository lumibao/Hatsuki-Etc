"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "../site/store";
import { CopyRow, SectionHead } from "../site/sections";
import { formatPeso, robuxLabel } from "@/lib/format";
import { IconArrowRight, IconBolt, IconCheck, IconLock, IconShield } from "../ui/icons";

export function CheckoutPage({ slug }: { slug: string }) {
  const { data, href, adapter, mode } = useStore();
  const router = useRouter();
  const product = useMemo(() => data.products.find((item) => item.slug === slug), [data.products, slug]);

  const [form, setForm] = useState({
    customerName: "",
    robloxUsername: "",
    email: "",
    phone: "",
    paymentMethod: "gcash" as "gcash" | "maya",
    notes: "",
    quantity: 1,
    agree: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!product) {
    return (
      <div className="container" style={{ paddingBlock: 60 }}>
        <div className="empty-state">
          <IconBolt size={24} />
          <strong>That package is not available</strong>
          <p className="small">It may have been renamed or removed. Browse the current catalogue instead.</p>
          <Link href={href("/products")} className="btn" style={{ marginTop: 8 }}>
            View packages
          </Link>
        </div>
      </div>
    );
  }

  const total = product.price * form.quantity;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.agree) {
      setError("Please confirm that you understand the payment is verified manually.");
      return;
    }
    setBusy(true);
    try {
      const { ref } = await adapter.createOrder({
        productSlug: product.slug,
        quantity: form.quantity,
        customerName: form.customerName,
        robloxUsername: form.robloxUsername,
        email: form.email,
        phone: form.phone,
        paymentMethod: form.paymentMethod,
        notes: form.notes,
      });
      router.push(href(`/receipt/${ref}?new=1`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the order. Please try again.");
      setBusy(false);
    }
  };

  const payNumber = form.paymentMethod === "gcash" ? data.content.gcash_number : data.content.maya_number;
  const payName = form.paymentMethod === "gcash" ? data.content.gcash_name : data.content.maya_name;

  return (
    <div className="container">
      <div className="page-hero">
        <div className="breadcrumb">
          <Link href={href("/")}>Home</Link>
          <span>/</span>
          <Link href={href("/products")}>Products</Link>
          <span>/</span>
          <span>Checkout</span>
        </div>
        <SectionHead
          eyebrow="Secure checkout"
          title={`Order ${robuxLabel(product.robux)}`}
          subtitle="Fill in your Roblox username and contact details. You will receive a reference number immediately — payment comes next."
        />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr)", gap: 18, alignItems: "start" }}>
        <form onSubmit={submit} className="card" style={{ display: "grid", gap: 16 }}>
          <div className="row row--between row--wrap" style={{ gap: 10 }}>
            <h3 className="h3">Delivery details</h3>
            {mode === "demo" ? <span className="demo-chip">Demo order</span> : <span className="badge badge--green">Encrypted in transit</span>}
          </div>

          <div className="field">
            <label className="label" htmlFor="co-username">
              Roblox username <span aria-hidden="true">*</span>
            </label>
            <input
              id="co-username"
              className="input"
              required
              minLength={3}
              maxLength={20}
              pattern="[A-Za-z0-9_]+"
              value={form.robloxUsername}
              onChange={(event) => setForm({ ...form, robloxUsername: event.target.value })}
              placeholder="Your exact Roblox username (not display name)"
              autoComplete="username"
            />
            <span className="hint">Letters, numbers and underscores only. We never ask for your password.</span>
          </div>

          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="label" htmlFor="co-name">
                Full name <span aria-hidden="true">*</span>
              </label>
              <input
                id="co-name"
                className="input"
                required
                minLength={2}
                maxLength={80}
                value={form.customerName}
                onChange={(event) => setForm({ ...form, customerName: event.target.value })}
                placeholder="Juan Dela Cruz"
                autoComplete="name"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="co-email">
                Email address <span aria-hidden="true">*</span>
              </label>
              <input
                id="co-email"
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="you@email.com"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="label" htmlFor="co-phone">
                Mobile number (optional)
              </label>
              <input
                id="co-phone"
                className="input"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                placeholder="0917 123 4567"
                inputMode="tel"
                autoComplete="tel"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="co-qty">
                Quantity
              </label>
              <select
                id="co-qty"
                className="select"
                value={form.quantity}
                onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })}
              >
                {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={value}>
                    {value}× {product.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <span className="label">Payment method</span>
            <div className="choice-grid">
              {(["gcash", "maya"] as const).map((method) => (
                <label key={method} className={`choice ${form.paymentMethod === method ? "choice--active" : ""}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={form.paymentMethod === method}
                    onChange={() => setForm({ ...form, paymentMethod: method })}
                  />
                  {method === "gcash" ? "GCash" : "Maya"}
                </label>
              ))}
            </div>
            <span className="hint">
              After submitting you will see the official {form.paymentMethod === "gcash" ? "GCash" : "Maya"} details and
              can upload your receipt.
            </span>
          </div>

          <div className="field">
            <label className="label" htmlFor="co-notes">
              Notes for the seller (optional)
            </label>
            <textarea
              id="co-notes"
              className="textarea"
              style={{ minHeight: 84 }}
              maxLength={500}
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              placeholder="e.g. please deliver after 6PM, or the Robux should go to my alt account."
            />
          </div>

          <label className="choice" style={{ alignItems: "flex-start", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.agree}
              onChange={(event) => setForm({ ...form, agree: event.target.checked })}
              style={{ marginTop: 3 }}
            />
            <span className="small">
              I understand that payment is verified manually by the store owner, that my order stays Pending Payment
              until I send the transfer, and that I accept the{" "}
              <Link href={href("/terms")} className="link-btn">
                Terms
              </Link>{" "}
              and{" "}
              <Link href={href("/refunds")} className="link-btn">
                Refund Policy
              </Link>
              .
            </span>
          </label>

          {error ? <div className="alert alert--error">{error}</div> : null}

          <button type="submit" className="btn btn--lg btn--block" disabled={busy}>
            {busy ? <span className="spinner" /> : <IconArrowRight size={18} />}
            {busy ? "Creating your order…" : `Submit order · ${formatPeso(total)}`}
          </button>
          <p className="hint center">
            <IconLock size={13} /> No payment is taken automatically. Nothing is charged until you send the transfer
            yourself.
          </p>
        </form>

        <aside className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="row row--between" style={{ marginBottom: 14 }}>
              <h3 className="h3">Order summary</h3>
              <span className="badge badge--violet">{product.badge ?? "Robux"}</span>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <div className="row row--between small">
                <span className="muted">Package</span>
                <strong>{product.name}</strong>
              </div>
              <div className="row row--between small">
                <span className="muted">Robux per unit</span>
                <strong>{product.robux.toLocaleString("en-PH")}</strong>
              </div>
              <div className="row row--between small">
                <span className="muted">Quantity</span>
                <strong>{form.quantity}×</strong>
              </div>
              <div className="row row--between small">
                <span className="muted">Total Robux</span>
                <strong>{(product.robux * form.quantity).toLocaleString("en-PH")}</strong>
              </div>
              <div className="row row--between small">
                <span className="muted">Delivery estimate</span>
                <strong>{product.delivery_time ?? "1–5 minutes"}</strong>
              </div>
              <div className="divider" style={{ margin: "6px 0" }} />
              <div className="row row--between">
                <span className="muted">Total to pay</span>
                <span className="product-card__price" style={{ fontSize: 24 }}>
                  {formatPeso(total)}
                </span>
              </div>
            </div>
            <div className="alert alert--info" style={{ marginTop: 14 }}>
              <IconShield size={17} />
              <div className="tiny">
                Send the exact amount to <strong>{payName}</strong> · {payNumber}. Proof is requested on the next page.
              </div>
            </div>
          </div>

          <div className="card card--flat">
            <div className="footer__col-title">Why customers trust this flow</div>
            <ul className="stack" style={{ gap: 9, marginTop: 6 }}>
              {[
                "Reference number issued instantly",
                "Manual payment verification",
                "Code never released before confirmation",
                "Refunds tracked on the order page",
              ].map((item) => (
                <li key={item} className="row small" style={{ gap: 8, alignItems: "flex-start" }}>
                  <span style={{ color: "#6ee7b7", marginTop: 2 }}>
                    <IconCheck size={14} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="card card--flat">
            <div className="footer__col-title">Payment accounts</div>
            <div className="stack" style={{ gap: 8 }}>
              <CopyRow label="GCash" value={data.content.gcash_number} />
              <CopyRow label="Maya" value={data.content.maya_number} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

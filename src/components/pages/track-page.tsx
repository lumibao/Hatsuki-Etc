"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "../site/store";
import { SectionHead, ContactSection } from "../site/sections";
import { StatusBadge } from "../site/status";
import { formatDateTime, formatPeso } from "@/lib/format";
import type { PublicOrder } from "@/lib/types";
import { IconArrowRight, IconReceipt, IconSearch } from "../ui/icons";

export function TrackPage() {
  const { adapter, href, mode } = useStore();
  const [ref, setRef] = useState("");
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setOrder(null);
    if (!ref.trim()) {
      setError("Enter the reference number from your order, e.g. HTK-2027-K3D9X.");
      return;
    }
    setBusy(true);
    try {
      const result = await adapter.getOrder(ref.trim().toUpperCase());
      setOrder(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find that order.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="container">
        <div className="page-hero">
          <div className="breadcrumb">
            <Link href={href("/")}>Home</Link>
            <span>/</span>
            <span>Track order</span>
          </div>
          <SectionHead
            eyebrow="Order tracking"
            title="Where is my Robux?"
            subtitle="Enter the reference number you received when you placed the order. No account or password needed."
          />
        </div>

        <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr)", gap: 18, alignItems: "start" }}>
          <form className="card" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="field">
              <label className="label" htmlFor="track-ref">
                Order reference number
              </label>
              <input
                id="track-ref"
                className="input mono"
                value={ref}
                onChange={(event) => setRef(event.target.value.toUpperCase())}
                placeholder="HTK-2027-K3D9X"
                autoComplete="off"
                autoCapitalize="characters"
              />
              <span className="hint">It looks like HTK-2027-XXXXX and was shown on the order confirmation page.</span>
            </div>
            {error ? <div className="alert alert--error">{error}</div> : null}
            <button className="btn btn--block" type="submit" disabled={busy}>
              {busy ? <span className="spinner" /> : <IconSearch size={16} />}
              {busy ? "Looking up…" : "Track order"}
            </button>
            <p className="hint center">
              Lost your reference?{" "}
              <Link href={href("/contact")} className="link-btn">
                Message support
              </Link>{" "}
              with the email you used.
            </p>
          </form>

          {order ? (
            <div className="card reveal">
              <div className="row row--between row--wrap" style={{ gap: 10 }}>
                <div>
                  <div className="footer__col-title">Order</div>
                  <h3 className="h3 mono">{order.ref}</h3>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="grid grid-2" style={{ gap: 10, marginTop: 16 }}>
                <Info label="Package" value={order.product_name} />
                <Info label="Amount" value={formatPeso(order.amount)} />
                <Info label="Roblox username" value={order.roblox_username} />
                <Info label="Placed" value={formatDateTime(order.created_at)} />
              </div>

              <p className="small muted" style={{ marginTop: 14 }}>
                {order.status === "pending_payment"
                  ? "This order is waiting for your GCash/Maya payment and proof upload."
                  : order.status === "payment_verification"
                    ? "Your proof is queued for manual verification by the store owner."
                    : order.status === "processing"
                      ? "Payment verified. Your code is being prepared right now."
                      : order.status === "completed"
                        ? "Delivered and confirmed. Open the order page to view your code."
                        : "This order is closed. Contact support if you believe this is wrong."}
              </p>

              <Link href={href(`/receipt/${order.ref}`)} className="btn btn--block" style={{ marginTop: 16 }}>
                Open full order page <IconArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="empty-state">
              <IconReceipt size={22} />
              <strong>No order loaded yet</strong>
              <p className="small">
                {mode === "demo"
                  ? "Demo orders live in this browser. Create one from the products page to see tracking in action."
                  : "Paste your reference number above and your live status will appear here."}
              </p>
              <Link href={href("/products")} className="btn btn--ghost btn--sm" style={{ marginTop: 6 }}>
                Order a package
              </Link>
            </div>
          )}
        </div>
      </div>

      <ContactSection />
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="card card--flat" style={{ padding: 14 }}>
      <div className="tiny muted">{label}</div>
      <div className="small strong" style={{ marginTop: 2 }}>
        {value}
      </div>
    </div>
  );
}

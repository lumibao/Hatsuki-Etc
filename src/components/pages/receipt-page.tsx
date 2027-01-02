"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "../site/store";
import { advanceDemoOrder } from "../site/demo-store";
import { CopyRow, SectionHead } from "../site/sections";
import { Modal } from "../ui/modal";
import { OrderTimeline, StatusBadge } from "../site/status";
import { useToast } from "../ui/toast";
import { formatDateTime, formatPeso, robuxLabel } from "@/lib/format";
import type { PublicOrder } from "@/lib/types";
import {
  IconAlert,
  IconCheck,
  IconClock,
  IconCopy,
  IconRefresh,
  IconShield,
  IconStar,
  IconUpload,
  IconWallet,
} from "../ui/icons";

export function ReceiptPage({ reference, initialOrder }: { reference: string; initialOrder?: PublicOrder | null }) {
  const { adapter, data, href, mode } = useStore();
  const { push } = useToast();
  const [order, setOrder] = useState<PublicOrder | null>(initialOrder ?? null);
  const [loading, setLoading] = useState(!initialOrder);
  const [error, setError] = useState<string | null>(null);
  const [proof, setProof] = useState({ paymentRef: "", payerName: "", note: "" });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const result = await adapter.getOrder(reference);
        if (!mounted.current) return;
        setOrder(result);
        setError(null);
      } catch (err) {
        if (!mounted.current) return;
        setError(err instanceof Error ? err.message : "Could not load this order.");
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [adapter, reference],
  );

  useEffect(() => {
    mounted.current = true;
    if (!initialOrder) void load();
    const timer = window.setInterval(() => void load(true), 25_000);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference]);

  if (loading && !order) {
    return (
      <div className="container" style={{ paddingBlock: 60 }}>
        <div className="skeleton" style={{ height: 220, marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 160 }} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container" style={{ paddingBlock: 60 }}>
        <div className="empty-state">
          <IconAlert size={24} />
          <strong>Order not found</strong>
          <p className="small">{error ?? `No order matches the reference ${reference}.`}</p>
          <div className="row" style={{ gap: 10, marginTop: 8 }}>
            <Link href={href("/track")} className="btn btn--sm">
              Try tracking
            </Link>
            <Link href={href("/contact")} className="btn btn--ghost btn--sm">
              Contact support
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const payName = order.payment_method === "gcash" ? data.content.gcash_name : data.content.maya_name;
  const payNumber = order.payment_method === "gcash" ? data.content.gcash_number : data.content.maya_number;
  const canSubmitProof = order.status === "pending_payment" || order.status === "payment_verification";

  const submitProof = async (event: React.FormEvent) => {
    event.preventDefault();
    setProofError(null);
    if (!proof.paymentRef.trim() && !proof.payerName.trim() && !file) {
      setProofError("Add the reference number from your receipt or upload a screenshot.");
      return;
    }
    setUploading(true);
    try {
      const updated = await adapter.submitProof(order.ref, {
        paymentRef: proof.paymentRef.trim(),
        payerName: proof.payerName.trim(),
        note: proof.note.trim(),
        file,
      });
      setOrder(updated);
      setProof({ paymentRef: "", payerName: "", note: "" });
      setFile(null);
      push(
        mode === "demo" ? "Demo proof saved locally — no real verification happens." : "Payment proof submitted. The owner will verify it shortly.",
        "success",
      );
    } catch (err) {
      setProofError(err instanceof Error ? err.message : "Could not submit your proof.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-hero">
        <div className="breadcrumb">
          <Link href={href("/")}>Home</Link>
          <span>/</span>
          <span>Order {order.ref}</span>
        </div>
        <div className="row row--between row--wrap" style={{ gap: 14, alignItems: "flex-end" }}>
          <div>
            <span className="eyebrow">Order reference</span>
            <h1 className="h2 mono" style={{ marginTop: 8, letterSpacing: "0.02em" }}>
              {order.ref}
            </h1>
            <p className="small muted" style={{ marginTop: 6 }}>
              Placed {formatDateTime(order.created_at)} · {robuxLabel(order.robux * order.quantity)} ·{" "}
              {formatPeso(order.amount)}
            </p>
          </div>
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <StatusBadge status={order.status} size="lg" />
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => void load()}>
              <IconRefresh size={15} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {order.status === "pending_payment" ? (
        <div className="alert alert--warn" style={{ marginBottom: 18 }}>
          <IconWallet size={18} />
          <div>
            <strong>Waiting for your payment.</strong> Send {formatPeso(order.amount)} via{" "}
            {order.payment_method === "gcash" ? "GCash" : "Maya"} to <strong>{payName}</strong> ·{" "}
            <span className="mono">{payNumber}</span>, then submit your proof below. Nothing is charged automatically.
          </div>
        </div>
      ) : null}

      {order.status === "payment_verification" ? (
        <div className="alert alert--info" style={{ marginBottom: 18 }}>
          <IconClock size={18} />
          <div>
            <strong>Payment under manual verification.</strong> {data.content.delivery_note} You can leave this page —
            your order keeps progressing and you can return any time with this reference.
          </div>
        </div>
      ) : null}

      {order.status === "completed" ? (
        <div className="alert alert--success" style={{ marginBottom: 18 }}>
          <IconCheck size={18} />
          <div>
            <strong>Order completed.</strong> The owner confirmed delivery. Keep this reference for your records.
          </div>
        </div>
      ) : null}

      {order.status === "cancelled" ? (
        <div className="alert alert--error" style={{ marginBottom: 18 }}>
          <IconAlert size={18} />
          <div>
            <strong>This order was cancelled.</strong> If you already sent a payment, contact support with this reference
            and it will be refunded.
          </div>
        </div>
      ) : null}

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr)", gap: 18, alignItems: "start" }}>
        <div className="stack" style={{ gap: 18 }}>
          <div className="card">
            <div className="row row--between" style={{ marginBottom: 14 }}>
              <h3 className="h3">Payment</h3>
              <span className={`badge badge--${order.payment_method === "gcash" ? "cyan" : "green"}`}>
                {order.payment_method === "gcash" ? "GCash" : "Maya"}
              </span>
            </div>

            <div className="stack" style={{ gap: 10 }}>
              <CopyRow label="Amount to send" value={formatPeso(order.amount)} />
              <CopyRow label={`${order.payment_method === "gcash" ? "GCash" : "Maya"} number`} value={payNumber} />
              <CopyRow label="Account name" value={payName} />
              <CopyRow label="Use this reference in the note" value={order.ref} />
            </div>

            {canSubmitProof ? (
              <form onSubmit={submitProof} className="stack" style={{ gap: 12, marginTop: 18 }}>
                <div className="divider" />
                <h4 className="strong" style={{ marginTop: 6 }}>
                  Submit your payment proof
                </h4>
                <p className="hint" style={{ marginTop: -6 }}>
                  Upload the GCash/Maya receipt screenshot, or paste the reference number from the SMS/receipt. The owner
                  verifies it manually — this does not confirm the payment automatically.
                </p>

                <div className="grid grid-2" style={{ gap: 12 }}>
                  <div className="field">
                    <label className="label" htmlFor="proof-ref">
                      Payment reference number
                    </label>
                    <input
                      id="proof-ref"
                      className="input mono"
                      value={proof.paymentRef}
                      onChange={(event) => setProof({ ...proof, paymentRef: event.target.value })}
                      placeholder="e.g. 1234567890123"
                      maxLength={60}
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="proof-name">
                      Sender name on the receipt
                    </label>
                    <input
                      id="proof-name"
                      className="input"
                      value={proof.payerName}
                      onChange={(event) => setProof({ ...proof, payerName: event.target.value })}
                      placeholder="Name shown on your GCash/Maya receipt"
                      maxLength={80}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="proof-file">
                    Receipt screenshot (PNG/JPG, max 5 MB)
                  </label>
                  <label className="choice" htmlFor="proof-file" style={{ cursor: "pointer" }}>
                    <IconUpload size={17} />
                    <span className="small">{file ? file.name : "Choose a screenshot of your transfer"}</span>
                    <input
                      id="proof-file"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>

                <div className="field">
                  <label className="label" htmlFor="proof-note">
                    Message to the owner (optional)
                  </label>
                  <textarea
                    id="proof-note"
                    className="textarea"
                    style={{ minHeight: 74 }}
                    maxLength={500}
                    value={proof.note}
                    onChange={(event) => setProof({ ...proof, note: event.target.value })}
                    placeholder="e.g. paid from my sister's GCash, name is different."
                  />
                </div>

                {proofError ? <div className="alert alert--error">{proofError}</div> : null}

                <button type="submit" className="btn btn--block" disabled={uploading}>
                  {uploading ? <span className="spinner" /> : <IconShield size={16} />}
                  {uploading ? "Submitting…" : "Submit payment proof"}
                </button>
                <p className="hint center">
                  Already submitted? You can send updated details here until the order is completed.
                </p>
              </form>
            ) : (
              <div className="alert alert--success" style={{ marginTop: 16 }}>
                <IconCheck size={17} />
                <div className="small">
                  Payment proof received{order.payment_ref ? ` · ref ${order.payment_ref}` : ""}. No further action is
                  needed from you.
                </div>
              </div>
            )}
          </div>

          {order.delivered_code ? (
            <div className="card" style={{ borderColor: "rgba(52,211,153,0.5)" }}>
              <div className="row row--between" style={{ marginBottom: 10 }}>
                <h3 className="h3">Your Robux code</h3>
                <span className="badge badge--green">Delivered</span>
              </div>
              <CopyRow label="Code" value={order.delivered_code} />
              <p className="hint" style={{ marginTop: 10 }}>
                Redeem inside Roblox or follow the note from the owner. If the code fails, message support immediately with
                this reference.
              </p>
            </div>
          ) : null}

          <div className="card">
            <h3 className="h3" style={{ marginBottom: 14 }}>
              Order progress
            </h3>
            <OrderTimeline status={order.status} events={order.events} />
          </div>
        </div>

        <aside className="stack" style={{ gap: 18 }}>
          <div className="card card--flat">
            <div className="footer__col-title">Order details</div>
            <div className="stack" style={{ gap: 7 }}>
              <Row label="Package" value={order.product_name} />
              <Row label="Quantity" value={`${order.quantity}×`} />
              <Row label="Total Robux" value={(order.robux * order.quantity).toLocaleString("en-PH")} />
              <Row label="Amount" value={formatPeso(order.amount)} />
              <Row label="Payment" value={order.payment_method === "gcash" ? "GCash" : "Maya"} />
              <Row label="Roblox username" value={order.roblox_username} />
              <Row label="Customer" value={order.customer_name} />
              <Row label="Placed" value={formatDateTime(order.created_at)} />
            </div>
          </div>

          {mode === "demo" ? (
            <div className="card" style={{ borderColor: "rgba(251,191,36,0.45)" }}>
              <div className="row" style={{ gap: 8, marginBottom: 6 }}>
                <span className="demo-chip">Demo simulator</span>
              </div>
              <p className="small muted">
                In the live store only the owner can change an order status. Use this to preview the workflow.
              </p>
              <button
                type="button"
                className="btn btn--ghost btn--block"
                style={{ marginTop: 10 }}
                disabled={order.status === "completed"}
                onClick={() => {
                  const updated = advanceDemoOrder(order.ref);
                  if (updated) {
                    setOrder(updated);
                    push(`Demo status: ${updated.status.replace("_", " ")}`, "info");
                  }
                }}
              >
                {order.status === "completed" ? "Workflow finished" : "Simulate next admin step"}
              </button>
            </div>
          ) : null}

          <div className="card card--flat">
            <div className="footer__col-title">Need help?</div>
            <div className="stack" style={{ gap: 8 }}>
              <Link href={href("/contact")} className="btn btn--ghost btn--block btn--sm">
                Message the owner
              </Link>
              <Link href={href("/refunds")} className="btn btn--ghost btn--block btn--sm">
                Refund policy
              </Link>
              {order.status === "completed" ? (
                <Link href={href("/reviews")} className="btn btn--block btn--sm">
                  <IconStar size={14} /> Leave a review
                </Link>
              ) : null}
              {order.status === "processing" || order.status === "completed" ? (
                <button type="button" className="btn btn--ghost btn--block btn--sm" onClick={() => setRefundOpen(true)}>
                  <IconAlert size={14} /> Request a refund
                </button>
              ) : null}
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              Keep your reference: <span className="mono">{order.ref}</span>
              <button
                type="button"
                className="link-btn"
                style={{ marginLeft: 8 }}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}${href(`/receipt/${order.ref}`)}`);
                    push("Order link copied", "success");
                  } catch {
                    push("Copy failed", "error");
                  }
                }}
              >
                <IconCopy size={12} /> copy link
              </button>
            </p>
          </div>
        </aside>
      </div>

      <Modal
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        title="Request a refund"
        subtitle="The store owner reviews every request. Nothing is refunded automatically."
      >
        <div className="stack" style={{ gap: 12 }}>
          <div className="field">
            <label className="label" htmlFor="refund-reason">
              What went wrong? <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="refund-reason"
              className="textarea"
              value={refundReason}
              onChange={(event) => setRefundReason(event.target.value)}
              maxLength={600}
              placeholder="Example: the code was already used when I entered it in Roblox."
            />
            <span className="hint">{refundReason.length}/600 — at least 10 characters.</span>
          </div>
          {refundError ? <div className="alert alert--error">{refundError}</div> : null}
          <button
            type="button"
            className="btn btn--block"
            disabled={refunding || refundReason.trim().length < 10}
            onClick={async () => {
              setRefundError(null);
              setRefunding(true);
              try {
                const updated = await adapter.requestRefund(order.ref, refundReason.trim());
                setOrder(updated);
                setRefundOpen(false);
                setRefundReason("");
                push(mode === "demo" ? "Demo refund request saved locally" : "Refund request sent to the store owner", "success");
              } catch (err) {
                setRefundError(err instanceof Error ? err.message : "Could not submit the request.");
              } finally {
                setRefunding(false);
              }
            }}
          >
            {refunding ? <span className="spinner" /> : null} Submit refund request
          </button>
        </div>
      </Modal>

      <div style={{ marginTop: 30 }}>
        <SectionHead
          eyebrow="What happens next"
          title="You never have to guess"
          subtitle="This page refreshes automatically. Come back with the same reference number on any device to see the latest status."
        />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="row row--between small" style={{ gap: 10 }}>
      <span className="muted">{label}</span>
      <span style={{ textAlign: "right", wordBreak: "break-word" }}>{value}</span>
    </div>
  );
}

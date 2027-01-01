"use client";

import { useState } from "react";
import Link from "next/link";
import type { OrderRow, OrderStatus } from "@/lib/types";
import { ORDER_STATUS_META } from "@/lib/types";
import { ORDER_TRANSITIONS, TRANSITION_LABELS } from "@/lib/transitions";
import { formatPeso, robuxLabel } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";
import { Modal } from "../ui/modal";
import { IconAlert, IconCheck, IconEdit, IconExternal, IconShield } from "../ui/icons";

export function OrderActions({ order }: { order: OrderRow }) {
  const { push } = useToast();
  const { run, busy, error } = useAdminAction((message) => push(message, "success"));
  const [pending, setPending] = useState<OrderStatus | null>(null);
  const [form, setForm] = useState({ note: "", deliveredCode: "", cancelReason: "", refundedAmount: "" });
  const [note, setNote] = useState(order.admin_notes ?? "");

  const next = ORDER_TRANSITIONS[order.status] ?? [];

  const submit = async () => {
    if (!pending) return;
    const payload: Record<string, unknown> = {
      orderId: order.id,
      status: pending,
      note: form.note || undefined,
      deliveredCode: form.deliveredCode || undefined,
      cancelReason: form.cancelReason || undefined,
      refundedAmount: form.refundedAmount || undefined,
    };
    const result = await run("order.status", payload, `${order.ref} → ${ORDER_STATUS_META[pending].label}`);
    if (result) {
      setPending(null);
      setForm({ note: "", deliveredCode: "", cancelReason: "", refundedAmount: "" });
    }
  };

  return (
    <>
      {next.length ? (
        <div className="stack" style={{ gap: 8 }}>
          {next.map((status) => {
            const meta = TRANSITION_LABELS[status] ?? { label: ORDER_STATUS_META[status].label, tone: "ghost" as const, hint: "" };
            const className =
              meta.tone === "primary"
                ? "btn btn--block"
                : meta.tone === "danger"
                  ? "btn btn--danger btn--block"
                  : meta.tone === "success"
                    ? "btn btn--success btn--block"
                    : "btn btn--ghost btn--block";
            return (
              <button key={status} type="button" className={className} onClick={() => setPending(status)}>
                {status === "processing" ? <IconShield size={15} /> : status === "completed" ? <IconCheck size={15} /> : null}
                {meta.label}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="small muted">This order is closed. No further status changes are possible.</p>
      )}

      {error ? <div className="alert alert--error" style={{ marginTop: 10 }}>{error}</div> : null}

      <div className="divider" style={{ margin: "14px 0" }} />

      <div className="field">
        <label className="label" htmlFor="admin-note">
          Internal note (not visible to the customer)
        </label>
        <textarea
          id="admin-note"
          className="textarea"
          style={{ minHeight: 76 }}
          maxLength={2000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="e.g. GCash ref 123456789, sender name Ana — matched ₱650."
        />
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          style={{ marginTop: 8 }}
          disabled={busy !== null}
          onClick={() => void run("order.note", { orderId: order.id, adminNotes: note }, "Internal note saved")}
        >
          <IconEdit size={14} /> Save note
        </button>
      </div>

      <div className="row" style={{ gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        <Link href={`/receipt/${order.ref}`} target="_blank" className="btn btn--ghost btn--sm">
          <IconExternal size={14} /> Customer view
        </Link>
        <a href={`mailto:${order.email}?subject=HATSUKI order ${order.ref}`} className="btn btn--ghost btn--sm">
          Email customer
        </a>
      </div>

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title={pending ? ORDER_STATUS_META[pending].label : ""}
        subtitle={pending ? (TRANSITION_LABELS[pending]?.hint ?? ORDER_STATUS_META[pending].help) : undefined}
      >
        {pending ? (
          <div className="stack" style={{ gap: 13 }}>
            <div className="alert alert--info">
              <IconAlert size={16} />
              <div className="small">
                {order.ref} · {order.customer_name} · {robuxLabel(order.robux * order.quantity)} · {formatPeso(order.amount)}
              </div>
            </div>

            {pending === "completed" ? (
              <div className="field">
                <label className="label" htmlFor="deliver-code">
                  Delivered code / delivery note (shown to the customer)
                </label>
                <textarea
                  id="deliver-code"
                  className="textarea"
                  style={{ minHeight: 80 }}
                  maxLength={300}
                  value={form.deliveredCode}
                  onChange={(event) => setForm({ ...form, deliveredCode: event.target.value })}
                  placeholder="e.g. Code: 4F7K-92QX-... or 'Sent via game pass — please check your Robux balance.'"
                />
              </div>
            ) : null}

            {pending === "cancelled" ? (
              <div className="field">
                <label className="label" htmlFor="cancel-reason">
                  Reason (shown to the customer)
                </label>
                <input
                  id="cancel-reason"
                  className="input"
                  value={form.cancelReason}
                  onChange={(event) => setForm({ ...form, cancelReason: event.target.value })}
                  placeholder="e.g. No payment received within 24 hours"
                />
              </div>
            ) : null}

            {pending === "refunded" ? (
              <div className="field">
                <label className="label" htmlFor="refund-amount">
                  Amount refunded (₱)
                </label>
                <input
                  id="refund-amount"
                  className="input"
                  inputMode="decimal"
                  value={form.refundedAmount}
                  onChange={(event) => setForm({ ...form, refundedAmount: event.target.value })}
                  placeholder={(order.amount / 100).toFixed(2)}
                />
              </div>
            ) : null}

            <div className="field">
              <label className="label" htmlFor="transition-note">
                Note for the customer timeline (optional)
              </label>
              <textarea
                id="transition-note"
                className="textarea"
                style={{ minHeight: 70 }}
                maxLength={500}
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
                placeholder="Appears on the customer's order page."
              />
            </div>

            <button
              type="button"
              className={`btn btn--block ${pending === "cancelled" ? "btn--danger" : ""}`}
              disabled={busy !== null}
              onClick={submit}
            >
              {busy ? <span className="spinner" /> : null}
              Confirm {pending ? ORDER_STATUS_META[pending].label : ""}
            </button>
            <p className="hint center">This action is logged and notifies you in the notification centre.</p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

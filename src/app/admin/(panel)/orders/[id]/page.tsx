import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderById, orderEvents } from "@/lib/orders";
import { all } from "@/lib/db";
import { formatDateTime, formatPeso, robuxLabel } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/types";
import { StatusBadge } from "@/components/site/status";
import { OrderActions } from "@/components/admin/order-detail-client";
import { IconArrowRight, IconClock, IconShield, IconUpload } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = getOrderById(id);
  if (!order) notFound();

  const events = orderEvents(order.id);
  const proofs = all<{ id: string; original_name: string; mime: string; size: number; created_at: number }>(
    "SELECT id, original_name, mime, size, created_at FROM files WHERE order_id = ? AND purpose = 'payment_proof' ORDER BY created_at DESC",
    order.id,
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <div className="tiny muted">
            <Link href="/admin/orders" className="link-btn">
              Orders
            </Link>{" "}
            / {order.ref}
          </div>
          <h1 className="admin-page-title mono" style={{ marginTop: 4 }}>
            {order.ref}
          </h1>
          <p className="admin-page-sub">
            {order.customer_name} · {order.product_name} {order.quantity > 1 ? `×${order.quantity}` : ""} ·{" "}
            {formatPeso(order.amount)} · placed {formatDateTime(order.created_at)}
          </p>
        </div>
        <StatusBadge status={order.status} size="lg" />
      </div>

      <div className="alert alert--info">
        <IconClock size={16} />
        <div className="small">{ORDER_STATUS_META[order.status].help}</div>
      </div>

      <div className="grid grid-2" style={{ gap: 14, alignItems: "start" }}>
        <div className="stack" style={{ gap: 14 }}>
          <section className="admin-panel">
            <div className="admin-panel__head">
              <span className="admin-panel__title">Customer & delivery</span>
            </div>
            <div className="admin-panel__body" style={{ display: "grid", gap: 8 }}>
              <Row label="Customer" value={order.customer_name} />
              <Row label="Roblox username" value={order.roblox_username} mono />
              <Row label="Email" value={order.email} />
              <Row label="Mobile" value={order.phone || "—"} />
              <Row label="Package" value={`${order.product_name} · ${robuxLabel(order.robux * order.quantity)}`} />
              <Row label="Quantity" value={`${order.quantity}×`} />
              <Row label="Amount" value={formatPeso(order.amount)} />
              <Row label="Payment method" value={order.payment_method === "gcash" ? "GCash" : "Maya"} />
              <Row label="Payment reference" value={order.payment_ref || "not supplied"} mono />
              <Row label="Sender name" value={order.payer_name || "—"} />
              {order.notes ? (
                <div className="alert alert--info" style={{ marginTop: 6 }}>
                  <div className="small">
                    <strong>Customer note:</strong> {order.notes}
                  </div>
                </div>
              ) : null}
              {order.cancelled_reason ? (
                <div className="alert alert--error" style={{ marginTop: 6 }}>
                  <div className="small">
                    <strong>Cancelled:</strong> {order.cancelled_reason}
                  </div>
                </div>
              ) : null}
              {order.admin_notes ? (
                <div className="alert alert--warn" style={{ marginTop: 6 }}>
                  <div className="small">
                    <strong>Internal note:</strong> {order.admin_notes}
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <span className="admin-panel__title">Payment proof</span>
              <span className="badge">{proofs.length} file{proofs.length === 1 ? "" : "s"}</span>
            </div>
            <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
              {proofs.length ? (
                proofs.map((proof) => (
                  <div key={proof.id} className="stack" style={{ gap: 8 }}>
                    {proof.mime.startsWith("image/") ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img className="proof-thumb" src={`/api/admin/files/${proof.id}`} alt={`Payment proof ${proof.original_name}`} />
                    ) : (
                      <a className="btn btn--ghost btn--sm" href={`/api/admin/files/${proof.id}`} target="_blank" rel="noreferrer">
                        <IconUpload size={14} /> Open {proof.original_name}
                      </a>
                    )}
                    <div className="tiny muted">
                      {proof.original_name} · {(proof.size / 1024).toFixed(0)} KB · {formatDateTime(proof.created_at)}
                    </div>
                  </div>
                ))
              ) : (
                <p className="small muted">No proof uploaded yet. The customer submits a receipt screenshot or reference number.</p>
              )}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <span className="admin-panel__title">Timeline</span>
            </div>
            <div className="admin-panel__body">
              <div className="timeline">
                {events.map((event) => (
                  <div key={event.id} className="timeline__item">
                    <div className={`timeline__dot ${event.status === order.status ? "timeline__dot--active" : "timeline__dot--done"}`}>
                      <IconArrowRight size={12} />
                    </div>
                    <div>
                      <div className="timeline__title">{ORDER_STATUS_META[event.status].label}</div>
                      <div className="timeline__meta">
                        {formatDateTime(event.created_at)} · {event.actor}
                        {event.note ? ` · ${event.note}` : ""}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <div className="stack" style={{ gap: 14 }}>
          <section className="admin-panel">
            <div className="admin-panel__head">
              <span className="admin-panel__title">Actions</span>
              <span className="badge badge--violet">{ORDER_STATUS_META[order.status].label}</span>
            </div>
            <div className="admin-panel__body">
              <OrderActions order={order} />
            </div>
          </section>

          {order.status === "payment_verification" ? (
            <div className="alert alert--warn">
              <IconShield size={16} />
              <div className="small">
                Check the GCash/Maya app: amount, sender name and reference must all match before you press{" "}
                <strong>Verify payment &amp; process</strong>.
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="row row--between" style={{ gap: 10, alignItems: "flex-start" }}>
      <span className="tiny muted">{label}</span>
      <span className={`small ${mono ? "mono" : ""}`} style={{ textAlign: "right", wordBreak: "break-word", maxWidth: "65%" }}>
        {value}
      </span>
    </div>
  );
}

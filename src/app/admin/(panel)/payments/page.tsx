import Link from "next/link";
import { listOrders, orderEvents } from "@/lib/orders";
import { all } from "@/lib/db";
import { formatDateTime, formatPeso, timeAgo } from "@/lib/format";
import { StatusButtons } from "@/components/admin/quick-actions";
import { StatusBadge } from "@/components/site/status";
import { IconShield } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const queue = listOrders({ status: "payment_verification", limit: 100 });
  const pending = listOrders({ status: "pending_payment", limit: 40 });

  const proofsByOrder = new Map<string, { id: string; mime: string }[]>();
  if (queue.length) {
    const files = all<{ id: string; mime: string; order_id: string }>(
      "SELECT id, mime, order_id FROM files WHERE purpose = 'payment_proof' ORDER BY created_at DESC",
    );
    for (const file of files) {
      const list = proofsByOrder.get(file.order_id) ?? [];
      list.push({ id: file.id, mime: file.mime });
      proofsByOrder.set(file.order_id, list);
    }
  }

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Payment verification</h1>
          <p className="admin-page-sub">
            {queue.length} proof{queue.length === 1 ? "" : "s"} waiting · match the amount, sender and reference in your
            GCash/Maya app before approving.
          </p>
        </div>
        <span className={`badge ${queue.length ? "badge--amber" : "badge--green"}`}>{queue.length ? "Action needed" : "Queue clear"}</span>
      </div>

      <div className="alert alert--info">
        <IconShield size={16} />
        <div className="small">
          Approving moves an order to <strong>Processing</strong> and tells the customer their payment matched. It never
          marks the order completed — that is a separate step after you deliver the code.
        </div>
      </div>

      {queue.length ? (
        <div className="stack" style={{ gap: 14 }}>
          {queue.map((order) => {
            const proofs = proofsByOrder.get(order.id) ?? [];
            const events = orderEvents(order.id);
            return (
              <section key={order.id} className="admin-panel">
                <div className="admin-panel__head">
                  <div>
                    <div className="admin-row__title">
                      <span className="mono">{order.ref}</span>
                      <StatusBadge status={order.status} />
                      {order.payment_ref ? <span className="badge badge--cyan">ref {order.payment_ref}</span> : <span className="badge badge--red">no reference</span>}
                    </div>
                    <div className="admin-row__meta">
                      <span>{order.customer_name}</span>
                      <span>·</span>
                      <span>{order.roblox_username}</span>
                      <span>·</span>
                      <span>{order.product_name}</span>
                      <span>·</span>
                      <span>{timeAgo(order.created_at)}</span>
                    </div>
                  </div>
                  <strong style={{ color: "#6cf0ff", fontSize: 18 }}>{formatPeso(order.amount)}</strong>
                </div>
                <div className="admin-panel__body" style={{ display: "grid", gap: 12 }}>
                  <div className="grid grid-2" style={{ gap: 10 }}>
                    <div className="stack" style={{ gap: 6 }}>
                      <Info label="Payment method" value={order.payment_method === "gcash" ? "GCash" : "Maya"} />
                      <Info label="Sender name" value={order.payer_name || "not supplied"} />
                      <Info label="Reference" value={order.payment_ref || "not supplied"} />
                      <Info label="Amount due" value={formatPeso(order.amount)} />
                      <Info label="Customer email" value={order.email} />
                      {events[events.length - 1]?.note ? <Info label="Customer note" value={events[events.length - 1].note ?? ""} /> : null}
                    </div>
                    <div className="stack" style={{ gap: 8 }}>
                      {proofs.length ? (
                        proofs.slice(0, 2).map((proof) =>
                          proof.mime.startsWith("image/") ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img key={proof.id} className="proof-thumb" src={`/api/admin/files/${proof.id}`} alt="Payment proof" />
                          ) : (
                            <a key={proof.id} className="btn btn--ghost btn--sm" href={`/api/admin/files/${proof.id}`} target="_blank" rel="noreferrer">
                              Open proof file
                            </a>
                          ),
                        )
                      ) : (
                        <p className="small muted">No screenshot — verify with the reference number only.</p>
                      )}
                    </div>
                  </div>

                  <div className="row row--wrap" style={{ gap: 8 }}>
                    <StatusButtons
                      orderId={order.id}
                      ref_={order.ref}
                      options={[
                        { status: "processing", label: "Verify payment & process", variant: "primary" },
                        { status: "pending_payment", label: "Proof does not match", variant: "ghost", requireNote: true },
                        { status: "cancelled", label: "Cancel", variant: "danger", requireNote: true, noteLabel: "Reason for cancelling" },
                      ]}
                    />
                    <Link href={`/admin/orders/${order.id}`} className="btn btn--ghost btn--sm">
                      Open order
                    </Link>
                  </div>
                  <span className="tiny muted">Proof submitted {formatDateTime(order.updated_at)}</span>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="admin-panel">
          <div className="admin-panel__body">
            <div className="empty-state">
              <strong>Nothing to verify right now</strong>
              <p className="small">New payment proofs appear here instantly with a notification.</p>
            </div>
          </div>
        </div>
      )}

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Pending payment ({pending.length})</span>
          <span className="tiny muted">Order placed, customer has not sent proof yet</span>
        </div>
        <div className="admin-list">
          {pending.length ? (
            pending.map((order) => (
              <Link key={order.id} href={`/admin/orders/${order.id}`} className="admin-row">
                <div className="admin-row__main">
                  <div className="admin-row__title">
                    <span className="mono">{order.ref}</span>
                    <span className="badge badge--amber">Pending Payment</span>
                  </div>
                  <div className="admin-row__meta">
                    <span>{order.customer_name}</span>
                    <span>·</span>
                    <span>{order.product_name}</span>
                    <span>·</span>
                    <span>{timeAgo(order.created_at)}</span>
                  </div>
                </div>
                <strong className="small">{formatPeso(order.amount)}</strong>
              </Link>
            ))
          ) : (
            <div className="admin-panel__body">
              <p className="small muted">No orders waiting for payment.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="row row--between small" style={{ gap: 10 }}>
      <span className="tiny muted">{label}</span>
      <span style={{ textAlign: "right", wordBreak: "break-word", maxWidth: "62%" }}>{value}</span>
    </div>
  );
}

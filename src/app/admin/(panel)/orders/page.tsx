import Link from "next/link";
import { listOrders } from "@/lib/orders";
import { orderEvents } from "@/lib/orders";
import { formatDateTime, formatPeso, timeAgo } from "@/lib/format";
import { ORDER_STATUS_META, ORDER_STATUSES, type OrderStatus } from "@/lib/types";
import { StatusBadge } from "@/components/site/status";
import { IconSearch } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

const TABS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  ...ORDER_STATUSES.map((status) => ({ key: status, label: ORDER_STATUS_META[status].label })),
];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status && ORDER_STATUSES.includes(params.status as OrderStatus) ? params.status : "all") as OrderStatus | "all";
  const search = (params.q ?? "").trim();
  const orders = listOrders({ status, search, limit: 200 });

  const totalAmount = orders.reduce((sum, order) => sum + order.amount, 0);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Orders</h1>
          <p className="admin-page-sub">
            {orders.length} order{orders.length === 1 ? "" : "s"} · {formatPeso(totalAmount)} total value
          </p>
        </div>
        <form className="row" style={{ gap: 8 }} action="/admin/orders">
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}>
              <IconSearch size={15} />
            </span>
            <input
              className="input"
              style={{ paddingLeft: 34, minWidth: 190 }}
              name="q"
              defaultValue={search}
              placeholder="Search ref, name, email"
              aria-label="Search orders"
            />
          </div>
          <button type="submit" className="btn btn--ghost btn--sm">
            Search
          </button>
        </form>
      </div>

      <div className="admin-tabs">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/orders${tab.key === "all" ? "" : `?status=${tab.key}`}${search ? `${tab.key === "all" ? "?" : "&"}q=${encodeURIComponent(search)}` : ""}`}
            className={`admin-tab ${status === tab.key ? "admin-tab--active" : ""}`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <section className="admin-panel">
        {orders.length ? (
          <div className="admin-list">
            {orders.map((order) => {
              const events = orderEvents(order.id);
              const last = events[events.length - 1];
              return (
                <Link key={order.id} href={`/admin/orders/${order.id}`} className="admin-row">
                  <div className="admin-row__main">
                    <div className="admin-row__title">
                      <span className="mono">{order.ref}</span>
                      <StatusBadge status={order.status} />
                      {order.payment_method === "gcash" ? <span className="badge">GCash</span> : <span className="badge badge--violet">Maya</span>}
                    </div>
                    <div className="admin-row__meta">
                      <span>{order.customer_name}</span>
                      <span>·</span>
                      <span>{order.roblox_username}</span>
                      <span>·</span>
                      <span>{order.product_name}{order.quantity > 1 ? ` ×${order.quantity}` : ""}</span>
                      <span>·</span>
                      <span>{timeAgo(order.created_at)}</span>
                    </div>
                    <div className="admin-row__meta" style={{ opacity: 0.75 }}>
                      <span>{last ? `${ORDER_STATUS_META[last.status].label} · ${formatDateTime(last.created_at)}` : "no events"}</span>
                    </div>
                  </div>
                  <div className="admin-row__actions">
                    <strong style={{ color: "#6cf0ff" }}>{formatPeso(order.amount)}</strong>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="admin-panel__body">
            <div className="empty-state">
              <strong>No orders in this view</strong>
              <p className="small">Orders appear the moment a customer submits the checkout form — with a live notification.</p>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

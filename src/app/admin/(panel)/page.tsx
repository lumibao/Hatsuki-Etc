import Link from "next/link";
import { requireServerAdmin } from "@/lib/server-auth";
import { getDashboardStats, getRevenueTrend, getHealthSummary } from "@/lib/stats";
import { listOrders } from "@/lib/orders";
import { all, get } from "@/lib/db";
import { formatDateTime, formatNumber, formatPeso, timeAgo } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/types";
import { StatusBadge } from "@/components/site/status";
import { IconAlert, IconArrowRight, IconBolt, IconChat, IconClock, IconReceipt, IconShield, IconStar, IconTrend } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const session = await requireServerAdmin();
  const stats = getDashboardStats();
  const trend = getRevenueTrend(7);
  const health = getHealthSummary();
  const recentOrders = listOrders({ limit: 6 });
  const recentMessages = all<{ id: string; name: string; subject: string; created_at: number; read_at: number | null }>(
    "SELECT id, name, subject, created_at, read_at FROM messages ORDER BY created_at DESC LIMIT 4",
  );
  const openBugs = all<{ id: string; ref: string; description: string; created_at: number; severity: string }>(
    "SELECT id, ref, description, created_at, severity FROM bug_reports WHERE status = 'open' ORDER BY created_at DESC LIMIT 3",
  );
  const noAdmin2fa = !session.admin.totp_enabled;
  const max = Math.max(...trend.map((point) => point.revenue), 1);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Overview</h1>
          <p className="admin-page-sub">
            Welcome back, {session.admin.name.split(" ")[0]} · {formatDateTime(Date.now())}
          </p>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <Link href="/admin/orders" className="btn btn--sm">
            <IconReceipt size={15} /> All orders
          </Link>
          <Link href="/admin/payments" className="btn btn--ghost btn--sm">
            <IconShield size={15} /> Verify payments
            {stats.verificationOrders > 0 ? <span className="badge badge--amber">{stats.verificationOrders}</span> : null}
          </Link>
        </div>
      </div>

      {noAdmin2fa ? (
        <div className="alert alert--warn">
          <IconShield size={18} />
          <div>
            <strong>Protect your dashboard.</strong> Two-factor authentication is off. Add an authenticator app so a
            stolen password alone cannot reach your orders.{" "}
            <Link href="/admin/security" className="link-btn">
              Enable 2FA
            </Link>
          </div>
        </div>
      ) : null}

      {stats.verificationOrders > 0 ? (
        <div className="alert alert--info">
          <IconClock size={18} />
          <div>
            <strong>{stats.verificationOrders} payment{stats.verificationOrders === 1 ? "" : "s"} waiting for manual verification.</strong>{" "}
            Customers are waiting on codes —{" "}
            <Link href="/admin/payments" className="link-btn">
              open the verification queue
            </Link>
            .
          </div>
        </div>
      ) : null}

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card__label"><IconReceipt size={12} /> Total orders</div>
          <div className="stat-card__value">{formatNumber(stats.totalOrders)}</div>
          <div className="stat-card__hint">{stats.todayOrders} today · {formatNumber(stats.customers)} customers</div>
        </div>
        <div className={`stat-card ${stats.pendingOrders + stats.verificationOrders > 0 ? "stat-card--alert" : ""}`}>
          <div className="stat-card__label"><IconClock size={12} /> Awaiting action</div>
          <div className="stat-card__value">{formatNumber(stats.pendingOrders + stats.verificationOrders)}</div>
          <div className="stat-card__hint">{stats.pendingOrders} pending payment · {stats.verificationOrders} to verify</div>
        </div>
        <div className="stat-card stat-card--good">
          <div className="stat-card__label"><IconBolt size={12} /> Completed</div>
          <div className="stat-card__value">{formatNumber(stats.completedOrders)}</div>
          <div className="stat-card__hint">{stats.processingOrders} processing now</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label"><IconTrend size={12} /> Confirmed revenue</div>
          <div className="stat-card__value">{formatPeso(stats.confirmedRevenue)}</div>
          <div className="stat-card__hint">{formatPeso(stats.todayRevenue)} today · {formatPeso(stats.grossRevenue)} gross</div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card__label">Cancelled</div>
          <div className="stat-card__value">{formatNumber(stats.cancelledOrders)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Refunds</div>
          <div className="stat-card__value">{formatNumber(stats.refundRequested + stats.refundedOrders)}</div>
          <div className="stat-card__hint">{stats.refundRequested} requested · {stats.refundedOrders} refunded</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label"><IconChat size={12} /> Messages</div>
          <div className="stat-card__value">{formatNumber(stats.unreadMessages)}</div>
          <div className="stat-card__hint">unread</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label"><IconStar size={12} /> Reviews</div>
          <div className="stat-card__value">{formatNumber(stats.pendingReviews)}</div>
          <div className="stat-card__hint">pending moderation</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 14 }}>
        <section className="admin-panel">
          <div className="admin-panel__head">
            <span className="admin-panel__title">Revenue · last 7 days</span>
            <span className="tiny muted">confirmed only (processing + completed)</span>
          </div>
          <div className="admin-panel__body">
            <div className="bar-chart" role="img" aria-label="Revenue for the last seven days">
              {trend.map((point) => (
                <div key={point.day} className="bar-chart__col">
                  <div
                    className="bar-chart__bar"
                    style={{ height: `${Math.max(3, (point.revenue / max) * 100)}%` }}
                    title={`${point.day}: ${formatPeso(point.revenue)}`}
                  />
                  <span className="bar-chart__label">{new Date(point.day).toLocaleDateString("en-PH", { weekday: "short" }).slice(0, 2)}</span>
                </div>
              ))}
            </div>
            <div className="row row--between" style={{ marginTop: 12 }}>
              <span className="tiny muted">Best day: {formatPeso(Math.max(...trend.map((p) => p.revenue)))}</span>
              <span className="tiny muted">
                {trend.reduce((sum, point) => sum + point.orders, 0)} orders in 7 days
              </span>
            </div>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <span className="admin-panel__title">Site health · 24h</span>
            <Link href="/admin/health" className="link-btn tiny">
              Details
            </Link>
          </div>
          <div className="admin-panel__body">
            <div className="row row--between" style={{ marginBottom: 12 }}>
              <span className="badge badge--green">{health.uptimePct}% uptime</span>
              <span className="tiny muted">{health.avgLatencyMs}ms avg latency</span>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <div className="row row--between small">
                <span className="muted">Health checks</span>
                <strong>{health.checks24h}</strong>
              </div>
              <div className="row row--between small">
                <span className="muted">Failed checks</span>
                <strong>{health.failures24h}</strong>
              </div>
              <div className="row row--between small">
                <span className="muted">Client errors (24h)</span>
                <strong>{stats.errorCount24h}</strong>
              </div>
              <div className="row row--between small">
                <span className="muted">Open problem reports</span>
                <strong>{stats.openBugReports}</strong>
              </div>
            </div>
            <Link href="/admin/health" className="btn btn--ghost btn--sm btn--block" style={{ marginTop: 12 }}>
              Open health monitor
            </Link>
          </div>
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Latest orders</span>
          <Link href="/admin/orders" className="link-btn tiny">
            View all <IconArrowRight size={12} />
          </Link>
        </div>
        <div className="admin-list">
          {recentOrders.length ? (
            recentOrders.map((order) => (
              <Link key={order.id} href={`/admin/orders/${order.id}`} className="admin-row">
                <div className="admin-row__main">
                  <div className="admin-row__title">
                    <span className="mono">{order.ref}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="admin-row__meta">
                    <span>{order.customer_name}</span>
                    <span>·</span>
                    <span>{order.product_name}</span>
                    <span>·</span>
                    <span>{order.payment_method === "gcash" ? "GCash" : "Maya"}</span>
                    <span>·</span>
                    <span>{timeAgo(order.created_at)}</span>
                  </div>
                </div>
                <div className="admin-row__actions">
                  <strong style={{ color: "#6cf0ff" }}>{formatPeso(order.amount)}</strong>
                </div>
              </Link>
            ))
          ) : (
            <div className="admin-panel__body">
              <p className="small muted">
                No orders yet. Share your store link, or open{" "}
                <Link href="/demo" className="link-btn" target="_blank">
                  the demo store
                </Link>{" "}
                to preview the customer journey.
              </p>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-2" style={{ gap: 14 }}>
        <section className="admin-panel">
          <div className="admin-panel__head">
            <span className="admin-panel__title">New messages</span>
            <Link href="/admin/messages" className="link-btn tiny">
              Inbox
            </Link>
          </div>
          <div className="admin-list">
            {recentMessages.length ? (
              recentMessages.map((message) => (
                <Link key={message.id} href="/admin/messages" className="admin-row">
                  <div className="admin-row__main">
                    <div className="admin-row__title">
                      {message.subject}
                      {!message.read_at ? <span className="badge badge--amber">New</span> : null}
                    </div>
                    <div className="admin-row__meta">
                      <span>{message.name}</span>
                      <span>·</span>
                      <span>{timeAgo(message.created_at)}</span>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="admin-panel__body">
                <p className="small muted">No messages yet.</p>
              </div>
            )}
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <span className="admin-panel__title">Customer problem reports</span>
            <Link href="/admin/reports" className="link-btn tiny">
              Open
            </Link>
          </div>
          <div className="admin-list">
            {openBugs.length ? (
              openBugs.map((bug) => (
                <Link key={bug.id} href="/admin/reports" className="admin-row">
                  <div className="admin-row__main">
                    <div className="admin-row__title">
                      <span className="mono tiny">{bug.ref}</span>
                      <span className={`badge ${bug.severity === "high" ? "badge--red" : "badge--amber"}`}>{bug.severity}</span>
                    </div>
                    <div className="admin-row__meta">
                      <span>{bug.description.slice(0, 90)}{bug.description.length > 90 ? "…" : ""}</span>
                    </div>
                  </div>
                  <span className="tiny muted">{timeAgo(bug.created_at)}</span>
                </Link>
              ))
            ) : (
              <div className="admin-panel__body">
                <p className="small muted">No open reports. 🎉</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="alert alert--info">
        <IconAlert size={17} />
        <div className="small">
          Orders move to <strong>{ORDER_STATUS_META.completed.label}</strong> only when you confirm delivery. Reminder:{" "}
          {get<{ value: string }>("SELECT value FROM content WHERE key = 'delivery_note'")?.value ?? "verify each payment before releasing a code."}
        </div>
      </div>
    </>
  );
}

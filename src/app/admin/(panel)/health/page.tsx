import Link from "next/link";
import { all } from "@/lib/db";
import { getHealthSummary } from "@/lib/stats";
import { formatDateTime, timeAgo } from "@/lib/format";
import { HealthClient, ResolveErrorButton } from "@/components/admin/health-client";
import { IconAlert, IconPulse, IconShield } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export default async function HealthPage() {
  const summary = getHealthSummary();
  const errors = all<{ id: string; message: string; url: string | null; severity: string; created_at: number; resolved: number; user_agent: string | null }>(
    "SELECT id, message, url, severity, created_at, resolved, user_agent FROM error_logs ORDER BY created_at DESC LIMIT 60",
  );
  const checks = all<{ id: string; kind: string; status: string; latency_ms: number | null; created_at: number }>(
    "SELECT id, kind, status, latency_ms, created_at FROM health_checks ORDER BY created_at DESC LIMIT 40",
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Health &amp; errors</h1>
          <p className="admin-page-sub">Uptime, latency and every client/server error captured on the storefront.</p>
        </div>
        <HealthClient />
      </div>

      <div className="stat-grid">
        <div className="stat-card stat-card--good">
          <div className="stat-card__label"><IconPulse size={12} /> Uptime (24h)</div>
          <div className="stat-card__value">{summary.uptimePct}%</div>
          <div className="stat-card__hint">{summary.checks24h} checks · {summary.failures24h} failed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Average latency</div>
          <div className="stat-card__value">{summary.avgLatencyMs}ms</div>
          <div className="stat-card__hint">server response time</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label"><IconAlert size={12} /> Errors logged</div>
          <div className="stat-card__value">{errors.length}</div>
          <div className="stat-card__hint">{errors.filter((error) => !error.resolved).length} unresolved</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label"><IconShield size={12} /> Monitor endpoint</div>
          <div className="stat-card__value" style={{ fontSize: 15 }}>
            <span className="mono">/api/health</span>
          </div>
          <div className="stat-card__hint">point UptimeRobot here</div>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Recent errors</span>
          <span className="tiny muted">Client errors arrive automatically from visitors&apos; browsers</span>
        </div>
        <div className="admin-list">
          {errors.length ? (
            errors.map((error) => (
              <div key={error.id} className="admin-row">
                <div className="admin-row__main">
                  <div className="admin-row__title">
                    <span className={`badge ${error.severity === "fatal" ? "badge--red" : error.severity === "warning" ? "badge--amber" : ""}`}>
                      {error.severity}
                    </span>
                    <span className="small">{error.message.slice(0, 110)}</span>
                    {error.resolved ? <span className="badge badge--green">resolved</span> : null}
                  </div>
                  <div className="admin-row__meta">
                    {error.url ? <span className="mono">{error.url}</span> : null}
                    <span>·</span>
                    <span>{timeAgo(error.created_at)}</span>
                  </div>
                </div>
                <div className="admin-row__actions">
                  {!error.resolved ? <ResolveErrorButton id={error.id} /> : null}
                </div>
              </div>
            ))
          ) : (
            <div className="admin-panel__body">
              <p className="small muted">No errors logged. 🎉</p>
            </div>
          )}
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <span className="admin-panel__title">Health checks</span>
          <Link href="/api/health" target="_blank" className="link-btn tiny">
            Open endpoint
          </Link>
        </div>
        <div className="admin-list">
          {checks.length ? (
            checks.slice(0, 15).map((check) => (
              <div key={check.id} className="admin-row">
                <div className="admin-row__main">
                  <div className="admin-row__title">
                    <span className={`badge ${check.status === "ok" ? "badge--green" : "badge--red"}`}>{check.status}</span>
                    <span className="small">{check.kind}</span>
                  </div>
                  <div className="admin-row__meta">
                    <span>{check.latency_ms ?? 0}ms</span>
                    <span>·</span>
                    <span>{formatDateTime(check.created_at)}</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="admin-panel__body">
              <p className="small muted">No checks yet. Run a health check above or point an external monitor at /api/health.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

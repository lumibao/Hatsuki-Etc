import { SettingsClient } from "@/components/admin/settings-client";
import { getDashboardStats } from "@/lib/stats";
import { adminCount } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const stats = getDashboardStats();
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Settings &amp; tools</h1>
          <p className="admin-page-sub">Backups, installable app, and store maintenance.</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card__label">Administrators</div>
          <div className="stat-card__value">{adminCount()}</div>
          <div className="stat-card__hint">owner account(s)</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Orders stored</div>
          <div className="stat-card__value">{stats.totalOrders}</div>
          <div className="stat-card__hint">live orders (demo excluded)</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Data directory</div>
          <div className="stat-card__value" style={{ fontSize: 14 }}>
            <span className="mono">{process.env.HATSUKI_DATA_DIR || "./data"}</span>
          </div>
          <div className="stat-card__hint">SQLite + uploads + backups</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Environment</div>
          <div className="stat-card__value" style={{ fontSize: 14 }}>
            {process.env.NODE_ENV}
          </div>
          <div className="stat-card__hint">{process.env.NEXT_PUBLIC_SITE_URL || "site URL not set"}</div>
        </div>
      </div>

      <SettingsClient dataDirLabel={process.env.HATSUKI_DATA_DIR || "./data"} />
    </>
  );
}

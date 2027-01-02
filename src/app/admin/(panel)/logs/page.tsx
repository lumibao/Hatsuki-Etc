import { listActivity } from "@/lib/logging";
import { formatDateTime, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  const logs = listActivity(150);
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Website activity log</h1>
          <p className="admin-page-sub">Every sensitive action — logins, status changes, price edits, uploads — is recorded here.</p>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-list">
          {logs.length ? (
            logs.map((log) => (
              <div key={log.id} className="admin-row">
                <div className="admin-row__main">
                  <div className="admin-row__title">
                    <span className="badge badge--violet">{log.action}</span>
                    <span className="small mono">{log.target ?? ""}</span>
                  </div>
                  <div className="admin-row__meta">
                    <span>{log.actor}</span>
                    {log.ip ? (
                      <>
                        <span>·</span>
                        <span>{log.ip}</span>
                      </>
                    ) : null}
                    <span>·</span>
                    <span>{formatDateTime(log.created_at)}</span>
                  </div>
                  {log.meta && log.meta !== "{}" ? <div className="tiny muted mono" style={{ marginTop: 3, wordBreak: "break-all" }}>{log.meta}</div> : null}
                </div>
                <span className="tiny muted nowrap">{timeAgo(log.created_at)}</span>
              </div>
            ))
          ) : (
            <div className="admin-panel__body">
              <p className="small muted">No activity recorded yet.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

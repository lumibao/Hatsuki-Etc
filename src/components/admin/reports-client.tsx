"use client";

import { useState } from "react";
import type { BugReportRow } from "@/lib/types";
import { formatDateTime, timeAgo } from "@/lib/format";
import { useAdminAction } from "./rpc";
import { useToast } from "../ui/toast";

const STATUSES = ["open", "investigating", "resolved", "wontfix"] as const;

export function ReportsClient({ reports }: { reports: BugReportRow[] }) {
  const { push } = useToast();
  const { run, busy } = useAdminAction((message) => push(message, "success"));
  const [tab, setTab] = useState<"open" | "all" | "resolved">("open");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const list = reports.filter((report) => {
    if (tab === "open") return report.status === "open" || report.status === "investigating";
    if (tab === "resolved") return report.status === "resolved" || report.status === "wontfix";
    return true;
  });

  return (
    <>
      <div className="admin-tabs">
        {(["open", "all", "resolved"] as const).map((key) => (
          <button key={key} type="button" className={`admin-tab ${tab === key ? "admin-tab--active" : ""}`} onClick={() => setTab(key)}>
            {key === "open" ? `Open (${reports.filter((r) => r.status === "open" || r.status === "investigating").length})` : key === "resolved" ? `Resolved (${reports.filter((r) => r.status === "resolved" || r.status === "wontfix").length})` : `All (${reports.length})`}
          </button>
        ))}
      </div>

      {list.length ? (
        <div className="stack" style={{ gap: 10 }}>
          {list.map((report) => (
            <section key={report.id} className="admin-panel">
              <div className="admin-panel__head">
                <div>
                  <div className="admin-row__title">
                    <span className="mono">{report.ref}</span>
                    <span className={`badge ${report.severity === "high" ? "badge--red" : report.severity === "low" ? "" : "badge--amber"}`}>
                      {report.severity}
                    </span>
                    <span className={`badge ${report.status === "resolved" ? "badge--green" : report.status === "open" ? "badge--amber" : ""}`}>
                      {report.status}
                    </span>
                    {report.is_demo ? <span className="badge">demo</span> : null}
                  </div>
                  <div className="admin-row__meta">
                    <span>{report.device_type ?? "unknown device"}</span>
                    {report.page ? (
                      <>
                        <span>·</span>
                        <span className="mono">{report.page}</span>
                      </>
                    ) : null}
                    <span>·</span>
                    <span>{timeAgo(report.created_at)}</span>
                  </div>
                </div>
              </div>
              <div className="admin-panel__body" style={{ display: "grid", gap: 10 }}>
                <p className="small" style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>
                  {report.description}
                </p>
                <div className="row row--wrap" style={{ gap: 10 }}>
                  {report.contact ? <span className="badge badge--cyan">{report.contact}</span> : <span className="badge">no contact</span>}
                  <span className="tiny muted">Submitted {formatDateTime(report.created_at)}</span>
                </div>
                {report.user_agent ? <p className="tiny muted" style={{ wordBreak: "break-all" }}>UA: {report.user_agent}</p> : null}
                {report.screenshot_file_id ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img className="proof-thumb" src={`/api/admin/files/${report.screenshot_file_id}`} alt="Reported screenshot" />
                ) : null}

                <div className="field">
                  <label className="label" htmlFor={`notes-${report.id}`}>
                    Internal notes
                  </label>
                  <textarea
                    id={`notes-${report.id}`}
                    className="textarea"
                    style={{ minHeight: 64 }}
                    defaultValue={report.admin_notes ?? ""}
                    onChange={(event) => setNotes({ ...notes, [report.id]: event.target.value })}
                    maxLength={2000}
                    placeholder="What caused it, what you fixed, when you replied."
                  />
                </div>

                <div className="row row--wrap" style={{ gap: 6 }}>
                  {STATUSES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`btn btn--sm ${report.status === status ? "" : "btn--ghost"}`}
                      disabled={busy !== null}
                      onClick={() =>
                        void run(
                          "bug.update",
                          { id: report.id, status, adminNotes: notes[report.id] ?? report.admin_notes ?? "" },
                          `Report marked ${status}`,
                        )
                      }
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="admin-panel">
          <div className="admin-panel__body">
            <div className="empty-state">
              <strong>No reports in this view</strong>
              <p className="small">Customers use the “Report a Problem” button on any storefront page.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

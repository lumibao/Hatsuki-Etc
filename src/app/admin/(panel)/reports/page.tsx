import { all } from "@/lib/db";
import type { BugReportRow } from "@/lib/types";
import { ReportsClient } from "@/components/admin/reports-client";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const reports = all<BugReportRow>("SELECT * FROM bug_reports ORDER BY created_at DESC LIMIT 200");
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Problem reports</h1>
          <p className="admin-page-sub">
            {reports.filter((report) => report.status === "open").length} open · submitted from the “Report a Problem” button
          </p>
        </div>
      </div>
      <ReportsClient reports={reports} />
    </>
  );
}

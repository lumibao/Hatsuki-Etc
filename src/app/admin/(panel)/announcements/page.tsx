import { all } from "@/lib/db";
import type { AnnouncementRow } from "@/lib/types";
import { AnnouncementsClient } from "@/components/admin/announcements-client";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const announcements = all<AnnouncementRow>("SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC");
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Announcements</h1>
          <p className="admin-page-sub">Publish store updates, policy changes and service notices.</p>
        </div>
      </div>
      <AnnouncementsClient announcements={announcements} />
    </>
  );
}

import { getContent } from "@/lib/content";
import { ContentClient } from "@/components/admin/content-client";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Website content</h1>
          <p className="admin-page-sub">Edit the copy, payment accounts and support details shown across the store.</p>
        </div>
      </div>
      <ContentClient content={getContent()} />
    </>
  );
}

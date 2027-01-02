import { all } from "@/lib/db";
import type { ReviewRow } from "@/lib/types";
import { ReviewsClient } from "@/components/admin/reviews-client";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const reviews = all<ReviewRow>("SELECT * FROM reviews ORDER BY created_at DESC LIMIT 200");
  const sampleCount = reviews.filter((review) => review.order_ref === "SAMPLE").length;
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Customer reviews</h1>
          <p className="admin-page-sub">Moderate reviews before they appear publicly. Verified badges require a completed order reference.</p>
        </div>
      </div>
      <ReviewsClient reviews={reviews} sampleCount={sampleCount} />
    </>
  );
}

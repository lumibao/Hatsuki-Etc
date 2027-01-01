import { assertSameOrigin, clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import { get, newId, now, run } from "@/lib/db";
import { createNotification } from "@/lib/notify";
import { email, intValue, text } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Customers can leave a review. Reviews are moderated (status = pending) and
 * automatically flagged "verified purchase" when the reference matches a
 * completed order.
 */
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`review:${ip}`, 4, 10 * 60 * 1000, "reviews");

  const body = await readJson<Record<string, unknown>>(req);
  const name = text(body.name, { label: "Display name", required: true, min: 2, max: 40 });
  const rating = intValue(body.rating, { label: "Rating", min: 1, max: 5, required: true });
  const reviewBody = text(body.body, { label: "Review", required: true, min: 15, max: 800 });
  const productName = text(body.productName, { label: "Package", max: 60 });
  const orderRef = text(body.orderRef, { label: "Order reference", max: 30 }).toUpperCase();
  const mail = email(body.email, false);

  let verified = 0;
  if (orderRef) {
    const order = get<{ status: string; email: string; product_name: string }>(
      "SELECT status, email, product_name FROM orders WHERE ref = ?",
      orderRef,
    );
    if (order) {
      verified = order.status === "completed" ? 1 : 0;
      if (verified && (!mail || mail === order.email.toLowerCase())) {
        // auto-verified purchase
      } else if (verified) {
        const matchesEmail = order.email.toLowerCase() === mail;
        verified = matchesEmail ? 1 : 0;
      }
    }
  }

  const id = newId("rev_");
  run(
    `INSERT INTO reviews (id, customer_name, rating, body, product_name, order_ref, verified, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    id,
    name,
    rating,
    reviewBody,
    productName || null,
    orderRef || null,
    verified,
    now(),
  );

  createNotification({
    kind: "review",
    title: `New ${rating}★ review from ${name}`,
    body: reviewBody.slice(0, 120),
    link: "/admin/reviews",
  });

  return ok({ id, pending: true });
});

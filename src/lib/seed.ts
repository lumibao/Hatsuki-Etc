import { get, newId, now, run } from "./db";
import { setContent } from "./content";
import { DEFAULT_CONTENT, SAMPLE_REVIEWS, SEED_ANNOUNCEMENTS, SEED_PRODUCTS } from "./brand";

/**
 * Idempotent first-run seed. Safe to call on every boot: each block only writes
 * when its table is empty, so the owner's edits are never overwritten.
 */
export function ensureSeed(): void {
  seedProducts();
  seedContent();
  seedAnnouncements();
  seedReviews();
}

function count(table: string): number {
  const row = get<{ c: number }>(`SELECT COUNT(*) AS c FROM ${table}`);
  return Number(row?.c ?? 0);
}

function seedProducts(): void {
  if (count("products") > 0) return;
  SEED_PRODUCTS.forEach((product, index) => {
    run(
      `INSERT INTO products (id, slug, name, robux, price, compare_price, description, badge, delivery_time,
        image, active, featured, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, ?, ?, ?, ?)`,
      newId("prd_"),
      product.slug,
      product.name,
      product.robux,
      product.price,
      product.compare,
      product.description,
      product.badge,
      "1–5 minutes",
      product.featured,
      index,
      now(),
      now(),
    );
  });
}

function seedContent(): void {
  if (count("content") > 0) return;
  for (const [key, value] of Object.entries(DEFAULT_CONTENT)) {
    setContent(key, typeof value === "boolean" ? String(value) : (value as string));
  }
}

function seedAnnouncements(): void {
  if (count("announcements") > 0) return;
  for (const item of SEED_ANNOUNCEMENTS) {
    run(
      `INSERT INTO announcements (id, title, body, kind, pinned, published, created_at, published_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      newId("ann_"),
      item.title,
      item.body,
      item.kind,
      item.pinned,
      now(),
      now(),
    );
  }
}

/**
 * Sample reviews so the storefront looks complete before the first real sales.
 * Flagged with order_ref = 'SAMPLE' and removable in one tap from
 * Admin → Reviews → "Remove sample reviews".
 */
function seedReviews(): void {
  if (count("reviews") > 0) return;
  SAMPLE_REVIEWS.forEach((review, index) => {
    run(
      `INSERT INTO reviews (id, customer_name, rating, body, product_name, order_ref, verified, status, created_at, published_at)
       VALUES (?, ?, ?, ?, ?, 'SAMPLE', 1, 'published', ?, ?)`,
      newId("rev_"),
      review.name,
      review.rating,
      review.body,
      review.product,
      now() - (index + 1) * 86_400_000,
      now() - (index + 1) * 86_400_000,
    );
  });
}

import { all, get } from "./db";
import { getContent } from "./content";
import type { AnnouncementRow, Product, ReviewRow, SiteData } from "./types";

export function getProducts(includeInactive = false): Product[] {
  const sql = includeInactive
    ? "SELECT * FROM products ORDER BY sort_order ASC, robux ASC"
    : "SELECT * FROM products WHERE active = 1 ORDER BY sort_order ASC, robux ASC";
  return all<Product>(sql);
}

export function getProductBySlug(slug: string): Product | null {
  return get<Product>("SELECT * FROM products WHERE slug = ? AND active = 1", slug);
}

export function getProductById(id: string): Product | null {
  return get<Product>("SELECT * FROM products WHERE id = ?", id);
}

export function getPublishedReviews(limit = 24): ReviewRow[] {
  return all<ReviewRow>(
    "SELECT * FROM reviews WHERE status = 'published' ORDER BY published_at DESC, created_at DESC LIMIT ?",
    limit,
  );
}

export function getPublishedAnnouncements(limit = 12): AnnouncementRow[] {
  return all<AnnouncementRow>(
    "SELECT * FROM announcements WHERE published = 1 ORDER BY pinned DESC, COALESCE(published_at, created_at) DESC LIMIT ?",
    limit,
  );
}

export function getPublicStats() {
  const delivered = get<{ c: number }>("SELECT COUNT(*) AS c FROM orders WHERE status = 'completed' AND is_demo = 0");
  const robux = get<{ s: number }>(
    "SELECT COALESCE(SUM(robux * quantity), 0) AS s FROM orders WHERE status = 'completed' AND is_demo = 0",
  );
  const reviews = get<{ c: number; avg: number }>(
    "SELECT COUNT(*) AS c, COALESCE(AVG(rating), 0) AS avg FROM reviews WHERE status = 'published'",
  );
  return {
    ordersDelivered: Number(delivered?.c ?? 0),
    robuxDelivered: Number(robux?.s ?? 0),
    reviewsCount: Number(reviews?.c ?? 0),
    averageRating: Number(reviews?.avg ?? 0),
  };
}

/** Single payload used to server-render the storefront and rehydrate the client store. */
export function getSiteData(): SiteData {
  return {
    products: getProducts(),
    reviews: getPublishedReviews(),
    announcements: getPublishedAnnouncements(),
    content: getContent(),
    stats: getPublicStats(),
  };
}

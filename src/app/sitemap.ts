import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/site-data";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "",
    "/products",
    "/pricing",
    "/how-to-order",
    "/payments",
    "/track",
    "/reviews",
    "/faq",
    "/announcements",
    "/contact",
    "/terms",
    "/privacy",
    "/refunds",
  ];
  const now = new Date();
  const entries: MetadataRoute.Sitemap = pages.map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/products" ? "daily" : "weekly",
    priority: path === "" ? 1 : path === "/products" ? 0.9 : 0.6,
  }));
  try {
    for (const product of getProducts()) {
      entries.push({
        url: `${base}/order/${product.slug}`,
        lastModified: new Date(product.updated_at),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch {
    /* database not ready during build */
  }
  return entries;
}

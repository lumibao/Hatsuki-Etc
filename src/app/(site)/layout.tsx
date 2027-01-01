import type { Metadata } from "next";
import { getSiteData } from "@/lib/site-data";
import { SiteRoot } from "@/components/site/site-root";
import { getContent } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = getContent();
  return {
    title: `${content.brand_name} – ${content.tagline} | Roblox Robux delivered in minutes`,
    description: content.hero_subtitle,
  };
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const data = getSiteData();
  return <SiteRoot data={data}>{children}</SiteRoot>;
}

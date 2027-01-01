import type { Metadata } from "next";
import { DemoRoot } from "@/components/site/demo-root";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "HATSUKI Demo Mode — customer preview",
  description: "Customer preview of the HATSUKI storefront with sample data. No real orders, payments or admin access.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const { path } = await params;
  return <DemoRoot segments={path ?? []} />;
}

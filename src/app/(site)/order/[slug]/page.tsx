import { CheckoutPage } from "@/components/pages/checkout-page";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CheckoutPage slug={decodeURIComponent(slug)} />;
}

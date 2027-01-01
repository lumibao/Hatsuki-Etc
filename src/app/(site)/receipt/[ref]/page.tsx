import { ReceiptPage } from "@/components/pages/receipt-page";
import { getOrderByRef, toPublicOrder } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const decoded = decodeURIComponent(ref).toUpperCase();
  const order = getOrderByRef(decoded);
  return <ReceiptPage reference={decoded} initialOrder={order ? toPublicOrder(order) : null} />;
}

import { assertSameOrigin, clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import { createOrder } from "@/lib/orders";
import { getSiteData } from "@/lib/site-data";
import { email, oneOf, phPhone, robloxUsername, text } from "@/lib/validate";
import { PAYMENT_METHODS } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live storefront data (products, pricing, reviews, announcements, copy). */
export const GET = handler(async () => {
  return ok(getSiteData());
});

/** Creates an order and returns its reference number. Never marks it paid. */
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`order:${ip}`, 6, 10 * 60 * 1000, "order attempts");

  const body = await readJson<Record<string, unknown>>(req);
  const order = createOrder(
    {
      productSlug: text(body.productSlug, { label: "Robux package", required: true, max: 80 }),
      quantity: Number(body.quantity ?? 1),
      customerName: text(body.customerName, { label: "Full name", required: true, min: 2, max: 80 }),
      robloxUsername: robloxUsername(body.robloxUsername),
      email: email(body.email),
      phone: phPhone(body.phone, false),
      paymentMethod: oneOf(body.paymentMethod, PAYMENT_METHODS, "Payment method"),
      notes: text(body.notes, { label: "Notes", max: 500 }),
    },
    { ip, userAgent: req.headers.get("user-agent") ?? undefined },
  );

  return ok({
    ref: order.ref,
    amount: order.amount,
    status: order.status,
    productName: order.product_name,
    robux: order.robux,
    quantity: order.quantity,
    paymentMethod: order.payment_method,
  });
});

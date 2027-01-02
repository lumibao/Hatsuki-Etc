import { ApiError, clientIp, enforceLimit, handler, ok } from "@/lib/api";
import { getOrderByRef, toPublicOrder } from "@/lib/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public order tracking. Rate limited; the reference itself is unguessable. */
export const GET = handler(async (req: Request, ctx: { params: Promise<{ ref: string }> }) => {
  const ip = clientIp(req);
  enforceLimit(`track:${ip}`, 40, 10 * 60 * 1000, "tracking lookups");

  const { ref } = await ctx.params;
  const order = getOrderByRef(decodeURIComponent(ref));
  if (!order) throw new ApiError(404, "We could not find an order with that reference number.");

  const url = new URL(req.url);
  const suppliedEmail = (url.searchParams.get("email") || "").trim().toLowerCase();
  if (suppliedEmail && suppliedEmail !== order.email.toLowerCase()) {
    throw new ApiError(403, "That email does not match this order reference.");
  }

  return ok(toPublicOrder(order));
});

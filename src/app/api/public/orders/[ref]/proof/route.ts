import { ApiError, assertSameOrigin, clientIp, enforceLimit, handler, ok } from "@/lib/api";
import { getOrderByRef, submitPaymentProof, toPublicOrder } from "@/lib/orders";
import { saveUpload, UploadError } from "@/lib/files";
import { logActivity } from "@/lib/logging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Customer submits proof of their GCash / Maya transfer.
 * The order moves to "Payment Verification" — it is never auto-approved.
 */
export const POST = handler(async (req: Request, ctx: { params: Promise<{ ref: string }> }) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`proof:${ip}`, 10, 10 * 60 * 1000, "payment uploads");

  const { ref } = await ctx.params;
  const order = getOrderByRef(decodeURIComponent(ref));
  if (!order) throw new ApiError(404, "Order not found.");

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) throw new ApiError(415, "Upload the payment proof as a form.");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Could not read the uploaded file. Try a smaller image.");
  }

  const paymentRef = String(form.get("paymentRef") ?? "").trim().slice(0, 60);
  const payerName = String(form.get("payerName") ?? "").trim().slice(0, 80);
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  const file = form.get("file");

  if (!paymentRef && !payerName && !(file instanceof File)) {
    throw new ApiError(400, "Add a screenshot of your GCash/Maya receipt or the reference number.");
  }

  let stored = null;
  try {
    stored = await saveUpload(file as File | null, {
      purpose: "payment_proof",
      orderId: order.id,
      uploadedBy: "customer",
      allowPdf: false,
    });
  } catch (error) {
    if (error instanceof UploadError) throw new ApiError(400, error.message);
    throw error;
  }

  submitPaymentProof(order, { paymentRef, payerName, note }, { ip });
  logActivity({
    actor: order.email,
    action: "order.proof_submitted",
    target: order.ref,
    meta: { fileId: stored?.id ?? null, paymentRef },
    ip,
  });

  const updated = getOrderByRef(order.ref)!;
  return ok(toPublicOrder(updated));
});

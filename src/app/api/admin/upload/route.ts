import { ApiError, assertSameOrigin, handler, ok } from "@/lib/api";
import { run, now } from "@/lib/db";
import { saveUpload, UploadError } from "@/lib/files";
import { logActivity } from "@/lib/logging";
import { requireRequestAdmin } from "@/lib/server-auth";
import { text } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Owner-uploaded transaction proof attached to a review.
 * Marked public so customers can see the redacted screenshot on the site.
 */
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const session = requireRequestAdmin(req);

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) throw new ApiError(415, "Upload as a form.");

  const form = await req.formData();
  const reviewId = text(form.get("reviewId"), { label: "Review", required: true, max: 40 });
  const file = form.get("file");

  let stored;
  try {
    stored = await saveUpload(file as File | null, {
      purpose: "transaction_proof",
      uploadedBy: session.admin.email,
      isPublic: true,
    });
  } catch (error) {
    if (error instanceof UploadError) throw new ApiError(400, error.message);
    throw error;
  }
  if (!stored) throw new ApiError(400, "Choose an image to upload.");

  run("UPDATE reviews SET proof_file_id = ? WHERE id = ?", stored.id, reviewId);
  run("UPDATE files SET is_public = 1 WHERE id = ?", stored.id);
  logActivity({ actor: session.admin.email, action: "admin.proof.upload", target: reviewId, meta: { file: stored.id } });

  return ok({ fileId: stored.id, uploadedAt: now() });
});

import { fail } from "@/lib/api";
import { getFileRow, readFileRow } from "@/lib/files";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Publicly visible transaction proofs (owner-approved, attached to a review). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const row = getFileRow(id);
  if (!row || !row.is_public) return fail(404, "Proof not found.");
  const bytes = readFileRow(row);
  if (!bytes) return fail(410, "Proof no longer available.");
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": row.mime,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

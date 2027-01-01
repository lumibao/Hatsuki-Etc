import { fail } from "@/lib/api";
import { getFileRow, readFileRow } from "@/lib/files";
import { getRequestSession } from "@/lib/server-auth";
import { logActivity } from "@/lib/logging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Payment proofs & screenshots are only readable by an authenticated admin. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = getRequestSession(req);
  if (!session) return fail(401, "Administrator session required.");

  const { id } = await ctx.params;
  const row = getFileRow(id);
  if (!row) return fail(404, "File not found.");
  const bytes = readFileRow(row);
  if (!bytes) return fail(410, "This file is no longer stored on the server.");

  logActivity({ actor: session.admin.email, action: "admin.file.view", target: row.id });

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": row.mime,
      "Content-Disposition": `inline; filename="${row.stored_name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

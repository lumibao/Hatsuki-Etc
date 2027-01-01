import fs from "node:fs";
import path from "node:path";
import { fail } from "@/lib/api";
import { backupDir } from "@/lib/db";
import { getRequestSession } from "@/lib/server-auth";
import { logActivity } from "@/lib/logging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = getRequestSession(req);
  if (!session) return fail(401, "Administrator session required.");

  const url = new URL(req.url);
  const file = url.searchParams.get("file");
  const dir = backupDir();

  if (!file) {
    const files = fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".json"))
      .map((name) => {
        const stat = fs.statSync(path.join(dir, name));
        return { name, size: stat.size, createdAt: stat.mtimeMs };
      })
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20);
    return Response.json({ ok: true, data: { backups: files } }, { headers: { "Cache-Control": "no-store" } });
  }

  // Prevent path traversal: only allow plain file names inside the backup dir.
  if (file.includes("/") || file.includes("..") || !file.endsWith(".json")) {
    return fail(400, "Invalid backup file name.");
  }
  const target = path.join(dir, file);
  if (!fs.existsSync(target)) return fail(404, "Backup not found.");

  logActivity({ actor: session.admin.email, action: "admin.backup.download", target: file });
  const data = fs.readFileSync(target);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "no-store",
    },
  });
}

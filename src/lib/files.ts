import fs from "node:fs";
import path from "node:path";
import { all, newId, now, run, uploadDir } from "./db";

const MAX_BYTES = 5 * 1024 * 1024;

const ALLOWED = new Map<string, string[]>([
  ["image/png", [".png"]],
  ["image/jpeg", [".jpg", ".jpeg"]],
  ["image/webp", [".webp"]],
  ["application/pdf", [".pdf"]],
]);

export interface StoredFile {
  id: string;
  original_name: string;
  stored_name: string;
  mime: string;
  size: number;
}

/** Magic-byte sniffing so a renamed executable cannot masquerade as an image. */
function sniff(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buffer.toString("ascii", 0, 4) === "%PDF") return "application/pdf";
  return null;
}

export class UploadError extends Error {}

export async function saveUpload(
  file: File | null | undefined,
  options: { purpose: string; orderId?: string | null; uploadedBy?: string; isPublic?: boolean; allowPdf?: boolean },
): Promise<StoredFile | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_BYTES) throw new UploadError("File is too large. Maximum size is 5 MB.");
  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = sniff(buffer);
  if (!detected) throw new UploadError("Unsupported file. Upload a PNG, JPG, WEBP image or a PDF.");
  if (detected === "application/pdf" && !options.allowPdf) {
    throw new UploadError("Please upload a screenshot image (PNG, JPG or WEBP).");
  }
  const allowedExts = ALLOWED.get(detected);
  if (!allowedExts) throw new UploadError("Unsupported file type.");

  const id = newId("fil_");
  const storedName = `${id}${allowedExts[0]}`;
  const target = path.join(uploadDir(), storedName);
  fs.writeFileSync(target, buffer);

  run(
    `INSERT INTO files (id, original_name, stored_name, mime, size, purpose, order_id, is_public, uploaded_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    file.name.slice(0, 200) || "upload",
    storedName,
    detected,
    buffer.length,
    options.purpose,
    options.orderId ?? null,
    options.isPublic ? 1 : 0,
    options.uploadedBy ?? "customer",
    now(),
  );

  return { id, original_name: file.name.slice(0, 200), stored_name: storedName, mime: detected, size: buffer.length };
}

export interface FileRow {
  id: string;
  original_name: string;
  stored_name: string;
  mime: string;
  size: number;
  purpose: string;
  order_id: string | null;
  is_public: number;
  created_at: number;
}

export function getFileRow(id: string): FileRow | null {
  const row = all<FileRow>("SELECT * FROM files WHERE id = ?", id)[0];
  return row ?? null;
}

export function readFileRow(row: FileRow): Buffer | null {
  const target = path.join(uploadDir(), row.stored_name);
  if (!fs.existsSync(target)) return null;
  return fs.readFileSync(target);
}

export function deleteFileRow(id: string): void {
  const row = getFileRow(id);
  if (!row) return;
  const target = path.join(uploadDir(), row.stored_name);
  if (fs.existsSync(target)) fs.rmSync(target, { force: true });
  run("DELETE FROM files WHERE id = ?", id);
}

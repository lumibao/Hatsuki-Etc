import { ApiError, assertSameOrigin, clientIp, enforceLimit, handler, ok } from "@/lib/api";
import { newId, now, reportRef, run } from "@/lib/db";
import { saveUpload, UploadError } from "@/lib/files";
import { createNotification } from "@/lib/notify";
import { logActivity } from "@/lib/logging";
import { email, oneOf, text } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEVICES = ["android", "iphone", "tablet", "desktop", "other"] as const;

/** "Report a Problem" submissions from the storefront. */
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  enforceLimit(`bug:${ip}`, 6, 10 * 60 * 1000, "problem reports");

  const contentType = req.headers.get("content-type") || "";
  let description = "";
  let page = "";
  let deviceType = "other";
  let contact = "";
  let severity = "normal";
  let screenshot: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    description = String(form.get("description") ?? "");
    page = String(form.get("page") ?? "");
    deviceType = String(form.get("deviceType") ?? "other");
    contact = String(form.get("contact") ?? "");
    severity = String(form.get("severity") ?? "normal");
    const file = form.get("screenshot");
    if (file instanceof File && file.size > 0) screenshot = file;
  } else {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    description = String(body.description ?? "");
    page = String(body.page ?? "");
    deviceType = String(body.deviceType ?? "other");
    contact = String(body.contact ?? "");
    severity = String(body.severity ?? "normal");
  }

  const cleanDescription = text(description, { label: "Problem description", required: true, min: 10, max: 2000 });
  const cleanPage = text(page, { label: "Page", max: 200 });
  const cleanDevice = oneOf(deviceType, DEVICES, "Device type");
  const cleanSeverity = oneOf(severity, ["low", "normal", "high"] as const, "Severity");
  const cleanContact = contact && contact.includes("@") ? email(contact, false) : text(contact, { max: 60 });

  let stored = null;
  try {
    stored = await saveUpload(screenshot, {
      purpose: "bug_screenshot",
      uploadedBy: "customer",
      allowPdf: false,
    });
  } catch (error) {
    if (error instanceof UploadError) throw new ApiError(400, error.message);
    throw error;
  }

  const id = newId("bug_");
  const ref = reportRef();
  run(
    `INSERT INTO bug_reports (id, ref, description, page, device_type, contact, screenshot_file_id, user_agent,
      severity, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
    id,
    ref,
    cleanDescription,
    cleanPage || null,
    cleanDevice,
    cleanContact || null,
    stored?.id ?? null,
    (req.headers.get("user-agent") ?? "").slice(0, 300),
    cleanSeverity,
    now(),
  );

  createNotification({
    kind: "bug",
    title: `Problem reported (${ref})`,
    body: cleanDescription.slice(0, 140),
    link: "/admin/reports",
  });
  logActivity({ actor: cleanContact || "anonymous", action: "bug.reported", target: ref, ip });

  return ok({ ref, received: true });
});

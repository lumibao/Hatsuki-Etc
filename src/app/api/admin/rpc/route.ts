import QRCode from "qrcode";
import { ApiError, assertSameOrigin, clientIp, enforceLimit, handler, ok, readJson } from "@/lib/api";
import {
  adminTransition,
  getOrderById,
} from "@/lib/orders";
import {
  all,
  get,
  newId,
  now,
  run,
  backupDir,
} from "@/lib/db";
import fs from "node:fs";
import path from "node:path";
import {
  clearFailedLogins,
  generateRecoveryCodes,
  generateTotpSecret,
  hashPassword,
  hashRecoveryCodes,
  listSessions,
  otpauthUri,
  revokeAllSessions,
  revokeSession,
  verifyPassword,
  verifyTotp,
} from "@/lib/auth";
import { setContent } from "@/lib/content";
import { logActivity } from "@/lib/logging";
import { createNotification, markNotificationsRead } from "@/lib/notify";
import { requireRequestAdmin } from "@/lib/server-auth";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";
import { boolean, intValue, moneyToCentavos, oneOf, slugify, text } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = Record<string, unknown>;

/**
 * Single authenticated mutation endpoint for the dashboard.
 * Every action: validates the session server-side, validates input, writes an
 * audit log entry, and returns the updated record.
 */
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const session = requireRequestAdmin(req);
  const ip = clientIp(req);
  enforceLimit(`rpc:${session.admin.id}`, 240, 60 * 1000, "dashboard actions");

  const body = await readJson<Body>(req, 512_000);
  const action = text(body.action, { label: "Action", required: true, max: 60 });
  const payload = (body.payload ?? {}) as Body;
  const actor = session.admin.email;

  const audit = (target: string, meta?: Record<string, unknown>) =>
    logActivity({ actor, action: `admin.${action}`, target, meta, ip });

  switch (action) {
    /* ------------------------------------------------------------- orders */
    case "order.status": {
      const orderId = text(payload.orderId, { label: "Order", required: true, max: 40 });
      const order = getOrderById(orderId);
      if (!order) throw new ApiError(404, "Order not found.");
      const status = oneOf(payload.status, ORDER_STATUSES, "Status") as OrderStatus;
      const updated = adminTransition(
        order,
        {
          status,
          note: text(payload.note, { max: 500 }),
          deliveredCode: text(payload.deliveredCode, { max: 300 }),
          refundedAmount:
            payload.refundedAmount !== undefined && payload.refundedAmount !== ""
              ? moneyToCentavos(payload.refundedAmount, "Refund amount")
              : undefined,
          cancelReason: text(payload.cancelReason, { max: 300 }),
        },
        actor,
        ip,
      );
      audit(order.ref, { to: status });
      return ok({ order: updated });
    }
    case "order.note": {
      const orderId = text(payload.orderId, { label: "Order", required: true, max: 40 });
      const order = getOrderById(orderId);
      if (!order) throw new ApiError(404, "Order not found.");
      run("UPDATE orders SET admin_notes = ?, updated_at = ? WHERE id = ?", text(payload.adminNotes, { max: 2000 }), now(), orderId);
      audit(order.ref, { note: "internal note updated" });
      return ok({ updated: true });
    }
    case "order.delete": {
      // Only cancelled sample/refunded orders can be removed, keeps the ledger honest.
      const orderId = text(payload.orderId, { label: "Order", required: true, max: 40 });
      const order = getOrderById(orderId);
      if (!order) throw new ApiError(404, "Order not found.");
      if (!["cancelled", "refunded"].includes(order.status)) {
        throw new ApiError(400, "Only cancelled or refunded orders can be deleted.");
      }
      run("DELETE FROM order_events WHERE order_id = ?", orderId);
      run("DELETE FROM orders WHERE id = ?", orderId);
      audit(order.ref, { deleted: true });
      return ok({ deleted: true });
    }

    /* ----------------------------------------------------------- products */
    case "product.create": {
      const name = text(payload.name, { label: "Product name", required: true, min: 2, max: 60 });
      const robux = intValue(payload.robux, { label: "Robux amount", min: 1, max: 1_000_000, required: true });
      const price = moneyToCentavos(payload.price, "Price");
      if (price < 100) throw new ApiError(400, "Price must be at least ₱1.");
      const compare = payload.comparePrice ? moneyToCentavos(payload.comparePrice, "Compare price") : null;
      const slug = slugify(text(payload.slug, { max: 60 }) || name);
      const clash = get<{ id: string }>("SELECT id FROM products WHERE slug = ?", slug);
      if (clash) throw new ApiError(409, "A package with that URL slug already exists.");
      const id = newId("prd_");
      run(
        `INSERT INTO products (id, slug, name, robux, price, compare_price, description, badge, delivery_time,
          image, active, featured, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        slug,
        name,
        robux,
        price,
        compare,
        text(payload.description, { max: 400 }),
        text(payload.badge, { max: 24 }) || null,
        text(payload.deliveryTime, { max: 40 }) || "1–5 minutes",
        text(payload.image, { max: 300 }) || null,
        boolean(payload.active ?? true) ? 1 : 0,
        boolean(payload.featured) ? 1 : 0,
        intValue(payload.sortOrder, { min: 0, max: 999 }),
        now(),
        now(),
      );
      audit(name, { created: true, price });
      return ok({ id });
    }
    case "product.update": {
      const id = text(payload.id, { label: "Product", required: true, max: 40 });
      const existing = get<Record<string, unknown>>("SELECT * FROM products WHERE id = ?", id);
      if (!existing) throw new ApiError(404, "Product not found.");
      const name = text(payload.name ?? existing.name, { label: "Product name", required: true, min: 2, max: 60 });
      run(
        `UPDATE products SET name = ?, robux = ?, price = ?, compare_price = ?, description = ?, badge = ?,
          delivery_time = ?, active = ?, featured = ?, sort_order = ?, updated_at = ? WHERE id = ?`,
        name,
        intValue(payload.robux ?? existing.robux, { label: "Robux amount", min: 1, max: 1_000_000 }),
        payload.price !== undefined ? moneyToCentavos(payload.price, "Price") : Number(existing.price),
        payload.comparePrice ? moneyToCentavos(payload.comparePrice, "Compare price") : null,
        text(payload.description ?? existing.description, { max: 400 }) || null,
        text(payload.badge ?? existing.badge, { max: 24 }) || null,
        text(payload.deliveryTime ?? existing.delivery_time, { max: 40 }) || "1–5 minutes",
        boolean(payload.active ?? existing.active) ? 1 : 0,
        boolean(payload.featured ?? existing.featured) ? 1 : 0,
        intValue(payload.sortOrder ?? existing.sort_order, { min: 0, max: 999 }),
        now(),
        id,
      );
      audit(name, { updated: true, price: payload.price ?? existing.price });
      return ok({ updated: true });
    }
    case "product.delete": {
      const id = text(payload.id, { label: "Product", required: true, max: 40 });
      const existing = get<{ name: string }>("SELECT name FROM products WHERE id = ?", id);
      if (!existing) throw new ApiError(404, "Product not found.");
      run("DELETE FROM products WHERE id = ?", id);
      audit(existing.name, { deleted: true });
      return ok({ deleted: true });
    }

    /* ------------------------------------------------------ announcements */
    case "announcement.create": {
      const id = newId("ann_");
      const title = text(payload.title, { label: "Title", required: true, min: 3, max: 120 });
      run(
        `INSERT INTO announcements (id, title, body, kind, pinned, published, created_at, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        title,
        text(payload.body, { label: "Announcement", required: true, min: 5, max: 2000 }),
        oneOf(payload.kind ?? "update", ["update", "safety", "feature", "promo", "maintenance"] as const, "Type"),
        boolean(payload.pinned) ? 1 : 0,
        boolean(payload.published ?? true) ? 1 : 0,
        now(),
        boolean(payload.published ?? true) ? now() : null,
      );
      audit(title, { created: true });
      return ok({ id });
    }
    case "announcement.update": {
      const id = text(payload.id, { label: "Announcement", required: true, max: 40 });
      const existing = get<Record<string, unknown>>("SELECT * FROM announcements WHERE id = ?", id);
      if (!existing) throw new ApiError(404, "Announcement not found.");
      const published = boolean(payload.published ?? existing.published);
      run(
        `UPDATE announcements SET title = ?, body = ?, kind = ?, pinned = ?, published = ?,
          published_at = CASE WHEN ? = 1 AND published_at IS NULL THEN ? ELSE published_at END WHERE id = ?`,
        text(payload.title ?? existing.title, { label: "Title", required: true, min: 3, max: 120 }),
        text(payload.body ?? existing.body, { label: "Announcement", required: true, min: 5, max: 2000 }),
        oneOf(payload.kind ?? existing.kind, ["update", "safety", "feature", "promo", "maintenance"] as const, "Type"),
        boolean(payload.pinned ?? existing.pinned) ? 1 : 0,
        published ? 1 : 0,
        published ? 1 : 0,
        now(),
        id,
      );
      audit(String(existing.title), { updated: true, published });
      return ok({ updated: true });
    }
    case "announcement.delete": {
      const id = text(payload.id, { label: "Announcement", required: true, max: 40 });
      run("DELETE FROM announcements WHERE id = ?", id);
      audit(id, { deleted: true });
      return ok({ deleted: true });
    }

    /* ------------------------------------------------------------ reviews */
    case "review.create": {
      const id = newId("rev_");
      const name = text(payload.customerName, { label: "Customer name", required: true, min: 2, max: 40 });
      run(
        `INSERT INTO reviews (id, customer_name, rating, body, product_name, order_ref, verified, status,
          created_at, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
        id,
        name,
        intValue(payload.rating ?? 5, { min: 1, max: 5 }),
        text(payload.body, { label: "Review", required: true, min: 10, max: 800 }),
        text(payload.productName, { max: 60 }) || null,
        text(payload.orderRef, { max: 30 }) || null,
        boolean(payload.verified) ? 1 : 0,
        now(),
        now(),
      );
      audit(name, { created: true });
      return ok({ id });
    }
    case "review.update": {
      const id = text(payload.id, { label: "Review", required: true, max: 40 });
      const existing = get<Record<string, unknown>>("SELECT * FROM reviews WHERE id = ?", id);
      if (!existing) throw new ApiError(404, "Review not found.");
      const status = oneOf(payload.status ?? existing.status, ["pending", "published", "hidden"] as const, "Status");
      run(
        `UPDATE reviews SET status = ?, admin_reply = ?, verified = ?,
          published_at = CASE WHEN ? = 'published' AND published_at IS NULL THEN ? ELSE published_at END
         WHERE id = ?`,
        status,
        text(payload.adminReply ?? existing.admin_reply, { max: 500 }) || null,
        boolean(payload.verified ?? existing.verified) ? 1 : 0,
        status,
        now(),
        id,
      );
      audit(String(existing.customer_name), { status });
      return ok({ updated: true });
    }
    case "review.delete": {
      const id = text(payload.id, { label: "Review", required: true, max: 40 });
      run("DELETE FROM reviews WHERE id = ?", id);
      audit(id, { deleted: true });
      return ok({ deleted: true });
    }

    /* ----------------------------------------------------------- messages */
    case "message.update": {
      const id = text(payload.id, { label: "Message", required: true, max: 40 });
      const existing = get<Record<string, unknown>>("SELECT * FROM messages WHERE id = ?", id);
      if (!existing) throw new ApiError(404, "Message not found.");
      run(
        `UPDATE messages SET read_at = COALESCE(read_at, ?), reply_body = ?, replied_at = ?, status = ?
         WHERE id = ?`,
        now(),
        text(payload.replyBody ?? existing.reply_body, { max: 2000 }) || null,
        payload.replyBody ? now() : (existing.replied_at as number | null),
        payload.replyBody ? "replied" : "read",
        id,
      );
      audit(String(existing.subject), { replied: Boolean(payload.replyBody) });
      return ok({ updated: true });
    }
    case "message.read": {
      const id = text(payload.id, { label: "Message", required: true, max: 40 });
      run("UPDATE messages SET read_at = COALESCE(read_at, ?) WHERE id = ?", now(), id);
      return ok({ updated: true });
    }
    case "message.delete": {
      const id = text(payload.id, { label: "Message", required: true, max: 40 });
      run("DELETE FROM messages WHERE id = ?", id);
      audit(id, { deleted: true });
      return ok({ deleted: true });
    }

    /* --------------------------------------------------------- bug reports */
    case "bug.update": {
      const id = text(payload.id, { label: "Report", required: true, max: 40 });
      const existing = get<Record<string, unknown>>("SELECT * FROM bug_reports WHERE id = ?", id);
      if (!existing) throw new ApiError(404, "Report not found.");
      const status = oneOf(payload.status ?? existing.status, ["open", "investigating", "resolved", "wontfix"] as const, "Status");
      run(
        `UPDATE bug_reports SET status = ?, severity = ?, admin_notes = ?,
          resolved_at = CASE WHEN ? = 'resolved' THEN ? ELSE resolved_at END WHERE id = ?`,
        status,
        oneOf(payload.severity ?? existing.severity, ["low", "normal", "high"] as const, "Severity"),
        text(payload.adminNotes ?? existing.admin_notes, { max: 2000 }) || null,
        status,
        now(),
        id,
      );
      audit(String(existing.ref), { status });
      return ok({ updated: true });
    }

    /* -------------------------------------------------------------- content */
    case "content.update": {
      const values = payload.values as Record<string, unknown> | undefined;
      if (!values || typeof values !== "object") throw new ApiError(400, "Nothing to save.");
      const allowed = [
        "brand_name", "tagline", "hero_badge", "hero_title", "hero_subtitle", "support_email", "support_phone",
        "facebook_url", "messenger_url", "gcash_name", "gcash_number", "maya_name", "maya_number", "delivery_note",
        "payment_note", "hours", "announcement_bar", "trust_note", "refund_policy_summary",
      ];
      for (const [key, value] of Object.entries(values)) {
        if (!allowed.includes(key)) continue;
        setContent(key, String(value ?? "").slice(0, 1200));
      }
      if (values.announcement_active !== undefined) {
        setContent("announcement_active", boolean(values.announcement_active) ? "true" : "false");
      }
      audit("site content", { keys: Object.keys(values).length });
      return ok({ saved: true });
    }

    /* -------------------------------------------------------- notifications */
    case "notification.read": {
      const ids = Array.isArray(payload.ids) ? (payload.ids as string[]).map(String) : undefined;
      markNotificationsRead(ids);
      return ok({ read: true });
    }

    /* ------------------------------------------------------------ settings */
    case "settings.password": {
      const current = String(payload.currentPassword ?? "");
      const next = String(payload.newPassword ?? "");
      if (!verifyPassword(current, session.admin.password_hash)) throw new ApiError(403, "Your current password is incorrect.");
      if (next.length < 10) throw new ApiError(400, "New password must be at least 10 characters.");
      if (!/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) throw new ApiError(400, "Use a mix of letters and numbers.");
      run("UPDATE admins SET password_hash = ? WHERE id = ?", hashPassword(next), session.admin.id);
      clearFailedLogins(session.admin.id);
      revokeAllSessions(session.admin.id, session.sessionId);
      audit("password", { changed: true });
      createNotification({ kind: "system", title: "Admin password changed", body: "All other sessions were signed out.", link: "/admin/security" });
      return ok({ updated: true });
    }
    case "settings.2fa.start": {
      const secret = generateTotpSecret();
      run("UPDATE admins SET totp_secret = ?, totp_enabled = 0 WHERE id = ?", secret, session.admin.id);
      const uri = otpauthUri(secret, session.admin.email);
      const qr = await QRCode.toDataURL(uri, { margin: 1, width: 260, color: { dark: "#0a1024", light: "#ffffff" } });
      return ok({ secret, uri, qr });
    }
    case "settings.2fa.enable": {
      const admin = get<{ totp_secret: string | null }>("SELECT totp_secret FROM admins WHERE id = ?", session.admin.id);
      if (!admin?.totp_secret) throw new ApiError(400, "Start the setup again to generate a new secret.");
      const code = String(payload.code ?? "").replace(/\D/g, "");
      if (!verifyTotp(admin.totp_secret, code)) throw new ApiError(400, "That code did not match. Check your authenticator app and try again.");
      const recovery = generateRecoveryCodes();
      run(
        "UPDATE admins SET totp_enabled = 1, recovery_codes = ? WHERE id = ?",
        hashRecoveryCodes(recovery),
        session.admin.id,
      );
      audit("2fa", { enabled: true });
      return ok({ enabled: true, recoveryCodes: recovery });
    }
    case "settings.2fa.disable": {
      const password = String(payload.password ?? "");
      if (!verifyPassword(password, session.admin.password_hash)) throw new ApiError(403, "Password incorrect.");
      run("UPDATE admins SET totp_enabled = 0, totp_secret = NULL, recovery_codes = NULL WHERE id = ?", session.admin.id);
      audit("2fa", { enabled: false });
      return ok({ disabled: true });
    }
    case "settings.sessions": {
      const op = oneOf(payload.op ?? "revoke", ["revoke", "revokeAll"] as const, "Operation");
      if (op === "revokeAll") {
        revokeAllSessions(session.admin.id);
        audit("sessions", { revoked: "all" });
        return ok({ signedOut: true });
      }
      const sessionId = text(payload.sessionId, { label: "Session", required: true, max: 60 });
      revokeSession(sessionId);
      audit("sessions", { revoked: sessionId });
      return ok({ revoked: true, sessions: listSessions(session.admin.id) });
    }
    case "settings.device.revoke": {
      const deviceId = text(payload.deviceId, { label: "Device", required: true, max: 80 });
      run("UPDATE devices SET revoked_at = ? WHERE id = ?", now(), deviceId);
      run("UPDATE sessions SET revoked_at = ? WHERE device_id = ? AND revoked_at IS NULL", now(), deviceId);
      audit("device", { revoked: deviceId });
      return ok({ revoked: true });
    }

    /* -------------------------------------------------------------- backup */
    case "backup.create": {
      const tables = [
        "products", "orders", "order_events", "messages", "reviews", "announcements", "bug_reports",
        "notifications", "activity_logs", "error_logs", "content", "files",
      ];
      const dump: Record<string, unknown> = { generatedAt: new Date().toISOString(), version: 1 };
      for (const table of tables) dump[table] = all(`SELECT * FROM ${table}`);
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const fileName = `hatsuki-backup-${stamp}.json`;
      fs.writeFileSync(path.join(backupDir(), fileName), JSON.stringify(dump, null, 2));
      audit(fileName, { created: true });
      return ok({ fileName, sizeBytes: JSON.stringify(dump).length });
    }

    /* ------------------------------------------------------- housekeeping */
    case "sample.purge": {
      const result = run("DELETE FROM reviews WHERE order_ref = 'SAMPLE'");
      audit("sample reviews", { deleted: result.changes });
      return ok({ deleted: result.changes });
    }
    case "error.resolve": {
      const id = text(payload.id, { label: "Error", required: true, max: 40 });
      run("UPDATE error_logs SET resolved = 1 WHERE id = ?", id);
      return ok({ resolved: true });
    }
    case "errors.clear": {
      run("DELETE FROM error_logs WHERE resolved = 1 OR created_at < ?", now() - 14 * 86_400_000);
      audit("error logs", { cleared: true });
      return ok({ cleared: true });
    }
    default:
      throw new ApiError(400, `Unknown action: ${action}`);
  }
});

export const GET = handler(async (req: Request) => {
  requireRequestAdmin(req);
  return ok({ actions: "POST only" });
});

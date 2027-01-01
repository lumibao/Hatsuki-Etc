/**
 * Optional sample data for testing the dashboard workflow.
 *
 *   node scripts/sample-orders.mjs --add     (adds clearly labelled sample rows)
 *   node scripts/sample-orders.mjs --clear   (removes every sample row)
 *
 * Sample rows use the prefix "Sample —" in the customer name and idempotent
 * references (HTK-2027-SAMP01..03) so they are easy to spot and remove.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require_ = createRequire(import.meta.url);
const { DatabaseSync } = require_("node:sqlite");

const configured = process.env.HATSUKI_DATA_DIR || "./data";
const dataDir = path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
const dbFile = path.join(dataDir, "hatsuki.db");
if (!fs.existsSync(dbFile)) {
  console.error(`[samples] database not found at ${dbFile} — start the app once first.`);
  process.exit(1);
}
const db = new DatabaseSync(dbFile);
const now = Date.now();
const id = (prefix) => `${prefix}${Math.random().toString(36).slice(2, 14)}`;

function clear() {
  const refs = ["HTK-2027-SAMP01", "HTK-2027-SAMP02", "HTK-2027-SAMP03"];
  for (const ref of refs) {
    const row = db.prepare("SELECT id FROM orders WHERE ref = ?").get(ref);
    if (row) {
      db.prepare("DELETE FROM order_events WHERE order_id = ?").run(row.id);
      db.prepare("DELETE FROM files WHERE order_id = ?").run(row.id);
      db.prepare("DELETE FROM orders WHERE id = ?").run(row.id);
    }
  }
  db.prepare("DELETE FROM messages WHERE name LIKE 'Sample —%'").run();
  db.prepare("DELETE FROM bug_reports WHERE contact = 'sample@hatsuki.store'").run();
  db.prepare("DELETE FROM reviews WHERE order_ref = 'SAMPLE'").run();
  console.log("[samples] cleared");
}

function add() {
  clear();
  const products = db.prepare("SELECT * FROM products WHERE active = 1 ORDER BY robux ASC LIMIT 3").all();
  if (!products.length) {
    console.error("[samples] no products found — start the app once so the catalogue seeds.");
    process.exit(1);
  }
  const plans = [
    { ref: "HTK-2027-SAMP01", status: "payment_verification", product: products[2], name: "Sample — New Customer", user: "sample_player_01", method: "gcash", hoursAgo: 0.3 },
    { ref: "HTK-2027-SAMP02", status: "pending_payment", product: products[0], name: "Sample — Awaiting Payment", user: "sample_player_02", method: "maya", hoursAgo: 1.2 },
    { ref: "HTK-2027-SAMP03", status: "completed", product: products[1], name: "Sample — Delivered Order", user: "sample_player_03", method: "gcash", hoursAgo: 26 },
  ];

  for (const plan of plans) {
    const orderId = id("ord_");
    const created = now - plan.hoursAgo * 3_600_000;
    db.prepare(
      `INSERT INTO orders (id, ref, customer_name, roblox_username, email, phone, product_id, product_name, robux,
        quantity, amount, payment_method, payment_ref, payer_name, notes, status, delivered_code, delivered_at,
        completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      orderId,
      plan.ref,
      plan.name,
      plan.user,
      `sample+${plan.ref.slice(-6).toLowerCase()}@hatsuki.store`,
      "0917 000 0000",
      plan.product.id,
      plan.product.name,
      plan.product.robux,
      plan.product.price,
      plan.method,
      plan.status === "pending_payment" ? null : "SAMPLE-REF-0001",
      plan.status === "pending_payment" ? null : "Sample Payer",
      "Sample row created by scripts/sample-orders.mjs — safe to delete.",
      plan.status,
      plan.status === "completed" ? "SAMPLE-CODE-4F7K-92QX" : null,
      plan.status === "completed" ? created + 600_000 : null,
      plan.status === "completed" ? created + 600_000 : null,
      created,
      created,
    );
    const events = [
      { status: "pending_payment", note: "Order submitted by customer.", actor: "customer", at: created },
    ];
    if (plan.status !== "pending_payment") {
      events.push({ status: "payment_verification", note: "Payment proof submitted (sample).", actor: "customer", at: created + 120_000 });
    }
    if (plan.status === "completed") {
      events.push({ status: "processing", note: "GCash transfer matched (sample).", actor: "owner", at: created + 240_000 });
      events.push({ status: "completed", note: "Code delivered (sample).", actor: "owner", at: created + 600_000 });
    }
    for (const event of events) {
      db.prepare(
        "INSERT INTO order_events (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      ).run(id("evt_"), orderId, event.status, event.note, event.actor, event.at);
    }
  }

  db.prepare(
    `INSERT INTO messages (id, name, email, subject, body, order_ref, created_at)
     VALUES (?, 'Sample — Chatty Customer', 'sample@hatsuki.store', 'Question about GCash payment',
      'Hi! I sent the payment a few minutes ago using GCash. Do I need to wait for the code here or will it be emailed?',
      'HTK-2027-SAMP01', ?)`,
  ).run(id("msg_"), now - 3_600_000);

  db.prepare(
    `INSERT INTO bug_reports (id, ref, description, page, device_type, contact, severity, status, created_at)
     VALUES (?, 'BUG-SAMPLE', 'Sample report: the order button scrolled to the top on my Android phone instead of opening checkout.',
      '/products', 'android', 'sample@hatsuki.store', 'normal', 'open', ?)`,
  ).run(id("bug_"), now - 5_400_000);

  db.prepare(
    `INSERT INTO reviews (id, customer_name, rating, body, product_name, order_ref, verified, status, created_at, published_at)
     VALUES (?, 'Sample — Verified Buyer', 5, 'Sample review: ordered 800 Robux and the code arrived in about three minutes. Easy to track from my phone.',
      '800 Robux', 'SAMPLE', 1, 'published', ?, ?)`,
  ).run(id("rev_"), now - 86_400_000, now - 86_400_000);

  db.prepare(
    `INSERT INTO notifications (id, kind, title, body, link, created_at)
     VALUES (?, 'order', 'Sample data loaded', 'Three sample orders were created so you can walk through the workflow. Remove them with: npm run samples -- --clear', '/admin/orders', ?)`,
  ).run(id("ntf_"), now);

  console.log("[samples] added 3 orders, 1 message, 1 report, 1 review");
  console.log("[samples] sample order with a payment to verify: HTK-2027-SAMP01");
}

if (process.argv.includes("--clear")) clear();
else add();
db.close();

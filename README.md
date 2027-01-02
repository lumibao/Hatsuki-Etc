# HATSUKI – Instant Codes

A complete, production-shaped e-commerce system for a Philippine digital gaming store that sells **Roblox Robux** via instant codes. It includes the customer storefront, a private mobile-first administrator dashboard, a real database-backed order workflow, payment verification, customer support + bug reporting, real-time admin notifications, and an isolated demo mode.

Built with Next.js 15 (App Router), React 19, TypeScript and SQLite (Node's built-in `node:sqlite` engine — no native builds, no external services required to run).

---

## 1. Live URLs (this environment)

| Purpose | URL |
| --- | --- |
| Customer storefront | `/` |
| Customer demo mode (no admin access, sample data) | `/demo` |
| Private admin dashboard | `/admin` |
| Admin sign-in | `/admin/login` |
| Health / uptime endpoint | `/api/health` |

> The preview server is started with `npm run dev` inside this workspace. In your own hosting it becomes `https://your-domain.com`, `https://your-domain.com/demo`, `https://your-domain.com/admin`.

### Email roles (as requested)

| Role | Address | Where it lives |
| --- | --- | --- |
| Owner login (you, personal) | **jhonmarklumibao47@gmail.com** | database — used at `/admin/login` |
| Support inbox (customers + all admin alerts + your cloud-services account) | **afkguy65@gmail.com** | `content.support_email` (editable in Admin → Website content) and `ADMIN_ALERT_EMAIL` in `.env.local` |

Order, payment-proof, message, review, refund and problem-report alerts are addressed to `afkguy65@gmail.com`. Email delivery starts working the moment you add an SMTP relay (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`); until then every alert still arrives instantly in the dashboard notification centre.

### Administrator account created for you

```
Login email: jhonmarklumibao47@gmail.com
Password:    HatsukiOwner2027
```

**Change the password immediately** — Admin → Security → Change password (this also signs out every other device), then enable two-factor authentication on the same page. The login email can be changed there too by recreating the owner account in a fresh deployment if you ever need a different one.

There is also one **test order** in the database (`HTK-2027-5EHC5B`, customer “Maria Santos”, ₱650, 800 Robux) plus a test message, review and problem report, created while verifying the workflow end to end. Delete or ignore them before launch (Admin → Orders → open → Cancel → Delete).

---

## 2. Quick start

```bash
npm install
cp .env.example .env.local     # then edit the values
npm run dev                    # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

The database, uploaded files and backups are created automatically in `./data` (override with `HATSUKI_DATA_DIR`). Nothing else needs to be installed — no Docker, no Postgres, no cloud account, no API keys.

---

## 3. What the customer can do

- Browse the Robux catalogue (6 packages, prices editable from the dashboard) with search and sorting.
- See the full price list with per-100-Robux rates and compare-at prices.
- Place an order: package, quantity, Roblox username, name, email, optional mobile, GCash/Maya selection, notes, terms acceptance → **instant order reference** (`HTK-2027-XXXXX`).
- Read the payment instructions on the order page, then **submit proof of payment** (receipt screenshot upload + GCash/Maya reference number + sender name).
- Track the order any time with only the reference number (`/track`) — the order page auto-refreshes every 25 s.
- See the delivered code only after the owner marks the order completed.
- Request a refund on a paid order, leave a review (moderated, auto-verified against completed orders), read announcements and FAQs, contact support, and use **“Report a Problem”** from any page with an optional screenshot.
- Full legal pages: Terms of Service, Privacy Policy (PH Data Privacy Act), Refund Policy.

## 4. What the administrator can do (mobile-first)

| Area | Capabilities |
| --- | --- |
| Overview | Total / pending / completed / cancelled / refunded orders, confirmed & gross revenue, today’s activity, 7-day revenue chart, unread messages, pending reviews, open reports, 24h uptime + client-error count |
| Orders | Filter by status, search by ref/name/email/username, full order detail: customer details, payment reference, proof previews, timeline, internal notes, customer-view link, email shortcut |
| Payment verification | Dedicated queue with the uploaded receipt rendered inline, amount / sender / reference checks, one-tap “Verify payment & process”, “Proof does not match” (returns to Pending Payment with a note), cancel |
| Order management | State machine: Pending Payment → Payment Verification → Processing → Completed; Cancelled, Refund Requested, Refunded. Completion requires a delivery code/note. Every transition is logged and notified. Nothing is auto-completed. |
| Messages | Inbox with unread filter, read state, saved replies, mail-app shortcut, delete |
| Reviews | Moderate (publish/hide), reply publicly, toggle verified badge, attach an **owner transaction proof** image that appears on the storefront, add reviews received elsewhere, delete the shipped sample reviews in one tap |
| Products & prices | Create / edit / delete packages, change Robux amounts and prices, hide from store, feature on home, sort order, badges, delivery estimates |
| Announcements | Publish / unpublish / pin / edit, five categories |
| Website content | Hero copy, brand, GCash + Maya account name/number, support email/phone, Messenger/Facebook links, delivery note, payment safety note, support hours, announcement bar on/off and text, trust and refund summaries — all without touching code |
| Problem reports | Customer bug reports with page, device, severity, screenshot, contact; statuses open/investigating/resolved/wontfix + internal notes |
| Health & errors | Uptime %, average latency, health-check history, client/server error log with message, URL and stack; run a check on demand; clear resolved logs |
| Activity log | Every login, failed login, status change, price edit, upload, backup, session revoke |
| Security | Password change (revokes other sessions), TOTP two-factor with QR + one-time recovery codes, active session list with per-session revoke and “sign out everywhere”, registered devices |
| Settings & tools | JSON backups (create + download), PWA install, links to storefront/demo/health, sample-data purge |

## 5. Real-time admin notifications

- **Server-Sent Events** (`/api/admin/stream`) push new orders, payment proofs, messages, reviews, refund requests and problem reports into the dashboard instantly.
- Bell counter, toast, optional OS notification (browser permission), automatic data refresh.
- Every event is also persisted in the notification table and the activity log, so nothing is lost if the dashboard is closed.
- Optional email alerts via any SMTP relay (`SMTP_*` + `ADMIN_ALERT_EMAIL` in `.env`). Left blank, alerts stay in the dashboard.

## 6. Demo mode

`/demo` (and any sub-path such as `/demo/products`, `/demo/order/800-robux`, `/demo/track`) runs the **identical** storefront components with a browser-local adapter:

- Sample catalogue, sample reviews and announcements.
- Orders get `DEMO-2027-XXXXX` references and live only in `localStorage`.
- No API request is made: nothing reaches the database, no message or report is sent, no payment is processed.
- A “Demo simulator” on the demo receipt page walks an order through Payment Verification → Processing → Completed so you can review the customer experience.
- No admin link, cookie or session exists in demo mode, and `/admin` remains protected independently.
- A banner (and a reset button) makes the demo state obvious at all times.

## 7. Order lifecycle (authoritative)

```
pending_payment ──(customer uploads proof)──▶ payment_verification
      │                                              │
      │(owner cancels)                               ├─(owner verifies)──▶ processing ──(owner delivers)──▶ completed
      ▼                                              │                          │                              │
   cancelled ◀───────────────────────────────────────┘                          │                              │
                                                                                └─(refund)─▶ refund_requested ◀┘
                                                                                                │
                                                                                                ▼
                                                                                            refunded
```

Enforced server-side in `src/lib/transitions.ts`; invalid jumps are rejected with a clear message (for example `Payment Verification → Completed` is refused until the payment is verified).

## 8. Architecture

```
src/
  app/
    (site)/…                storefront routes (SSR, force-dynamic)
    demo/[[...path]]/…      demo router — same components, local adapter
    admin/(auth)/login      admin sign-in + first-run setup
    admin/(panel)/…         protected dashboard (session re-validated per request)
    api/public/…            orders, proof upload, refunds, messages, reviews, bugs, error beacon
    api/admin/…             status, setup, login, logout, rpc, stream (SSE), files, upload, backup
    api/health              uptime endpoint for monitors
  components/
    site/                   storefront shell, store context, adapters, sections, pages
    admin/                  dashboard shell (SSE, PWA), clients per module
    ui/                     modal, toast, icons
  lib/
    db.ts                   schema + queries (node:sqlite, WAL)
    auth.ts                 bcrypt, sessions, TOTP, devices, lockouts
    orders.ts               order CRUD + state machine + notifications
    transitions.ts          shared state machine (client-safe)
    files.ts                validated uploads (magic-byte sniffing, 5 MB cap)
    notify.ts, logging.ts   SSE bus, notifications, audit + error logs
    api.ts                  error envelope, origin check, rate limiting
    brand.ts                brand defaults, catalogue seed, FAQ, sample reviews
middleware.ts               edge gate for /admin
public/                     brand assets, icons, manifests, service worker, offline page
supabase/schema.sql         Postgres mirror of the schema
scripts/                    asset generation, CLI backup
```

**Data model:** admins, sessions, devices, products, orders, order_events, files, messages, reviews, announcements, content, bug_reports, error_logs, health_checks, activity_logs, notifications, rate_limits.

## 9. Security

- **Server-side authorisation only.** Every admin API re-validates the session token (SHA-256 hashed in the database) on each request. Middleware is an extra layer, never the control. Admin URLs are never treated as secrets.
- **Passwords** hashed with bcrypt (cost 12); 10+ character policy; per-account lockout after 5 failed attempts (15 min) plus per-IP throttling on sign-in.
- **Two-factor authentication** (TOTP, RFC 6238) with QR enrolment and hashed one-time recovery codes.
- **Sessions**: HTTP-only, SameSite=Lax cookies (`Secure` in production), 7 days by default, revocable individually or globally; new-device sign-ins generate an alert.
- **CSRF**: all mutations require a same-origin request; cookies are never sent cross-site.
- **Rate limiting** (persisted in SQLite): orders, payment proofs, refunds, messages, reviews, bug reports, error beacons, admin actions.
- **Uploads**: type allow-list + magic-byte verification, 5 MB cap, randomised filenames stored outside `public/`, served only through an authenticated route. Public proofs (owner-approved) are served through a separate read-only route.
- **Input validation** on every field (length, format, enum, numeric bounds, PH mobile, Roblox username rules).
- **Privacy**: payment proofs are never public unless the owner explicitly attaches one to a review; customer IPs/user agents are stored for abuse prevention only; public order lookup exposes only that order’s data.
- **Hardening headers**: CSP, X-Frame-Options, nosniff, referrer policy, permissions policy, no-store on API/admin.
- **No secrets in the client** — every credential lives in server env vars; the storefront bundle contains no keys.

## 10. Configuration (`.env.local`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical URL for metadata, sitemap, email links |
| `HATSUKI_DATA_DIR` | no | Where SQLite + uploads + backups live (default `./data`). Use an absolute path on a persistent volume. |
| `ADMIN_SETUP_TOKEN` | recommended in production | Extra guard for first-run admin creation |
| `SESSION_TTL_DAYS` | no | Session lifetime (default 7) |
| `COOKIE_SECURE` | no | Force `Secure` cookies (`true`/`false`); defaults to production = secure |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `ADMIN_ALERT_EMAIL` | no | Optional email alerts |

## 11. Backup & recovery

- Dashboard: Admin → Settings → **Create backup now** → download the JSON snapshot (products, orders, events, messages, reviews, announcements, reports, notifications, logs, content, file index).
- CLI/cron: `npm run backup` → writes `data/backups/hatsuki-backup-*.json` and a copy of the SQLite database.
- Full recovery: restore `data/hatsuki.db` and the `data/uploads/` folder from your backup target (plus the JSON for portability). See `docs/DEPLOYMENT.md`.

## 12. Testing checklist

1. `/` → catalogue renders, prices match the price list, buttons navigate.
2. Place an order on `/order/800-robux` → you receive `HTK-…`; the order page shows payment instructions.
3. Upload a receipt (`/receipt/<ref>`) → status becomes **Payment Verification**; the admin bell increments live.
4. `/admin` → Payments → verify → **Processing**; open the order → deliver with a code → **Completed**.
5. Customer `/track` shows Completed and the code appears on the receipt page.
6. `/admin/reports` → the “Report a Problem” submission is there with its screenshot.
7. `/demo` → place a demo order, upload proof, use the simulator, confirm nothing appears in `/admin`.
8. `/admin/settings` → create a backup; `/api/health` returns `status: ok`.
9. Sign out → `/admin` redirects to sign-in; `/admin/login` with a wrong password is rate-limited.

## 13. What still needs your input

1. **Real store details** — GCash/Maya account name + number, support email, mobile number, Facebook/Messenger links, support hours (Admin → Website content). Placeholders ship as `0917 000 0000` / `support@hatsuki.store` and must be replaced before taking real money.
2. **Change the admin password** and enable 2FA (Admin → Security).
3. **Replace the sample reviews** with real ones (Admin → Reviews → Remove sample reviews).
4. **Hosting** — choose a host with a persistent disk (Railway, Render, Fly.io, or a VPS; Docker config included). Serverless platforms such as Vercel need the Supabase/Postgres variant for orders and uploads to persist.
5. **Supabase** (optional) — not configured: it needs your project URL + service key. `supabase/schema.sql` and `docs/DEPLOYMENT.md#supabase` give the exact steps; do not paste keys into chat.
6. **Email alerts** (optional) — an SMTP relay (Resend, Brevo, Gmail app password).
7. **Domain** — then set `NEXT_PUBLIC_SITE_URL` and re-deploy.

See `docs/ADMIN-GUIDE.md` for phone workflows and `docs/DEPLOYMENT.md` for hosting steps.

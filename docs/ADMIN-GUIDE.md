# HATSUKI Admin — phone operating guide

Everything below is designed for one hand on an Android phone. All buttons are full-width and thumb-sized; the bottom bar switches between Overview, Orders, Verify, Inbox and Reports.

## 1. First-time setup (5 minutes)

1. Open `https://your-domain.com/admin` in Chrome.
2. Tap **Create your owner account** (only appears when no administrator exists). Use the email you want for notifications and a password you do not use anywhere else (10+ characters, letters + numbers).
3. Go to **Security**:
   - **Enable 2FA** → Generate QR code → scan with Google Authenticator → type the 6 digits → **Confirm & enable**.
   - Write the 8 recovery codes on paper. Each works once.
4. Go to **Settings** → **Install now** (or Chrome ⋮ → *Add to Home screen*). The dashboard now opens full-screen like an app.
5. Go to **Website content** and replace every placeholder: GCash/Maya account name + number, mobile number, Messenger/Facebook links, hours.
   - **Support address** is `afkguy65@gmail.com` (your store operations inbox — customers see it on the contact page, footer and announcement bar).
   - **Owner login** is `jhonmarklumibao47@gmail.com` (your personal account for this dashboard). Change one without touching the other.

## 2. Daily workflow

### A new order arrives

- Your phone buzzes / the bell shows a red count.
- **Overview → Latest orders** (or **Orders**) → tap the order.
- You see: customer name, Roblox username, package, amount, payment method, notes.

### Verify the payment

1. Open your GCash or Maya app.
2. Compare **amount**, **sender name** and **reference number** with what the customer submitted.
3. In the dashboard: **Verify** tab → the receipt screenshot is shown inline.
   - Matches → **Verify payment & process** → order becomes *Processing*, customer is notified on their order page.
   - Does not match → **Proof does not match** (write a short note) → order returns to *Pending Payment* so the customer can fix it.

### Deliver

1. Open the order → **Deliver & mark completed**.
2. Paste the code or a delivery note in *Delivered code* (the customer sees exactly this text).
3. Add a timeline note if useful → **Confirm**.
4. The customer’s order page now shows **Completed** + the code. Nothing is marked completed without this step.

### Refunds

- Customer taps **Request a refund** on their order → you get a notification.
- Review the reason → **Mark refunded** (enter the amount) after you actually send the money back, or **Deliver & mark completed** if the issue was resolved instead.

### Messages, reviews, problem reports

- **Inbox** → tap a message → reply text is saved to the dashboard; *Open in mail app* prefills an email for you to send.
- **Reviews** → Publish / Hide, reply publicly, or attach a **transaction proof** screenshot (redact names first — it becomes visible to customers).
- **Reports** → bug reports with page, device and screenshot; set *investigating / resolved* and keep notes so you remember the fix.

## 3. Managing the shop

| Task | Where |
| --- | --- |
| Change a Robux price | Products & prices → Edit → Price (₱) → Save |
| Add a package | Products & prices → Add package |
| Hide a package without deleting it | Products & prices → Hide from store |
| Feature a package on the home page | Products & prices → Feature on home |
| Change GCash/Maya numbers | Website content → Payment accounts |
| Edit the hero headline | Website content → Brand & hero |
| Turn off the scrolling announcement bar | Website content → Announcement bar |
| Post a store update | Announcements → New announcement |
| Remove the placeholder reviews | Reviews → Remove sample reviews |
| Check uptime / errors | Health & errors |
| Who changed what | Activity log |
| Backup before a big change | Settings → Create backup now → Download |

## 4. Security habits

- Never share your admin password or 2FA code. HATSUKI support never asks customers for GCash PINs, OTPs or Roblox passwords — and neither should you.
- If you lose your phone: sign in on another device → **Security → Sign out everywhere** and disable/reset 2FA.
- If a login you do not recognise appears in Activity log, change the password immediately (this revokes all sessions).
- Keep recovery codes offline. Without them and without your phone, you must re-create the owner account in the database.

## 5. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Bell does not update live | Pull down to refresh; check the *Live* badge in the header (green = stream connected). Corporate Wi-Fi/proxies can block SSE; use mobile data once to confirm. |
| “Too many attempts” at login | Wait 15 minutes (per-account lockout after 5 failures). |
| Upload rejected | Images only (PNG/JPG/WEBP), max 5 MB. Ask the customer to screenshot instead of sending a HEIC file. |
| Customer says code invalid | Check the order timeline, deliver a replacement code, or mark refunded. |
| Need to restore data | See `docs/DEPLOYMENT.md` → Backup & recovery. |

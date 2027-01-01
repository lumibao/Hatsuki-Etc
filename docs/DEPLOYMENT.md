# Deployment guide

HATSUKI stores orders and uploads on disk (SQLite + `data/uploads`). That means it needs **a host with a persistent volume and a single long-running Node process**. Pick one of the options below.

---

## Option A — Railway (fastest, ~10 minutes)

1. Push this repository to GitHub (already done for this workspace branch).
2. In Railway: **New project → Deploy from GitHub repo**.
3. Add a **Volume** mounted at `/data`.
4. Environment variables:

```
NEXT_PUBLIC_SITE_URL=https://your-app.up.railway.app
HATSUKI_DATA_DIR=/data
ADMIN_SETUP_TOKEN=<a long random string you choose>
NODE_ENV=production
```

5. Settings → Build: `npm ci && npm run build`, Start: `npm run start`.
6. Open `https://your-app.up.railway.app/admin/login`, click **Create your owner account**, paste the same `ADMIN_SETUP_TOKEN`, choose your email and a strong password.
7. Immediately enable 2FA (Admin → Security) and install the dashboard on your phone (Admin → Settings → Install).

## Option B — Render

1. **New → Web Service** from the repo, runtime Node.
2. Build command `npm ci && npm run build`, start command `npm run start`.
3. Add a **Persistent Disk** mounted at `/var/data`, then set `HATSUKI_DATA_DIR=/var/data`.
4. Add the same env vars as above. Health check path: `/api/health`.

## Option C — Docker on a VPS (most control)

```bash
git clone <your-repo> hatsuki && cd hatsuki
cp .env.example .env
# edit .env: NEXT_PUBLIC_SITE_URL, ADMIN_SETUP_TOKEN, COOKIE_SECURE=true
docker compose up -d --build
```

`docker-compose.yml` mounts `./data` for the database/uploads/backups, exposes port 3000, and restarts automatically. Put Nginx or Caddy in front for HTTPS:

```nginx
server {
  server_name hatsuki.store www.hatsuki.store;
  client_max_body_size 8m;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_buffering off;   # required for the admin SSE stream
  }
}
```

```bash
sudo certbot --nginx -d hatsuki.store -d www.hatsuki.store
```

> `proxy_buffering off` (or `X-Accel-Buffering: no`) keeps real-time notifications instant behind Nginx. The app already sends that header.

## Option D — Vercel

The storefront works, but **orders and uploads will not persist** because Vercel's filesystem is ephemeral and instances are stateless. Use Vercel only together with a Postgres/Supabase database and object storage, or use Options A–C.

---

## Supabase (optional cloud database)

The app currently runs on SQLite for zero-setup reliability. The schema mirrors what Supabase/Postgres expects (`supabase/schema.sql`). To move to Supabase:

1. Create a project at <https://supabase.com>. Note the **Project URL** and the **service_role key** (server-only, never in client code or chat).
2. In the Supabase SQL editor, run `supabase/schema.sql`. It creates every table, index and Row Level Security policy:
   - `orders`, `messages`, `bug_reports`, `reviews`, `payment_proofs` — anonymous `INSERT` allowed, `SELECT` only for authenticated admins.
   - `products`, `announcements`, `content` — public `SELECT`, admin-only writes.
   - `admins`, `sessions`, `activity_logs`, `error_logs`, `notifications` — no anonymous access at all.
3. Create a **private storage bucket** named `payment-proofs` (no public access) for receipts.
4. Add env vars on your host:

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

5. Rewrite the data-access layer: everything server-side funnels through `src/lib/*.ts` (`db.ts`, `orders.ts`, `site-data.ts`, `notify.ts`). Replace those SQL helpers with Supabase client calls (or `pg` queries against the same SQL). The API routes, UI and security model stay unchanged.
6. Realtime: Supabase Realtime can replace `/api/admin/stream`; the dashboard already consumes a stream abstraction (`event: notification`), so point the `EventSource` at a Supabase channel bridge if you prefer.

I did **not** create a Supabase project on your behalf because it requires your account, project URL and service key. Send those only through your host's environment variables — never in chat.

---

## After deploying

1. `NEXT_PUBLIC_SITE_URL` set to the real domain, then re-deploy (metadata, sitemap and email links use it).
2. Replace the placeholder GCash/Maya numbers and support details in **Admin → Website content**.
3. Change the admin password, enable 2FA, install the PWA.
4. Point an uptime monitor (UptimeRobot free tier) at `https://your-domain.com/api/health` — it records checks that appear in Admin → Health.
5. Schedule `npm run backup` daily (cron) and copy `data/backups/` off the server:

```cron
0 3 * * * cd /srv/hatsuki && /usr/bin/npm run backup >> /var/log/hatsuki-backup.log 2>&1
```

6. Restore test: stop the app, replace `data/hatsuki.db` and `data/uploads/` from a backup, start the app, confirm orders and proofs load.

## Rollback

Keep the previous release folder (`/srv/hatsuki-previous`) or Docker image tag. Because data lives in `data/`, rolling back the code does not touch orders — but always take a backup before deploying a schema-affecting change.

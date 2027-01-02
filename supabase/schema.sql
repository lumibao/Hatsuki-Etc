-- ===========================================================================
-- HATSUKI – Instant Codes: PostgreSQL / Supabase mirror of the SQLite schema
-- Run this in the Supabase SQL editor, then wire the server data layer to it.
-- Row Level Security is enabled so an anon key can never read customer data.
-- ===========================================================================

-- ---------------------------------------------------------------- admin users
create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default 'Store Owner',
  password_hash text not null,
  role text not null default 'owner',
  totp_secret text,
  totp_enabled boolean not null default false,
  recovery_codes jsonb,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references admins(id) on delete cascade,
  token_hash text not null unique,
  device_id text,
  ip text,
  user_agent text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index if not exists idx_sessions_admin on sessions(admin_id);

create table if not exists devices (
  id text primary key,
  admin_id uuid references admins(id) on delete cascade,
  label text,
  user_agent text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  trusted boolean not null default true,
  revoked_at timestamptz
);

-- ------------------------------------------------------------------- catalogue
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  robux int not null,
  price int not null,              -- centavos
  compare_price int,
  description text,
  badge text,
  delivery_time text default '1–5 minutes',
  image text,
  active boolean not null default true,
  featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------- orders
create type order_status as enum (
  'pending_payment','payment_verification','processing','completed','cancelled','refund_requested','refunded'
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  customer_name text not null,
  roblox_username text not null,
  email text not null,
  phone text,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  robux int not null,
  quantity int not null default 1,
  amount int not null,             -- centavos
  payment_method text not null check (payment_method in ('gcash','maya')),
  payment_ref text,
  payer_name text,
  notes text,
  status order_status not null default 'pending_payment',
  admin_notes text,
  delivered_code text,
  delivered_at timestamptz,
  cancelled_reason text,
  refunded_amount int,
  is_demo boolean not null default false,
  ip text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists idx_orders_status on orders(status);
create index if not exists idx_orders_created on orders(created_at desc);
create index if not exists idx_orders_email on orders(email);

create table if not exists order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null,
  note text,
  actor text not null default 'system',
  created_at timestamptz not null default now()
);
create index if not exists idx_order_events_order on order_events(order_id);

-- --------------------------------------------------------------- files/proofs
create table if not exists files (
  id uuid primary key default gen_random_uuid(),
  original_name text not null,
  stored_name text not null,
  mime text not null,
  size int not null,
  purpose text not null default 'payment_proof',
  order_id uuid references orders(id) on delete cascade,
  is_public boolean not null default false,
  uploaded_by text not null default 'customer',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ messages
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  body text not null,
  order_ref text,
  is_demo boolean not null default false,
  status text not null default 'new',
  reply_body text,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- ------------------------------------------------------------------- reviews
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  rating int not null default 5 check (rating between 1 and 5),
  body text not null,
  product_name text,
  order_ref text,
  verified boolean not null default false,
  status text not null default 'pending' check (status in ('pending','published','hidden')),
  proof_file_id uuid references files(id) on delete set null,
  admin_reply text,
  created_at timestamptz not null default now(),
  published_at timestamptz
);

-- ------------------------------------------------------------- announcements
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  kind text not null default 'update',
  pinned boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  published_at timestamptz
);

-- ------------------------------------------------------------- site content
create table if not exists content (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- --------------------------------------------------------------- bug reports
create table if not exists bug_reports (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  description text not null,
  page text,
  device_type text,
  contact text,
  screenshot_file_id uuid references files(id) on delete set null,
  user_agent text,
  severity text not null default 'normal',
  status text not null default 'open',
  admin_notes text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ------------------------------------------------------- logs, health, alerts
create table if not exists error_logs (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  stack text,
  url text,
  user_agent text,
  severity text not null default 'error',
  context jsonb,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists health_checks (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  status text not null,
  latency_ms int,
  detail jsonb,
  created_at timestamptz not null default now()
);

create table if not exists activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  target text,
  meta jsonb,
  ip text,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  count int not null default 0,
  window_start timestamptz not null default now()
);

-- ===========================================================================
-- Row Level Security
-- ===========================================================================
alter table admins          enable row level security;
alter table sessions        enable row level security;
alter table devices         enable row level security;
alter table products        enable row level security;
alter table orders          enable row level security;
alter table order_events    enable row level security;
alter table files           enable row level security;
alter table messages        enable row level security;
alter table reviews         enable row level security;
alter table announcements   enable row level security;
alter table content         enable row level security;
alter table bug_reports     enable row level security;
alter table error_logs      enable row level security;
alter table health_checks   enable row level security;
alter table activity_logs   enable row level security;
alter table notifications   enable row level security;
alter table rate_limits     enable row level security;

-- Public catalogue + published content are readable by anyone
create policy "public read products"      on products      for select using (active = true);
create policy "public read announcements" on announcements for select using (published = true);
create policy "public read content"       on content       for select using (true);
create policy "public read reviews"       on reviews       for select using (status = 'published');

-- Customers may create the rows that an order generates. They can never read
-- other customers' rows: no SELECT policy exists for the anon role.
create policy "anon insert orders"        on orders      for insert with check (true);
create policy "anon insert order_events"  on order_events for insert with check (true);
create policy "anon insert files"         on files       for insert with check (is_public = false);
create policy "anon insert messages"      on messages    for insert with check (true);
create policy "anon insert reviews"       on reviews     for insert with check (status = 'pending');
create policy "anon insert bug_reports"   on bug_reports for insert with check (true);
create policy "anon insert error_logs"    on error_logs  for insert with check (true);
create policy "anon insert health_checks" on health_checks for insert with check (true);

-- Order tracking by reference is done through the server (service role) so that
-- a reference number alone is not a database-wide read capability.

-- Only the service role (server) manages admins, sessions, notifications,
-- activity logs and every UPDATE. No policies are granted to anon/authenticated
-- for those tables, so all writes happen through the trusted server layer.

-- ===========================================================================
-- Storage bucket for payment proofs (run once, then set to private)
-- ===========================================================================
-- insert into storage.buckets (id, name, public) values ('payment-proofs', 'payment-proofs', false)
-- on conflict (id) do nothing;

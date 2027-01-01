create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  timezone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kyc_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_type text not null check (document_type in ('passport','national_id','driving_licence','proof_of_address','other')),
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected')),
  review_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.funding_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  direction text not null check (direction in ('deposit','withdrawal')),
  amount numeric(20,8) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3,8}$'),
  payment_method text not null,
  external_reference text,
  proof_path text,
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected','cancelled')),
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.trading_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_account_id text not null,
  account_type text not null check (account_type in ('live','demo')),
  currency text not null,
  status text not null default 'pending' check (status in ('pending','active','suspended','closed')),
  created_at timestamptz not null default now(),
  unique (provider, provider_account_id)
);

create table public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trading_account_id uuid references public.trading_accounts(id) on delete set null,
  provider text not null,
  provider_trade_id text,
  symbol text not null,
  contract_type text,
  direction text check (direction is null or direction in ('buy','sell','higher','lower')),
  stake numeric(20,8) check (stake is null or stake >= 0),
  currency text,
  entry_price numeric(24,10),
  exit_price numeric(24,10),
  profit_loss numeric(20,8),
  status text not null check (status in ('open','won','lost','sold','cancelled','settled')),
  opened_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_trade_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index kyc_submissions_user_created_idx on public.kyc_submissions(user_id, submitted_at desc);
create index funding_requests_user_created_idx on public.funding_requests(user_id, created_at desc);
create index funding_requests_status_created_idx on public.funding_requests(status, created_at desc);
create index trading_accounts_user_idx on public.trading_accounts(user_id);
create index trades_user_created_idx on public.trades(user_id, created_at desc);
create index trades_account_status_idx on public.trades(trading_account_id, status);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index admin_audit_logs_created_idx on public.admin_audit_logs(created_at desc);

alter table public.profiles enable row level security;
alter table public.kyc_submissions enable row level security;
alter table public.funding_requests enable row level security;
alter table public.trading_accounts enable row level security;
alter table public.trades enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_audit_logs enable row level security;

revoke all on public.profiles, public.kyc_submissions, public.funding_requests,
  public.trading_accounts, public.trades, public.notifications, public.admin_audit_logs
from anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.kyc_submissions to authenticated;
grant select, insert on public.funding_requests to authenticated;
grant select on public.trading_accounts, public.trades to authenticated;
grant select, update on public.notifications to authenticated;

create policy "profiles_select_own" on public.profiles
for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles
for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
for update to authenticated using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);
grant update (display_name, country_code, timezone) on public.profiles to authenticated;

create policy "kyc_select_own" on public.kyc_submissions
for select to authenticated using ((select auth.uid()) = user_id);
create policy "kyc_insert_own" on public.kyc_submissions
for insert to authenticated with check ((select auth.uid()) = user_id);
grant insert (user_id, document_type, storage_path) on public.kyc_submissions to authenticated;

create policy "funding_select_own" on public.funding_requests
for select to authenticated using ((select auth.uid()) = user_id);
create policy "funding_insert_own" on public.funding_requests
for insert to authenticated with check ((select auth.uid()) = user_id);
grant insert (user_id, direction, amount, currency, payment_method, external_reference, proof_path)
on public.funding_requests to authenticated;

create policy "trading_accounts_select_own" on public.trading_accounts
for select to authenticated using ((select auth.uid()) = user_id);
create policy "trades_select_own" on public.trades
for select to authenticated using ((select auth.uid()) = user_id);

create policy "notifications_select_own" on public.notifications
for select to authenticated using ((select auth.uid()) = user_id);
create policy "notifications_update_own" on public.notifications
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
grant update (read_at) on public.notifications to authenticated;

grant all on public.profiles, public.kyc_submissions, public.funding_requests,
  public.trading_accounts, public.trades, public.notifications, public.admin_audit_logs
to service_role;

create table if not exists public.app_state(key text primary key,value jsonb not null,updated_at timestamptz not null default now());
create table if not exists public.deletion_queue(tweet_id text primary key,created_at timestamptz,status text not null default 'pending' check(status in('pending','deleted','failed')),source text not null default 'archive' check(source in('api','archive')),processed_at timestamptz,error text,attempts integer not null default 0);
create index if not exists deletion_queue_status_idx on public.deletion_queue(status);
create table if not exists public.activity_log(id bigint generated always as identity primary key,created_at timestamptz not null default now(),kind text not null,message text not null);
alter table public.app_state enable row level security;alter table public.deletion_queue enable row level security;alter table public.activity_log enable row level security;
-- No public policies: only server routes use the service-role key.
-- ============================================================================
-- LUMI — Dias de Leitura & Temporizador de Sessões
-- ============================================================================

-- 1. DIAS DE LEITURA (marcação diária no calendário + soma anual e sequência)
create table if not exists public.reading_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reading_date date not null,
  minutes_read integer not null default 0 check (minutes_read >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, reading_date)
);

create index if not exists idx_reading_days_user_date
  on public.reading_days(user_id, reading_date desc);

-- 2. SESSÕES DO TEMPORIZADOR DE LEITURA
create table if not exists public.reading_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid references public.books(id) on delete set null,
  reading_date date not null default current_date,
  duration_seconds integer not null check (duration_seconds > 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_reading_sessions_user_date
  on public.reading_sessions(user_id, reading_date desc);

create index if not exists idx_reading_sessions_user_started
  on public.reading_sessions(user_id, started_at desc);

-- 3. RLS & GRANTS
alter table public.reading_days enable row level security;
alter table public.reading_sessions enable row level security;

grant select, insert, update, delete
  on public.reading_days, public.reading_sessions
  to authenticated;

drop policy if exists "reading_days_all_own" on public.reading_days;
create policy "reading_days_all_own" on public.reading_days
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "reading_sessions_all_own" on public.reading_sessions;
create policy "reading_sessions_all_own" on public.reading_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

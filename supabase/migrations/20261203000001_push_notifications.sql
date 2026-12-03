-- ============================================================================
-- LUMI — Notificações Push (Web Push VAPID) & Lembrete Diário de Leitura
-- ============================================================================

-- 1. ASSINATURAS WEB PUSH POR DISPOSITIVO
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index if not exists idx_push_subscriptions_user_id
  on public.push_subscriptions(user_id);

drop trigger if exists trg_push_subscriptions_updated_at on public.push_subscriptions;
create trigger trg_push_subscriptions_updated_at
  before update on public.push_subscriptions
  for each row execute function public.set_updated_at();

-- 2. PREFERÊNCIAS DE LEMBRETE DIÁRIO DE LEITURA
create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  reminder_enabled boolean not null default true,
  reminder_time time not null default '20:00:00',
  timezone text not null default 'America/Sao_Paulo',
  only_if_not_read_today boolean not null default true,
  last_reminded_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notification_preferences_enabled
  on public.notification_preferences(user_id)
  where reminder_enabled = true;

drop trigger if exists trg_notification_preferences_updated_at on public.notification_preferences;
create trigger trg_notification_preferences_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

-- 3. RLS & GRANTS DAS TABELAS PÚBLICAS
alter table public.push_subscriptions enable row level security;
alter table public.notification_preferences enable row level security;

revoke all on public.push_subscriptions, public.notification_preferences from anon;
grant select, insert, update, delete
  on public.push_subscriptions, public.notification_preferences
  to authenticated;

drop policy if exists "push_subscriptions_all_own" on public.push_subscriptions;
create policy "push_subscriptions_all_own" on public.push_subscriptions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "notification_preferences_all_own" on public.notification_preferences;
create policy "notification_preferences_all_own" on public.notification_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 4. SCHEMA PRIVADO PARA SEGREDO DO DISPARADOR AGENDADO
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.dispatch_secrets (
  key text primary key,
  secret_sha256 text not null,
  updated_at timestamptz not null default now()
);

alter table private.dispatch_secrets enable row level security;
revoke all on table private.dispatch_secrets from public, anon, authenticated;

-- 5. RPCs PROTEGIDOS POR SEGREDO SHA-256 PARA O AGENDAMENTO DE LEMBRETES
create or replace function public.get_due_reading_reminders(p_dispatch_secret text)
returns table (
  user_id uuid,
  full_name text,
  local_today date,
  streak_days integer,
  current_book_title text,
  subscription_id uuid,
  endpoint text,
  p256dh text,
  auth text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected_hash text;
  v_provided_hash text;
begin
  if p_dispatch_secret is null or length(p_dispatch_secret) < 16 then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  select ds.secret_sha256
    into v_expected_hash
  from private.dispatch_secrets ds
  where ds.key = 'push_daily_reminder';

  v_provided_hash := encode(
    extensions.digest(convert_to(p_dispatch_secret, 'utf8'), 'sha256'),
    'hex'
  );

  if v_expected_hash is null or v_provided_hash <> v_expected_hash then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  return query
  with prefs as (
    select
      np.user_id,
      p.full_name,
      np.reminder_time,
      np.only_if_not_read_today,
      np.last_reminded_date,
      coalesce(
        (select tz.name from pg_timezone_names tz where tz.name = np.timezone limit 1),
        'America/Sao_Paulo'
      ) as safe_tz
    from public.notification_preferences np
    join public.profiles p on p.id = np.user_id
    where np.reminder_enabled = true
  ),
  evaluated as (
    select
      pr.user_id,
      pr.full_name,
      pr.reminder_time,
      pr.only_if_not_read_today,
      pr.last_reminded_date,
      (now() at time zone pr.safe_tz) as local_now,
      (now() at time zone pr.safe_tz)::date as local_today
    from prefs pr
  ),
  due as (
    select
      ev.user_id,
      ev.full_name,
      ev.local_today
    from evaluated ev
    where ev.local_now >= (ev.local_today + ev.reminder_time)
      and ev.local_now < (ev.local_today + ev.reminder_time + interval '2 hours')
      and ev.last_reminded_date is distinct from ev.local_today
      and (
        ev.only_if_not_read_today = false
        or not exists (
          select 1
          from public.reading_days rd
          where rd.user_id = ev.user_id
            and rd.reading_date = ev.local_today
        )
      )
  )
  select
    d.user_id,
    d.full_name,
    d.local_today,
    coalesce((
      with recent as (
        select
          (d.local_today - 1) - rd.reading_date as diff,
          row_number() over (order by rd.reading_date desc) - 1 as rn
        from public.reading_days rd
        where rd.user_id = d.user_id
          and rd.reading_date <= d.local_today - 1
          and rd.reading_date >= d.local_today - 366
      )
      select count(*)::integer
      from recent
      where diff = rn
    ), 0) as streak_days,
    (
      select b.title
      from public.books b
      where b.user_id = d.user_id
        and b.status = 'reading'
      order by b.updated_at desc
      limit 1
    ) as current_book_title,
    ps.id as subscription_id,
    ps.endpoint,
    ps.p256dh,
    ps.auth
  from due d
  join public.push_subscriptions ps on ps.user_id = d.user_id;
end;
$$;

revoke execute on function public.get_due_reading_reminders(text) from public, authenticated;
grant execute on function public.get_due_reading_reminders(text) to anon, service_role;

create or replace function public.complete_reading_reminder_dispatch(
  p_dispatch_secret text,
  p_reminded_user_ids uuid[],
  p_reminded_dates date[],
  p_expired_endpoints text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected_hash text;
  v_provided_hash text;
begin
  if p_dispatch_secret is null or length(p_dispatch_secret) < 16 then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  select ds.secret_sha256
    into v_expected_hash
  from private.dispatch_secrets ds
  where ds.key = 'push_daily_reminder';

  v_provided_hash := encode(
    extensions.digest(convert_to(p_dispatch_secret, 'utf8'), 'sha256'),
    'hex'
  );

  if v_expected_hash is null or v_provided_hash <> v_expected_hash then
    raise exception 'unauthorized' using errcode = '42501';
  end if;

  if p_reminded_user_ids is not null and array_length(p_reminded_user_ids, 1) > 0 then
    update public.notification_preferences np
    set last_reminded_date = greatest(coalesce(np.last_reminded_date, u.reminded_date), u.reminded_date)
    from unnest(p_reminded_user_ids, p_reminded_dates) as u(uid, reminded_date)
    where np.user_id = u.uid;
  end if;

  if p_expired_endpoints is not null and array_length(p_expired_endpoints, 1) > 0 then
    delete from public.push_subscriptions
    where endpoint = any(p_expired_endpoints);
  end if;
end;
$$;

revoke execute on function public.complete_reading_reminder_dispatch(text, uuid[], date[], text[]) from public, authenticated;
grant execute on function public.complete_reading_reminder_dispatch(text, uuid[], date[], text[]) to anon, service_role;

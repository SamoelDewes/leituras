-- ============================================================================
-- LUMI — Schema Inicial (PostgreSQL 17 / Supabase)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null default 'Angélica Hebertz Dewes',
  avatar_url text,
  preferred_icon text not null default 'wand' check (preferred_icon in ('wand', 'cat')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. AUTHORS
create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_authors_user_id on public.authors(user_id);

-- 3. BOOKS
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid references public.authors(id) on delete set null,
  title text not null,
  cover_url text,
  page_count integer not null default 0 check (page_count >= 0),
  status text not null default 'unread' check (status in ('unread', 'reading', 'read', 'abandoned')),
  rating numeric(2,1) check (rating is null or (rating >= 0.5 and rating <= 5.0)),
  review text,
  finished_at date,
  abandoned_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_books_user_id on public.books(user_id);
create index if not exists idx_books_author_id on public.books(author_id);
create index if not exists idx_books_user_status on public.books(user_id, status);
create index if not exists idx_books_user_finished on public.books(user_id, finished_at);

-- 4. CHALLENGES
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  year integer not null default extract(year from now())::integer,
  title text not null,
  description text,
  completed boolean not null default false,
  book_id uuid references public.books(id) on delete set null,
  sort_order integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_challenges_user_year on public.challenges(user_id, year, sort_order);
create index if not exists idx_challenges_book_id on public.challenges(book_id);

-- 5. TRIGGERS
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_books_updated_at on public.books;
create trigger trg_books_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  derived_username text;
begin
  derived_username := coalesce(
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    lower(derived_username),
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), derived_username)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. RLS & GRANTS
alter table public.profiles enable row level security;
alter table public.authors enable row level security;
alter table public.books enable row level security;
alter table public.challenges enable row level security;

grant select, insert, update, delete on public.profiles, public.authors, public.books, public.challenges to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "authors_all_own" on public.authors;
create policy "authors_all_own" on public.authors
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "books_all_own" on public.books;
create policy "books_all_own" on public.books
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "challenges_all_own" on public.challenges;
create policy "challenges_all_own" on public.challenges
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 7. STORAGE BUCKETS & POLICIES
insert into storage.buckets (id, name, public)
values ('book-covers', 'book-covers', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "book_covers_public_read" on storage.objects;
create policy "book_covers_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'book-covers');

drop policy if exists "book_covers_owner_insert" on storage.objects;
create policy "book_covers_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'book-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "book_covers_owner_update" on storage.objects;
create policy "book_covers_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'book-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'book-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "book_covers_owner_delete" on storage.objects;
create policy "book_covers_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'book-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "avatars_owner_insert" on storage.objects;
create policy "avatars_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "avatars_owner_update" on storage.objects;
create policy "avatars_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'avatars'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "avatars_owner_delete" on storage.objects;
create policy "avatars_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

-- 8. RPC: Estatísticas Anuais de Leitura
create or replace function public.get_yearly_reading_stats(p_year integer)
returns table (
  books_read bigint,
  pages_read bigint,
  average_rating numeric(3,1),
  rated_books bigint,
  challenges_completed bigint,
  challenges_total bigint
)
language sql
security invoker
set search_path = ''
as $$
  with yearly_books as (
    select page_count, rating
    from public.books
    where user_id = (select auth.uid())
      and status = 'read'
      and extract(year from coalesce(finished_at, created_at::date))::integer = p_year
  ),
  yearly_challenges as (
    select completed
    from public.challenges
    where user_id = (select auth.uid())
      and year = p_year
  )
  select
    (select count(*) from yearly_books) as books_read,
    (select coalesce(sum(page_count), 0) from yearly_books) as pages_read,
    (select round(avg(rating)::numeric, 1) from yearly_books where rating is not null) as average_rating,
    (select count(*) from yearly_books where rating is not null) as rated_books,
    (select count(*) from yearly_challenges where completed = true) as challenges_completed,
    (select count(*) from yearly_challenges) as challenges_total;
$$;

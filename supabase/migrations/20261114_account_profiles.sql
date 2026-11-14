-- An account exists only after its authenticated owner can create and read this row.
-- Local workout and profile values are not uploaded by this migration.
create table public.account_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.account_profiles enable row level security;
revoke all on table public.account_profiles from anon, authenticated;
grant select, insert on table public.account_profiles to authenticated;

create policy account_profiles_select_own
  on public.account_profiles for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);

create policy account_profiles_insert_own
  on public.account_profiles for insert to authenticated
  with check ((select auth.uid()) is not null and (select auth.uid()) = user_id);

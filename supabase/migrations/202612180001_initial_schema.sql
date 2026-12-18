-- Supabase schema for TrustVision AI. Contact email is intentionally non-unique;
-- usernames are the unique sign-in identity used by this application.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text not null default '',
  contact_email text not null,
  institution text not null default '',
  role text not null default 'Digital Media Forensics Investigator',
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9._-]{3,24}$')
);

create table if not exists public.analyses (
  user_id uuid not null references auth.users(id) on delete cascade,
  analysis_id uuid not null,
  record jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, analysis_id)
);

create index if not exists analyses_created_at_idx on public.analyses (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.analyses enable row level security;

create policy "Profiles are readable by their owner"
  on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "Profiles are insertable by their owner"
  on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Profiles are editable by their owner"
  on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Analyses are readable by their owner"
  on public.analyses for select to authenticated using ((select auth.uid()) = user_id);
create policy "Analyses are insertable by their owner"
  on public.analyses for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Analyses are editable by their owner"
  on public.analyses for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Analyses are deletable by their owner"
  on public.analyses for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, username, full_name, contact_email, institution, role)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'contact_email', ''),
    coalesce(new.raw_user_meta_data ->> 'institution', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'Digital Media Forensics Investigator')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_user_profile();

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.analyses to authenticated;

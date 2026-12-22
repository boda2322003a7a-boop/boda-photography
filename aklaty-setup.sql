-- أكلتي — run once in Supabase SQL Editor (same project as عدستي)
create table if not exists public.aklaty_profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'طباخ',
  is_admin boolean not null default false,
  created_at timestamptz not null default now());
create unique index if not exists aklaty_profiles_name_unique
  on public.aklaty_profiles(lower(trim(display_name))) where display_name<>'طباخ';
create table if not exists public.aklaty_posts(
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.aklaty_profiles(id) on delete cascade,
  title text not null, body text default '', image_path text,
  meal text default 'غداء', origin text default 'شرقي',
  ingredients text default '', steps text default '',
  created_at timestamptz not null default now());
create table if not exists public.aklaty_likes(
  post_id uuid not null references public.aklaty_posts(id) on delete cascade,
  user_id uuid not null references public.aklaty_profiles(id) on delete cascade,
  primary key(post_id,user_id));
create table if not exists public.aklaty_comments(
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.aklaty_posts(id) on delete cascade,
  author_id uuid not null references public.aklaty_profiles(id) on delete cascade,
  body text not null, created_at timestamptz not null default now());
create table if not exists public.aklaty_follows(
  follower_id uuid not null references public.aklaty_profiles(id) on delete cascade,
  followed_id uuid not null references public.aklaty_profiles(id) on delete cascade,
  primary key(follower_id,followed_id), check(follower_id<>followed_id));
create table if not exists public.aklaty_visits(
  id uuid primary key default gen_random_uuid(),
  day date not null default current_date,
  session text not null, created_at timestamptz not null default now(),
  unique(day,session));
create table if not exists public.aklaty_installs(
  id uuid primary key default gen_random_uuid(),
  session text not null unique, created_at timestamptz not null default now());
alter table public.aklaty_profiles enable row level security;
alter table public.aklaty_posts enable row level security;
alter table public.aklaty_likes enable row level security;
alter table public.aklaty_comments enable row level security;
alter table public.aklaty_follows enable row level security;
alter table public.aklaty_visits enable row level security;
alter table public.aklaty_installs enable row level security;
do $$ declare t text; begin
  foreach t in array array['aklaty_profiles','aklaty_posts','aklaty_likes','aklaty_comments','aklaty_follows'] loop
    execute format('drop policy if exists %I on public.%I', t||'_read', t);
    execute format('create policy %I on public.%I for select using(true)', t||'_read', t);
  end loop;
end $$;
drop policy if exists aklaty_profiles_write on public.aklaty_profiles;
create policy aklaty_profiles_write on public.aklaty_profiles for all
  using(auth.uid()=id) with check(auth.uid()=id and is_admin=(select coalesce((select is_admin from public.aklaty_profiles p where p.id=auth.uid()),false)));
drop policy if exists aklaty_posts_write on public.aklaty_posts;
create policy aklaty_posts_write on public.aklaty_posts for all
  using(auth.uid()=author_id) with check(auth.uid()=author_id);
drop policy if exists aklaty_likes_write on public.aklaty_likes;
create policy aklaty_likes_write on public.aklaty_likes for all
  using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists aklaty_comments_write on public.aklaty_comments;
create policy aklaty_comments_write on public.aklaty_comments for all
  using(auth.uid()=author_id) with check(auth.uid()=author_id);
drop policy if exists aklaty_follows_write on public.aklaty_follows;
create policy aklaty_follows_write on public.aklaty_follows for all
  using(auth.uid()=follower_id) with check(auth.uid()=follower_id);
drop policy if exists aklaty_visits_insert on public.aklaty_visits;
create policy aklaty_visits_insert on public.aklaty_visits for insert with check(true);
drop policy if exists aklaty_visits_admin on public.aklaty_visits;
create policy aklaty_visits_admin on public.aklaty_visits for select
  using(exists(select 1 from public.aklaty_profiles p where p.id=auth.uid() and p.is_admin));
drop policy if exists aklaty_installs_insert on public.aklaty_installs;
create policy aklaty_installs_insert on public.aklaty_installs for insert with check(true);
drop policy if exists aklaty_installs_admin on public.aklaty_installs;
create policy aklaty_installs_admin on public.aklaty_installs for select
  using(exists(select 1 from public.aklaty_profiles p where p.id=auth.uid() and p.is_admin));
grant select on public.aklaty_profiles,public.aklaty_posts,public.aklaty_likes,public.aklaty_comments,public.aklaty_follows to anon,authenticated;
grant insert,update,delete on public.aklaty_profiles,public.aklaty_posts,public.aklaty_likes,public.aklaty_comments,public.aklaty_follows to authenticated;
grant insert on public.aklaty_visits,public.aklaty_installs to anon,authenticated;
grant select on public.aklaty_visits,public.aklaty_installs to authenticated;
insert into storage.buckets(id,name,public) values('aklaty','aklaty',true)
  on conflict(id) do update set public=true;
drop policy if exists aklaty_storage_read on storage.objects;
create policy aklaty_storage_read on storage.objects for select using(bucket_id='aklaty');
drop policy if exists aklaty_storage_write on storage.objects;
create policy aklaty_storage_write on storage.objects for insert to authenticated
  with check(bucket_id='aklaty' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists aklaty_storage_delete on storage.objects;
create policy aklaty_storage_delete on storage.objects for delete to authenticated
  using(bucket_id='aklaty' and (storage.foldername(name))[1]=auth.uid()::text);
-- make عدستي admin also أكلتي admin (Boda), once his aklaty profile exists:
-- update public.aklaty_profiles set is_admin=true where id in (select id from public.profiles where is_admin);

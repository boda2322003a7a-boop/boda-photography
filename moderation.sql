-- عدستي moderation: admin delete + reports (idempotent, run once in Supabase SQL Editor)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text default '',
  created_at timestamptz not null default now(),
  unique(post_id, reporter_id)
);
alter table public.reports enable row level security;
drop policy if exists "reports insert own" on public.reports;
create policy "reports insert own" on public.reports for insert to authenticated
  with check (auth.uid() = reporter_id);
drop policy if exists "reports read admin" on public.reports;
create policy "reports read admin" on public.reports for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
grant insert, select on public.reports to authenticated;

drop policy if exists "posts delete admin" on public.posts;
create policy "posts delete admin" on public.posts for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
drop policy if exists "comments delete admin" on public.comments;
create policy "comments delete admin" on public.comments for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
drop policy if exists "community storage delete admin" on storage.objects;
create policy "community storage delete admin" on storage.objects for delete to authenticated
  using (bucket_id = 'community' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

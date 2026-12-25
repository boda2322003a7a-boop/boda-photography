-- مجتمع عدستي — الإشعارات (الصق الكل في Supabase SQL Editor ودوس Run)
-- آمن للتشغيل أكتر من مرة.

-- ===== أدمن (بودا) =====
alter table public.profiles add column if not exists is_admin boolean not null default false;
update public.profiles set is_admin = true where lower(trim(display_name)) = 'boda';

-- ===== جدول الإشعارات =====
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,   -- اللي هيوصله الإشعار
  actor_id uuid references public.profiles(id) on delete set null,          -- اللي عمل الحدث
  type text not null check (type in ('new_user','new_post','comment','reply','edit','like','follow')),
  post_id uuid references public.posts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  title text not null default 'عدستي 📸',
  body text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where not is_read;

-- ===== اشتراكات Web Push (إشعارات والموقع مقفول) =====
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- ===== RLS =====
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;

drop policy if exists "notifications read own" on public.notifications;
create policy "notifications read own" on public.notifications for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "notifications update own" on public.notifications;
create policy "notifications update own" on public.notifications for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- مفيش insert من المستخدمين: الإشعارات بتتعمل بالتريجرز بس

drop policy if exists "push read own" on public.push_subscriptions;
create policy "push read own" on public.push_subscriptions for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "push insert own" on public.push_subscriptions;
create policy "push insert own" on public.push_subscriptions for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists "push update own" on public.push_subscriptions;
create policy "push update own" on public.push_subscriptions for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "push delete own" on public.push_subscriptions;
create policy "push delete own" on public.push_subscriptions for delete to authenticated
  using (auth.uid() = user_id);

grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- ===== Realtime: الإشعار يوصل لحظيًا والموقع مفتوح =====
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- ===== تريجرز إنشاء الإشعارات =====
-- 1) مستخدم جديد سجّل -> إشعار للأدمن (بودا) من غير ما نظهر اسم الإيميل
create or replace function public.notify_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, actor_id, type, title, body)
  select p.id, new.id, 'new_user', 'مستخدم جديد في عدستي 🎉',
         'فيه مستخدم جديد سجّل في مجتمع عدستي'
  from public.profiles p
  where p.is_admin and p.id <> new.id;
  return new;
end $$;
drop trigger if exists on_profile_created_notify on public.profiles;
create trigger on_profile_created_notify
  after insert on public.profiles
  for each row execute function public.notify_new_user();

-- 2) المستخدم الجديد اختار اسم مستخدم -> حدّث إشعار الأدمن بالاسم (أو اعمله لو مش موجود)
create or replace function public.notify_username_chosen()
returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if old.display_name = 'مصور' and new.display_name <> 'مصور' and not new.is_admin then
    update public.notifications
       set body = 'المستخدم الجديد اختار اسم: ' || new.display_name,
           is_read = false, created_at = now()
     where actor_id = new.id and type = 'new_user'
       and user_id in (select id from public.profiles where is_admin);
    get diagnostics n = row_count;
    if n = 0 then
      insert into public.notifications (user_id, actor_id, type, title, body)
      select p.id, new.id, 'new_user', 'مستخدم جديد في عدستي 🎉',
             'المستخدم الجديد اختار اسم: ' || new.display_name
      from public.profiles p
      where p.is_admin and p.id <> new.id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists on_username_chosen_notify on public.profiles;
create trigger on_username_chosen_notify
  after update of display_name on public.profiles
  for each row execute function public.notify_username_chosen();

-- 3) منشور جديد -> إشعار لكل المستخدمين التانيين
create or replace function public.notify_new_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare actor_name text;
begin
  select display_name into actor_name from public.profiles where id = new.author_id;
  insert into public.notifications (user_id, actor_id, type, post_id, title, body)
  select p.id, new.author_id, 'new_post', new.id, 'صورة جديدة في مجتمع عدستي 📸',
         coalesce(actor_name,'مصور') || ' نشر صورة جديدة'
         || case when coalesce(trim(new.caption),'') <> '' then ': ' || left(trim(new.caption), 80) else '' end
  from public.profiles p
  where p.id <> new.author_id;
  return new;
end $$;
drop trigger if exists on_post_created_notify on public.posts;
create trigger on_post_created_notify
  after insert on public.posts
  for each row execute function public.notify_new_post();

-- 4) تعليق أو رد أو تعديل -> إشعار (نسخة الردود: إعادة تشغيل الملف ما تبوّظش الردود)
alter table public.comments add column if not exists parent_id uuid references public.comments(id) on delete cascade;
create or replace function public.notify_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare actor_name text; owner_id uuid; parent_author uuid;
begin
  select author_id into owner_id from public.posts where id = new.post_id;
  select display_name into actor_name from public.profiles where id = new.author_id;
  if new.parent_id is not null then
    select author_id into parent_author from public.comments where id = new.parent_id;
    if parent_author is not null and parent_author <> new.author_id then
      insert into public.notifications (user_id, actor_id, type, post_id, comment_id, title, body)
      values (parent_author, new.author_id, 'reply', new.post_id, new.id,
        'رد جديد على تعليقك ↩️',
        coalesce(actor_name,'مصور') || ' رد على تعليقك'
        || case when coalesce(trim(new.body),'') <> '' then ': ' || left(trim(new.body), 80) else '' end);
    end if;
    if owner_id is not null and owner_id <> new.author_id and owner_id is distinct from parent_author then
      insert into public.notifications (user_id, actor_id, type, post_id, comment_id, title, body)
      values (owner_id, new.author_id, 'comment', new.post_id, new.id,
        'تعليق جديد على صورتك 💬',
        coalesce(actor_name,'مصور') || ' علّق على صورتك'
        || case when coalesce(trim(new.body),'') <> '' then ': ' || left(trim(new.body), 80) else '' end);
    end if;
    return new;
  end if;
  if owner_id is null or owner_id = new.author_id then return new; end if;
  insert into public.notifications (user_id, actor_id, type, post_id, comment_id, title, body)
  values (
    owner_id, new.author_id,
    case when new.is_edit then 'edit' else 'comment' end,
    new.post_id, new.id,
    case when new.is_edit then 'حد عدّل على صورتك 🎨' else 'تعليق جديد على صورتك 💬' end,
    coalesce(actor_name,'مصور')
      || case when new.is_edit then ' عدّل على صورتك وارجع شوف نسخته في تعليق'
              else ' علّق على صورتك' end
      || case when coalesce(trim(new.body),'') <> '' then ': ' || left(trim(new.body), 80) else '' end
  );
  return new;
end $$;
drop trigger if exists on_comment_created_notify on public.comments;
create trigger on_comment_created_notify
  after insert on public.comments
  for each row execute function public.notify_comment();

-- 5) لايك -> إشعار لصاحب المنشور
create or replace function public.notify_like()
returns trigger language plpgsql security definer set search_path = public as $$
declare actor_name text; owner_id uuid;
begin
  select author_id into owner_id from public.posts where id = new.post_id;
  if owner_id is null or owner_id = new.user_id then return new; end if;
  select display_name into actor_name from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, actor_id, type, post_id, title, body)
  values (owner_id, new.user_id, 'like', new.post_id, 'إعجاب جديد ❤️',
          coalesce(actor_name,'مصور') || ' أعجب بصورتك');
  return new;
end $$;
drop trigger if exists on_like_created_notify on public.likes;
create trigger on_like_created_notify
  after insert on public.likes
  for each row execute function public.notify_like();

-- ===== تصنيفات المنشورات =====
alter table public.posts add column if not exists category text not null default 'عام';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'posts_category_check') then
    alter table public.posts add constraint posts_category_check
      check (category in ('عام','طبيعة','حيوانات','مباني','بورتريه','غروب','أكل','شارع'));
  end if;
end $$;
create index if not exists posts_category_idx on public.posts (category, created_at desc);

-- ===== المتابعة =====
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index if not exists follows_following_idx on public.follows (following_id);
alter table public.follows enable row level security;
drop policy if exists "follows read" on public.follows;
create policy "follows read" on public.follows for select using (true);
drop policy if exists "follows insert own" on public.follows;
create policy "follows insert own" on public.follows for insert to authenticated
  with check (auth.uid() = follower_id);
drop policy if exists "follows delete own" on public.follows;
create policy "follows delete own" on public.follows for delete to authenticated
  using (auth.uid() = follower_id);
grant select on public.follows to anon, authenticated;
grant insert, delete on public.follows to authenticated;

-- نوع إشعار المتابعة
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('new_user','new_post','comment','reply','edit','like','follow'));

create or replace function public.notify_follow()
returns trigger language plpgsql security definer set search_path = public as $$
declare actor_name text;
begin
  select display_name into actor_name from public.profiles where id = new.follower_id;
  insert into public.notifications (user_id, actor_id, type, title, body)
  values (new.following_id, new.follower_id, 'follow', 'متابع جديد 👥',
          coalesce(actor_name,'مصور') || ' بدأ يتابعك في مجتمع عدستي');
  return new;
end $$;
drop trigger if exists on_follow_created_notify on public.follows;
create trigger on_follow_created_notify
  after insert on public.follows
  for each row execute function public.notify_follow();

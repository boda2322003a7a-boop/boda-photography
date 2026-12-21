-- مجتمع عدستي: الرد على التعليقات (ردود متسلسلة تحت التعليق الأصلي)
-- آمن للتشغيل أكتر من مرة.

-- 1) عمود الرد: parent_id بيشاور على التعليق الأصلي، ومسح الأصلي يمسح ردوده
alter table public.comments
  add column if not exists parent_id uuid references public.comments(id) on delete cascade;
create index if not exists comments_parent_idx on public.comments (parent_id, created_at);

-- 2) تظبيط الرد قبل الحفظ: لازم يكون على نفس المنشور، ومستوى واحد بس
--    (الرد على رد بيتلزق في التعليق الأصلي)
create or replace function public.normalize_comment_reply()
returns trigger language plpgsql security definer set search_path = public as $$
declare parent_post uuid; parent_parent uuid;
begin
  if new.parent_id is null then return new; end if;
  select post_id, parent_id into parent_post, parent_parent
    from public.comments where id = new.parent_id;
  if parent_post is null or parent_post <> new.post_id then
    raise exception 'parent comment not in same post';
  end if;
  if parent_parent is not null then new.parent_id := parent_parent; end if;
  return new;
end $$;
drop trigger if exists on_comment_reply_normalize on public.comments;
create trigger on_comment_reply_normalize
  before insert on public.comments
  for each row execute function public.normalize_comment_reply();

-- 3) نوع إشعار الرد
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('new_user','new_post','comment','reply','edit','like','follow'));

-- 4) إشعار: الرد يروح لصاحب التعليق الأصلي، وصاحب المنشور لو مختلف عنهم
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

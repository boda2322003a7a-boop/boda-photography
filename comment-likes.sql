-- مجتمع عدستي: إعجاب بالتعليقات + إشعار لصاحب التعليق
-- آمن للتشغيل أكتر من مرة.
create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_likes enable row level security;
grant select on public.comment_likes to anon, authenticated;
grant insert, delete on public.comment_likes to authenticated;
drop policy if exists comment_likes_select on public.comment_likes;
create policy comment_likes_select on public.comment_likes for select using (true);
drop policy if exists comment_likes_insert on public.comment_likes;
create policy comment_likes_insert on public.comment_likes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists comment_likes_delete on public.comment_likes;
create policy comment_likes_delete on public.comment_likes for delete to authenticated using (auth.uid() = user_id);

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('new_user','new_post','comment','reply','edit','like','follow','comment_like'));

create or replace function public.notify_comment_like()
returns trigger language plpgsql security definer set search_path = public as $$
declare actor_name text; comment_author uuid; comment_post uuid;
begin
  select author_id, post_id into comment_author, comment_post from public.comments where id = new.comment_id;
  if comment_author is null or comment_author = new.user_id then return new; end if;
  select display_name into actor_name from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, actor_id, type, post_id, comment_id, title, body)
  values (comment_author, new.user_id, 'comment_like', comment_post, new.comment_id,
    'إعجاب جديد بتعليقك ❤️', coalesce(actor_name,'مصور') || ' عجبه تعليقك');
  return new;
end $$;
drop trigger if exists on_comment_like_notify on public.comment_likes;
create trigger on_comment_like_notify after insert on public.comment_likes
  for each row execute function public.notify_comment_like();

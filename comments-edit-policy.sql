-- مجتمع عدستي: صاحب التعليق يقدر يعدّل نص تعليقه ويمسحه
-- آمن للتشغيل أكتر من مرة.

grant select, insert, delete on public.comments to authenticated;
revoke update on public.comments from anon, authenticated;
grant update (body) on public.comments to authenticated;

drop policy if exists "comments update own" on public.comments;
create policy "comments update own" on public.comments for update to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "comments delete own" on public.comments;
create policy "comments delete own" on public.comments for delete to authenticated
  using (auth.uid() = author_id);

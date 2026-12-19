-- Sound files for «Аудіювання»: the teacher uploads them, children play them by the link in the lesson.
-- Public like the "videos" bucket; paths hold a random id.
-- Run once in Supabase → SQL Editor. Running it again is safe.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audio', 'audio', true, 20971520,
  array['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm'])
on conflict (id) do nothing;

drop policy if exists "teacher uploads own audio" on storage.objects;
drop policy if exists "teacher removes own audio" on storage.objects;

-- Paths: <teacher_id>/<random id>.<ext>
create policy "teacher uploads own audio" on storage.objects for insert to authenticated
  with check (bucket_id = 'audio'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_teacher());
create policy "teacher removes own audio" on storage.objects for delete to authenticated
  using (bucket_id = 'audio'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_teacher());

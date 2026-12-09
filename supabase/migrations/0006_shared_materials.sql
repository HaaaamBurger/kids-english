-- Shared base: materials a teacher chose to publish so other teachers can find them.
-- For now these are videos; worksheets can join later with kind = 'worksheet'.
-- Every signed-in teacher may read the base; only the author may add, change or remove her own.
-- Children (anonymous devices) and strangers see nothing here.
-- Video files live in the public "videos" bucket under <teacher_id>/…; YouTube videos are just links.
-- Run once in Supabase → SQL Editor. Running it again is safe.

create table if not exists public.shared_materials (
  id text primary key,                                 -- the material's id in the author's library
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  kind text not null check (kind in ('video', 'worksheet')),
  title text not null check (char_length(title) between 1 and 120),
  topic text not null default '' check (char_length(topic) <= 200),
  level text,
  section text,
  data jsonb not null default '{}'::jsonb,             -- video: url or file path
  published_at timestamptz not null default now()
);

create index if not exists shared_materials_kind_level on public.shared_materials (kind, level);

alter table public.shared_materials enable row level security;

drop policy if exists "teachers read shared base" on public.shared_materials;
drop policy if exists "teacher publishes own" on public.shared_materials;
drop policy if exists "teacher changes own" on public.shared_materials;
drop policy if exists "teacher removes own" on public.shared_materials;

create policy "teachers read shared base" on public.shared_materials for select to authenticated
  using (public.is_teacher());
create policy "teacher publishes own" on public.shared_materials for insert to authenticated
  with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher changes own" on public.shared_materials for update to authenticated
  using (public.is_teacher() and teacher_id = auth.uid())
  with check (teacher_id = auth.uid());
create policy "teacher removes own" on public.shared_materials for delete to authenticated
  using (public.is_teacher() and teacher_id = auth.uid());

grant select, insert, update, delete on public.shared_materials to authenticated;
revoke all on public.shared_materials from anon;

-- ---------- video files ----------

-- Public, so a published video plays for any teacher by its link; paths hold a random id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

drop policy if exists "teacher uploads own videos" on storage.objects;
drop policy if exists "teacher removes own videos" on storage.objects;

-- Paths: <teacher_id>/<video id>.<ext>
create policy "teacher uploads own videos" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_teacher());
create policy "teacher removes own videos" on storage.objects for delete to authenticated
  using (bucket_id = 'videos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_teacher());

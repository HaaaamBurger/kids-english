-- Kids English: tables and who may see what.
-- Teachers sign in with an email link. Children have no accounts: a personal link signs their
-- device in anonymously and ties it to their student row (student_devices).
-- Everything else is stored as jsonb "data" so the app's shapes can grow without migrations.

create extension if not exists pgcrypto;

-- ---------- helpers ----------

-- A real teacher: signed in, and not an anonymous child device.
create or replace function public.is_teacher() returns boolean
language sql stable as $$
  select auth.uid() is not null
     and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
$$;

-- ---------- teacher data ----------

create table public.teacher_settings (
  teacher_id uuid primary key references auth.users on delete cascade default auth.uid(),
  data jsonb not null default '{}'::jsonb,           -- grammar templates, hidden books
  updated_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  data jsonb not null,                                -- name, avatar, schedule, book, levels…
  created_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 40),
  avatar jsonb,
  -- Only a hash of the personal link's secret is kept; a new link replaces it.
  link_token_hash text unique,
  joined_at timestamptz not null default now()
);

-- Devices a child opened their personal link on (anonymous auth users).
create table public.student_devices (
  auth_user_id uuid primary key references auth.users on delete cascade,
  student_id uuid not null references public.students on delete cascade,
  created_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  data jsonb not null,                                -- kind, topic, words, games, dates…
  created_at timestamptz not null default now()
);

create table public.books (
  id text primary key,                                -- "own-…"
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  data jsonb not null,                                -- title, units
  created_at timestamptz not null default now()
);

create table public.units (
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  unit_id text not null,                              -- "go-getter-3-u1"
  data jsonb not null,                                -- topic, vocabulary, grammar, sections…
  updated_at timestamptz not null default now(),
  primary key (teacher_id, unit_id)
);

create table public.lesson_feedback (
  lesson_id uuid primary key references public.lessons on delete cascade,
  group_id uuid not null references public.groups on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  data jsonb not null,                                -- mood, text for the group, legendary
  created_at timestamptz not null default now()
);

-- A note to one child: kept apart so classmates never see each other's notes.
create table public.student_notes (
  lesson_id uuid not null references public.lessons on delete cascade,
  student_id uuid not null references public.students on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade default auth.uid(),
  text text not null check (char_length(text) <= 400),
  created_at timestamptz not null default now(),
  primary key (lesson_id, student_id)
);

-- ---------- what children create ----------

create table public.completions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students on delete cascade,
  group_id uuid not null references public.groups on delete cascade,
  lesson_id uuid not null references public.lessons on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade,
  data jsonb not null,                                -- results, sticker, duration
  finished_at timestamptz not null default now()
);

create table public.practices (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students on delete cascade,
  group_id uuid not null references public.groups on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade,
  data jsonb not null,                                -- words, mistakes, duration
  finished_at timestamptz not null default now()
);

create table public.legendaries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students on delete cascade,
  group_id uuid not null references public.groups on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade,
  data jsonb not null,                                -- legendary id, reason, lesson
  awarded_at timestamptz not null default now()
);

create table public.photo_submissions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  group_id uuid not null references public.groups on delete cascade,
  student_id uuid not null references public.students on delete cascade,
  teacher_id uuid not null references auth.users on delete cascade,
  photo_paths text[] not null default '{}',           -- in the private "homework" bucket
  teacher_note text check (char_length(teacher_note) <= 400),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (lesson_id, student_id)
);

create index on public.groups (teacher_id);
create index on public.students (group_id);
create index on public.student_devices (student_id);
create index on public.lessons (group_id);
create index on public.completions (student_id);
create index on public.completions (group_id);
create index on public.practices (student_id);
create index on public.legendaries (student_id);
create index on public.photo_submissions (teacher_id);
create index on public.student_notes (student_id);

-- ---------- the child on this device ----------

-- The student row of the signed-in child device, or null for teachers and strangers.
create or replace function public.current_student_id() returns uuid
language sql stable security definer set search_path = public as $$
  select student_id from public.student_devices where auth_user_id = auth.uid()
$$;

create or replace function public.current_student_group() returns uuid
language sql stable security definer set search_path = public as $$
  select s.group_id from public.students s
  join public.student_devices d on d.student_id = s.id
  where d.auth_user_id = auth.uid()
$$;

create or replace function public.current_student_teacher() returns uuid
language sql stable security definer set search_path = public as $$
  select s.teacher_id from public.students s
  join public.student_devices d on d.student_id = s.id
  where d.auth_user_id = auth.uid()
$$;

-- The group's shared goal counts every game played in the group without showing who played what.
create or replace function public.group_games_played(target_group uuid) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(jsonb_array_length(c.data -> 'results')), 0)::integer
  from public.completions c
  where c.group_id = target_group
    and (target_group = public.current_student_group()
         or exists (select 1 from public.groups g where g.id = target_group and g.teacher_id = auth.uid()))
$$;

-- ---------- row level security ----------

alter table public.teacher_settings enable row level security;
alter table public.groups enable row level security;
alter table public.students enable row level security;
alter table public.student_devices enable row level security;
alter table public.lessons enable row level security;
alter table public.books enable row level security;
alter table public.units enable row level security;
alter table public.lesson_feedback enable row level security;
alter table public.student_notes enable row level security;
alter table public.completions enable row level security;
alter table public.practices enable row level security;
alter table public.legendaries enable row level security;
alter table public.photo_submissions enable row level security;

-- Teachers: everything that is theirs.
create policy "teacher owns settings" on public.teacher_settings for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns groups" on public.groups for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns students" on public.students for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher sees devices" on public.student_devices for select
  using (exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid()));
create policy "teacher removes devices" on public.student_devices for delete
  using (exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid()));
create policy "teacher owns lessons" on public.lessons for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns books" on public.books for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns units" on public.units for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns feedback" on public.lesson_feedback for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns notes" on public.student_notes for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher sees completions" on public.completions for select using (teacher_id = auth.uid());
create policy "teacher removes completions" on public.completions for delete using (teacher_id = auth.uid());
create policy "teacher sees practices" on public.practices for select using (teacher_id = auth.uid());
create policy "teacher removes practices" on public.practices for delete using (teacher_id = auth.uid());
create policy "teacher owns legendaries" on public.legendaries for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher sees photos" on public.photo_submissions for select using (teacher_id = auth.uid());
create policy "teacher reviews photos" on public.photo_submissions for update
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

-- Children: their group, its lessons and units; only their own results and notes.
create policy "child sees own group" on public.groups for select using (id = public.current_student_group());
create policy "child sees self" on public.students for select using (id = public.current_student_id());
create policy "child sees group lessons" on public.lessons for select using (group_id = public.current_student_group());
create policy "child sees teacher units" on public.units for select using (teacher_id = public.current_student_teacher());
create policy "child sees teacher books" on public.books for select using (teacher_id = public.current_student_teacher());
create policy "child sees group feedback" on public.lesson_feedback for select using (group_id = public.current_student_group());
create policy "child sees own notes" on public.student_notes for select using (student_id = public.current_student_id());

create policy "child sees own completions" on public.completions for select using (student_id = public.current_student_id());
create policy "child adds own completions" on public.completions for insert with check (
  student_id = public.current_student_id()
  and group_id = public.current_student_group()
  and teacher_id = public.current_student_teacher());
create policy "child replaces own tries" on public.completions for delete using (student_id = public.current_student_id());

create policy "child sees own practices" on public.practices for select using (student_id = public.current_student_id());
create policy "child adds own practices" on public.practices for insert with check (
  student_id = public.current_student_id()
  and group_id = public.current_student_group()
  and teacher_id = public.current_student_teacher());

create policy "child sees own legendaries" on public.legendaries for select using (student_id = public.current_student_id());
create policy "child earns legendaries" on public.legendaries for insert with check (
  student_id = public.current_student_id()
  and group_id = public.current_student_group()
  and teacher_id = public.current_student_teacher());

create policy "child sees own photos" on public.photo_submissions for select using (student_id = public.current_student_id());
create policy "child sends photos" on public.photo_submissions for insert with check (
  student_id = public.current_student_id()
  and group_id = public.current_student_group()
  and teacher_id = public.current_student_teacher());
create policy "child re-sends photos" on public.photo_submissions for update
  using (student_id = public.current_student_id())
  with check (student_id = public.current_student_id()
    and group_id = public.current_student_group()
    and teacher_id = public.current_student_teacher());

-- A child may change only their hero picture, nothing else about themselves.
create or replace function public.set_my_avatar(new_avatar jsonb) returns void
language sql security definer set search_path = public as $$
  update public.students set avatar = new_avatar where id = public.current_student_id()
$$;

-- Signed-in users reach the tables; the policies above decide which rows.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke execute on all functions in schema public from anon;
revoke all on all tables in schema public from anon;

-- ---------- homework photos ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('homework', 'homework', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Paths: <teacher_id>/<student_id>/<photo>.jpg
create policy "child uploads own homework photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'homework'
    and (storage.foldername(name))[1] = public.current_student_teacher()::text
    and (storage.foldername(name))[2] = public.current_student_id()::text);
create policy "child sees own homework photos" on storage.objects for select to authenticated
  using (bucket_id = 'homework' and (storage.foldername(name))[2] = public.current_student_id()::text);
create policy "teacher sees class homework photos" on storage.objects for select to authenticated
  using (bucket_id = 'homework' and (storage.foldername(name))[1] = auth.uid()::text and public.is_teacher());
create policy "teacher removes homework photos" on storage.objects for delete to authenticated
  using (bucket_id = 'homework' and (storage.foldername(name))[1] = auth.uid()::text and public.is_teacher());

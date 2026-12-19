-- Absence from a class lesson, on the child's personal note: ill, family, other-excused or unexcused.
-- Empty means the child was there. The teacher can change it later.
-- Run once in Supabase → SQL Editor. Running it again is safe.

alter table public.student_notes
  add column if not exists absence text
  check (absence is null or absence in ('ill', 'family', 'other-excused', 'unexcused'));

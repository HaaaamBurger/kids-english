-- Lesson grades: after a class lesson the teacher gives each child 1–5 stars
-- for the skills that were in it (words, grammar, listening, speaking).
-- They live on the child's personal note, so classmates never see each other's stars,
-- and the parents' cabinet reads them from there ({"words": 4, "grammar": 5}).
-- Run once in Supabase → SQL Editor. Running it again is safe.

alter table public.student_notes
  add column if not exists scores jsonb not null default '{}'::jsonb;

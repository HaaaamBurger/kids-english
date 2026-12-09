-- Moving a teacher's existing browser data into the database writes children's past results too,
-- so the teacher may add and change results in her own groups (still never in anyone else's).
drop policy if exists "teacher sees completions" on public.completions;
drop policy if exists "teacher removes completions" on public.completions;
drop policy if exists "teacher sees practices" on public.practices;
drop policy if exists "teacher removes practices" on public.practices;
drop policy if exists "teacher sees photos" on public.photo_submissions;
drop policy if exists "teacher reviews photos" on public.photo_submissions;

create policy "teacher owns completions" on public.completions for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns practices" on public.practices for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());
create policy "teacher owns photo submissions" on public.photo_submissions for all
  using (public.is_teacher() and teacher_id = auth.uid()) with check (public.is_teacher() and teacher_id = auth.uid());

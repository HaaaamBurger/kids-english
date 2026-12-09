-- Live lesson room: the teacher's screen asks, children answer from their own devices.
-- It is a private Supabase Realtime Broadcast channel named 'live:<group id>'. Messages only
-- pass through and nothing is stored. A child's words and mistakes reach their profile the
-- usual way: the teacher's screen saves them to public.practices at the end of the game.
--
-- Only the teacher of the group and that group's children may join the channel, listen
-- and send. Run once in Supabase → SQL Editor. Running it again is safe.

drop policy if exists "live room: group may listen" on realtime.messages;
drop policy if exists "live room: group may send" on realtime.messages;

create policy "live room: group may listen" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (
      exists (
        select 1 from public.groups g
        where 'live:' || g.id::text = (select realtime.topic())
          and g.teacher_id = (select auth.uid())
      )
      or (select realtime.topic()) = 'live:' || public.current_student_group()::text
    )
  );

create policy "live room: group may send" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension = 'broadcast'
    and (
      exists (
        select 1 from public.groups g
        where 'live:' || g.id::text = (select realtime.topic())
          and g.teacher_id = (select auth.uid())
      )
      or (select realtime.topic()) = 'live:' || public.current_student_group()::text
    )
  );

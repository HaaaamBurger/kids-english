-- A child's personal link: /s/<link_token>. The teacher can copy it any time to send to parents,
-- or make a new one (the old one then stops working and the child's devices are signed out).
alter table public.students add column if not exists link_token text unique;
alter table public.students drop column if exists link_token_hash;

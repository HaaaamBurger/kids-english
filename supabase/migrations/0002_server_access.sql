-- The app's server (secret key, service_role) ties a child's device to their personal link
-- and does other trusted steps. New tables don't grant it access automatically here.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

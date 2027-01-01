-- setup_database.py runs this. To run it by hand: Supabase dashboard > SQL Editor > New query >
-- paste > Run. It is safe to run again, e.g. after adding a table.
--
-- Supabase publishes the "public" schema through its own REST API. Without Row Level
-- Security, anyone who has the project's anon key can read and change these tables there,
-- without going through the Flask backend. "sessions" holds login tokens and "user" holds
-- email addresses.
--
-- There are no policies on purpose: that blocks the anon and authenticated roles completely.
-- The backend connects as the owner of the tables, and RLS does not apply to the owner.

do $$
declare
    app_table text;
begin
    foreach app_table in array array[
        'user', 'lessons', 'user_lessons', 'settings', 'payments', 'story_progress', 'practice_results',
        'terms_acceptances',
        'sessions', 'alembic_version'
    ] loop
        if to_regclass(format('public.%I', app_table)) is not null then
            execute format('alter table public.%I enable row level security', app_table);
            execute format('revoke all on table public.%I from anon, authenticated', app_table);
        end if;
    end loop;
end $$;

-- Every row should say rls_enabled = true and owner = the user in SUPABASE_URI_SECONDARY.
select tablename, rowsecurity as rls_enabled, tableowner as owner
from pg_tables
where schemaname = 'public'
order by tablename;

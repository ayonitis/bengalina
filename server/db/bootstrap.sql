-- For the isolated local cluster only. Execute from its postgres maintenance DB.
\set ON_ERROR_STOP on
DO $guard$
BEGIN
  IF current_database() <> 'postgres' OR session_user <> 'phase1_cluster'
     OR inet_server_addr() IS DISTINCT FROM '127.0.0.1'::inet THEN
    RAISE EXCEPTION 'Phase 1 bootstrap requires the isolated loopback maintenance connection';
  END IF;
END
$guard$;

SELECT 'CREATE ROLE ' || quote_ident(name) || options FROM (VALUES
  ('bengalina_owner', ' NOLOGIN NOINHERIT'),
  ('bengalina_restore_owner', ' NOLOGIN NOINHERIT'),
  ('bengalina_migrator', ' LOGIN NOINHERIT'),
  ('bengalina_runtime', ' LOGIN NOINHERIT'),
  ('bengalina_backup', ' LOGIN NOINHERIT'),
  ('bengalina_restore', ' LOGIN NOINHERIT'),
  ('bengalina_anon', ' LOGIN NOINHERIT')
) AS r(name, options) WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = name)
\gexec
DO $metadata$
BEGIN
  IF EXISTS (
    SELECT FROM pg_roles
    WHERE rolname IN ('bengalina_owner', 'bengalina_restore_owner', 'bengalina_migrator',
                      'bengalina_runtime', 'bengalina_backup', 'bengalina_restore', 'bengalina_anon')
      AND (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls OR rolinherit
           OR rolcanlogin = (rolname IN ('bengalina_owner', 'bengalina_restore_owner')))
  ) OR EXISTS (
    SELECT FROM pg_auth_members m
    JOIN pg_roles child ON child.oid = m.member
    JOIN pg_roles parent ON parent.oid = m.roleid
    WHERE child.rolname IN ('bengalina_owner', 'bengalina_restore_owner', 'bengalina_migrator',
                            'bengalina_runtime', 'bengalina_backup', 'bengalina_restore', 'bengalina_anon')
      AND ((child.rolname, parent.rolname) NOT IN (
        ('bengalina_migrator', 'bengalina_owner'), ('bengalina_restore', 'bengalina_restore_owner')
      ) OR m.admin_option OR m.inherit_option)
  ) OR EXISTS (
    SELECT FROM pg_database d JOIN pg_roles r ON r.oid = d.datdba
    WHERE (d.datname IN ('bengalina_p1_local', 'bengalina_p1_test') AND r.rolname <> 'bengalina_owner')
       OR (d.datname = 'bengalina_p1_restore' AND r.rolname <> 'bengalina_restore_owner')
  ) THEN
    RAISE EXCEPTION 'Pre-existing roles or database owners differ from the Phase 1 baseline';
  END IF;
END
$metadata$;
GRANT bengalina_owner TO bengalina_migrator WITH INHERIT FALSE, SET TRUE;
GRANT bengalina_restore_owner TO bengalina_restore WITH INHERIT FALSE, SET TRUE;

SELECT format('CREATE DATABASE %I OWNER %I', name, owner) FROM (VALUES
  ('bengalina_p1_local', 'bengalina_owner'),
  ('bengalina_p1_test', 'bengalina_owner'),
  ('bengalina_p1_restore', 'bengalina_restore_owner')
) AS db(name, owner) WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = name)
\gexec

REVOKE ALL ON DATABASE bengalina_p1_local, bengalina_p1_test, bengalina_p1_restore FROM PUBLIC;
GRANT CONNECT ON DATABASE bengalina_p1_local, bengalina_p1_test TO bengalina_migrator, bengalina_runtime, bengalina_backup;
GRANT CONNECT ON DATABASE bengalina_p1_test TO bengalina_anon;
GRANT CONNECT ON DATABASE bengalina_p1_restore TO bengalina_restore;

\connect bengalina_p1_local
\set phase_environment local
\ir bootstrap-source.sql

\connect bengalina_p1_test
\set phase_environment test
\ir bootstrap-source.sql

\connect bengalina_p1_restore
REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS foundation_guard;
REVOKE ALL ON SCHEMA foundation_guard FROM PUBLIC;
CREATE TABLE IF NOT EXISTS foundation_guard.target_identity (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  environment text NOT NULL CHECK (environment IN ('local', 'test', 'restore'))
);
INSERT INTO foundation_guard.target_identity (environment) VALUES ('restore') ON CONFLICT DO NOTHING;
GRANT USAGE ON SCHEMA foundation_guard TO bengalina_restore;
GRANT SELECT ON foundation_guard.target_identity TO bengalina_restore;

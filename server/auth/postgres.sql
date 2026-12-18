-- Apply as the isolated cluster operator in the Phase 2 test database or a colocated Phase 1 database.
BEGIN;
DO $guard$
BEGIN
  IF current_database() NOT IN ('bengalina_p2_test','bengalina_p1_local','bengalina_p1_test')
     OR inet_server_addr() IS DISTINCT FROM '127.0.0.1'::inet THEN
    RAISE EXCEPTION 'Phase 2 bootstrap requires the isolated loopback test database';
  END IF;

  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'bengalina_auth_reader') THEN
    CREATE ROLE bengalina_auth_reader LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF EXISTS (
    SELECT FROM pg_roles r
    WHERE r.rolname = 'bengalina_auth_reader'
      AND (NOT rolcanlogin OR rolinherit OR rolsuper OR rolcreatedb OR rolcreaterole
           OR rolreplication OR rolbypassrls
           OR EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid)
           OR EXISTS (SELECT FROM pg_database d WHERE d.datdba = r.oid))
  ) THEN
    RAISE EXCEPTION 'Phase 2 reader has unexpected privileges';
  END IF;
END
$guard$;

DO $$
BEGIN
  IF current_database() = 'bengalina_p2_test' THEN
    REVOKE ALL ON DATABASE bengalina_p2_test FROM PUBLIC, bengalina_auth_reader;
  END IF;
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO bengalina_auth_reader', current_database());
END
$$;

REVOKE ALL ON SCHEMA public FROM PUBLIC, bengalina_auth_reader;
DO $$
BEGIN
  IF current_database() IN ('bengalina_p1_local','bengalina_p1_test') THEN
    EXECUTE 'SET LOCAL ROLE bengalina_owner';
  END IF;
END
$$;
CREATE SCHEMA IF NOT EXISTS bengalina_auth;
REVOKE ALL ON SCHEMA bengalina_auth FROM PUBLIC, bengalina_auth_reader;

CREATE TABLE IF NOT EXISTS bengalina_auth.owner (
  id uuid PRIMARY KEY,
  singleton boolean NOT NULL DEFAULT true UNIQUE CHECK (singleton),
  issuer text NOT NULL CHECK (issuer ~ '^https://[A-Za-z0-9.-]+/auth/v1$'),
  enabled boolean NOT NULL DEFAULT false,
  epoch integer NOT NULL DEFAULT 0 CHECK (epoch >= 0)
);

-- Millisecond timestamps match the existing guard's clock and avoid time-zone conversion.
CREATE TABLE IF NOT EXISTS bengalina_auth.owner_session (
  handle_digest text PRIMARY KEY CHECK (handle_digest ~ '^[a-f0-9]{64}$'),
  owner_id uuid NOT NULL REFERENCES bengalina_auth.owner(id),
  epoch integer NOT NULL CHECK (epoch >= 0),
  provider_session_id uuid NOT NULL,
  factor_id uuid NOT NULL,
  started_at bigint NOT NULL CHECK (started_at BETWEEN 0 AND 253402271999999),
  last_active_at bigint NOT NULL CHECK (last_active_at BETWEEN started_at AND started_at + 28800000),
  mfa_at bigint NOT NULL CHECK (mfa_at BETWEEN started_at AND started_at + 28800000),
  expires_at bigint NOT NULL CHECK (expires_at BETWEEN started_at + 1 AND started_at + 28800000),
  idle_expires_at bigint GENERATED ALWAYS AS (last_active_at + 1800000) STORED,
  absolute_expires_at bigint GENERATED ALWAYS AS (started_at + 28800000) STORED,
  revoked_at bigint CHECK (revoked_at BETWEEN started_at AND 253402300799999)
);
CREATE INDEX IF NOT EXISTS owner_session_owner_id ON bengalina_auth.owner_session(owner_id);

REVOKE ALL ON ALL TABLES IN SCHEMA bengalina_auth FROM PUBLIC, bengalina_auth_reader;
GRANT USAGE ON SCHEMA bengalina_auth TO bengalina_auth_reader;
GRANT SELECT (id, issuer, enabled, epoch) ON bengalina_auth.owner TO bengalina_auth_reader;
GRANT SELECT (handle_digest, owner_id, epoch, provider_session_id, factor_id, started_at,
  last_active_at, mfa_at, expires_at, idle_expires_at, absolute_expires_at, revoked_at)
  ON bengalina_auth.owner_session TO bengalina_auth_reader;
COMMIT;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS foundation_guard;
REVOKE ALL ON SCHEMA foundation_guard FROM PUBLIC;
CREATE TABLE IF NOT EXISTS foundation_guard.target_identity (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  environment text NOT NULL CHECK (environment IN ('local', 'test', 'restore'))
);
INSERT INTO foundation_guard.target_identity (environment) VALUES (:'phase_environment') ON CONFLICT DO NOTHING;
GRANT USAGE ON SCHEMA foundation_guard TO bengalina_migrator, bengalina_runtime, bengalina_backup;
GRANT SELECT ON foundation_guard.target_identity TO bengalina_migrator, bengalina_runtime, bengalina_backup;

CREATE SCHEMA IF NOT EXISTS bengalina AUTHORIZATION bengalina_owner;
CREATE SCHEMA IF NOT EXISTS bengalina_migrations AUTHORIZATION bengalina_owner;
REVOKE ALL ON SCHEMA bengalina, bengalina_migrations FROM PUBLIC;
GRANT USAGE ON SCHEMA bengalina TO bengalina_runtime, bengalina_backup;
ALTER DEFAULT PRIVILEGES FOR ROLE bengalina_owner REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

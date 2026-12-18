# Migration runbook

1. Identify local PostgreSQL using explicit installed binary paths and a new private scratch cluster. PostgreSQL 18.6 verified. Start only on loopback and a dedicated non-system port, with generated SCRAM credentials and no production connection. Existing system services are independent.
2. Connect with psql -X -w -v ON_ERROR_STOP=1 to the loopback postgres maintenance database as phase1_cluster and apply server/db/bootstrap.sql. It invokes bootstrap-source.sql for local/test and creates the restore marker. Provision generated role passwords separately using protected operator tooling. Never put actual credentials in commands, logs or manifests.
3. Export the scoped role connection strings from the environment matrix. Run npm run db:migrate and rerun on the same target. SQL is versioned in server/db/migrations. Advisory lock and journal/digest checks bound replay. Migration is forward-only. Guard rejection is a stop condition.
4. Run npm run db:seed and repeat. Use npm run db:test only on the isolated test target with the negative-test role credentials also set.
5. If SQL fails, inspect safe error code and stop writes. Fix via a reviewed forward migration or restore into a separate isolated target. Do not edit applied migrations or drop data to repair a rollout. To reset demo fixtures use a newly initialized disposable cluster. Do not reset a shared database.

Do not carry scratch cluster superuser, local ACL assumptions, or scripts that mutate roles over to future managed environments without separate review.

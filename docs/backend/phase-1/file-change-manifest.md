# Phase 1 file-change manifest

| Path | Action |
|---|---|
| package.json, package-lock.json | Pin drizzle-orm 0.45.2, pg 8.20.0, and @types/pg 8.23.1; DB scripts and dependency closure. Existing locked package versions preserved. |
| .gitignore, .env.example | Add ignore protections and placeholder environment contract. |
| server/db/bootstrap.sql, server/db/bootstrap-source.sql | Create isolated roles/schema/guard and grants. |
| server/db/environment.ts, server/db/schema.ts, server/db/migrate.ts, server/db/seed.ts | Connection validation, Drizzle metadata and runner, synthetic seed. |
| server/db/migrations/0000_catalogue_inventory.sql, server/db/migrations/meta/_journal.json | Reviewed eight-relation migration and journal order. |
| server/db/foundation.test.ts | Isolated real PostgreSQL integration suite. |
| server/backup/archive.mjs, server/backup/cli.mjs | Authenticated encryption, restore, validation. |
| docs/backend/phase-1/ | Twelve Phase 1 evidence and runbook files. |
| docs/backend/MASTER-ROADMAP.md | Phase 1 tracker row only. |

The project frontend, existing tests, deployment config, and other roadmap rows are preserved. Scratch fixture database, PostgreSQL logs and control files, local passwords, encrypted archives, keys and Graphify files remain outside the project. For a future approved rollback, restore the original package/ignore files from the pre-change baseline and remove only the added Phase 1 files after review. Preserve or retire the scratch cluster under explicit authorization. No destructive database rollback command is part of the runbooks.

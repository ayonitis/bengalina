# Security implementation notes

Phase 1 tools require literal 127.0.0.1, expected port, an environment-specific DB, matching login and effective role, and a protected server-side environment marker. Reject production, credential-shaped errors and unsafe role attributes. Bootstrap enables fail-stop in psql before doing work, checks cluster session and pre-existing role privileges/ownership. Journal integrity and advisory lock are checked prior to Drizzle migration. DB tool failures log normalized diagnostics so connections and SQL values are not exposed.

No Next.js route or client bundle imports the database layer. .env.example uses placeholders. Existing app source and dependencies retained their versions. The narrow runtime cannot write or read costs; backup is read-only. Media pointers use restricted relative image keys. Restore uses encrypted artifact/key separation, preflight locking, a single transaction, no ownership or ACL replay and a separate login. Scratch credentials were held under a private DACL outside the project, never copied.

Graphify 0.9.124 refreshed locally under a source-only allowlist, 236 nodes, 553 edges, 12 communities. SQL parser extra was absent, so three SQL files were checked directly. The report identified withDatabase as the shared connector imported by migration, seed, backup and tests. No secrets, fixtures containing customer state, dumps or keys were graphed.

Residuals before hosting: actual provider privileges and RLS, separate cluster/projects and secrets, trusted TLS and pool limits, external key custody, encrypted remote media backup, recovery targets and CI/access controls. This phase grants only local testing.

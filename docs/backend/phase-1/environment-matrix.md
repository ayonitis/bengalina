# Environment matrix

| Environment | Identity and isolation | Status |
|---|---|---|
| Local development | PostgreSQL 18.6 listening only 127.0.0.1:55471, bengalina_p1_local and protected foundation_guard row; open only for approved role/purpose | Implemented and exercised |
| Automated DB test | Same disposable cluster, distinct bengalina_p1_test database and guard row; same cluster roles with distinct credentials by role; anonymous negative role connects here only | Implemented and exercised |
| Restore rehearsal | bengalina_p1_restore, dedicated login and owner; initially empty application namespace; live egress paths/workers absent | Implemented and exercised |
| Future staging | Own Supabase project, scoped secrets, synthetic data, TLS; explicit operator approval and test pinning before any connection | Planned |
| Future production | Separate Supabase project and secret/restore custody; approved jurisdiction, TLS verification, bounded runtime pool, nonpooled migrations/backup as appropriate | Planned |

Export values from the root .env.example into the tooling shell. Do not assume the Node tools load .env automatically. Name, purpose, literal loopback, port, database, both effective/login role, guard marker and role attributes are checked. Startup of the Next.js prototype has no DB consumer or secret requirements. Connection functions are server tooling only. Managed service region, spend and PITR remain approval gates. [Supabase connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres)

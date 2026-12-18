# Test evidence · 2026-12-12 Bangladesh time

| Check | Actual evidence |
|---|---|
| Baseline | npm test 5/5, npm run lint exit 0, npm run typecheck -- --incremental false exit 0. Independent smoke on existing production artifact. |
| Clean migration and rerun | PostgreSQL 18.6. Isolated local and test targets. npm run db:migrate equivalent command succeeded with first and repeat calls. Test suite checks stable journal and seeded IDs. |
| Seed and constraints | Four DB integration groups passed. Replay kept counts and manual edits. FK, duplicate identity, invalid price/sale, invalid media, negative/zero stock and movement-rewrite tests exercised. Duplicate operation left stock exactly once. Wrong-target bootstrap exited 3 and stopped prior to DDL. |
| Privileges | Real LOGIN tests permitted runtime catalogue query and backup reads. Runtime cost/ledger/journal/CREATE/ALTER/stock write/SET ROLE failed; GRANT had no effect. Anonymous read/write rejected. Backup write rejected. Restore scope exercised by successful restore login. |
| Final backup/restore | Backup began 02:47:05.848 and finished 02:47:06.205 (355 ms). AES-GCM authentication and tamper rejection passed. Restore began 02:47:06.413 and finished 02:47:06.623 (209 ms). Dedicated bengalina_p1_restore, all row fingerprints matched, 94 validated constraints, 1643 units. Second restore was denied with exit 1. Independent QA also ran an earlier successful 1506 ms restore under the same isolation, with matching counts and fingerprints. |
| Application | Staged npm test 5/5, lint/typecheck exit 0 and production build completed. Chrome baseline and staged production passed workflows and 119 checks across 17 states × 7 widths (320, 375, 390, 768, 1024, 1280, 1440). No page overflow or observed JS/HTTP errors, zero desktop axe violations in scanned states. |
| Source/bundle | QA verified 78 unchanged storefront/admin paths with literal hash comparison. Static browser assets lacked DB environment identifiers. Prototype retained browser simulation. |

Hosted recovery, external checkout and providers, live PII, multi-node database tests, full production security assessment and separate-device browser tests were not executed. The timed drill measures only local synthetic DB recovery, without object storage or managed configuration recovery.

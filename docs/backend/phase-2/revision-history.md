# Phase 2 revision history · 2026-12-15

Reviewed and revised the existing Phase 2 documents in place with prior versions preserved outside the project. The roadmap Phase 2 tracker records planning only. No app, database, hosting or Git changes.

| Finding | Revised disposition | Specialist contribution |
|---|---|---|
| getUser vs revocation | Resolved design: fresh identity plus independent session liveness and current owner policy. Hosted proof remains blocking. | Architect verified official SDK contracts and data boundary; reviewer challenged stale registry and commit races. |
| Stale AAL2 | Resolved design: exact challenged factor/snapshot + epoch and fresh evidence. Hosted removal/replacement proof pending. | Architect and reviewer specified factor and session verification. |
| Logout scope and lifecycle | Resolved design: explicit local/global and independent confirmation. Timeouts remain policy proposals. | Designer specified expiry and notification UX; reviewer tested reasoning about unconfirmed remote state. |
| Recovery and audit | Resolved design: custody controls, no email-only override, append-only audit proposals with emergency revocation fail-safe. Approval and hosted rehearsal pending. | Designer mapped workflow and custody; reviewer challenged grants and token handling. |
| Hosted acceptance | Fourteen exact pass criteria with synthetic isolation, evidence and failure scopes. No cases executed. | QA specified A/B, stale-session and recovery evidence and denial side effects. |
| Implementation and first publish | Proof-first sequence and read-only remote check. Future Git commands are proposals only. | Implementer verified real files, SDK absence, ZIP metadata and scope boundaries, and sent implementation advice before its session ended. |

[Authentication](authentication-architecture.md) · [Hosted tests](phase-2-test-plan.md) · [GitHub readiness](../github-publishing-readiness.md).

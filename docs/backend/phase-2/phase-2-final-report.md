# Phase 2 planning final report · 2026-12-14

**Planning complete. Implementation awaits explicit approval. Release remains conditional on hosted verification.**

The current admin route renders a browser-controlled demo. There is no existing auth SDK, privileged Route Handler, Server Action or provider connection. Phase 1 pg tools are separate and loopback-scoped. Preserve the demo storefront while moving future owner access to a server-controlled BFF, immutable owner subject, opaque HttpOnly session and verified AAL2 before every privileged action or data disclosure. No app route should trust the demo flag. Do not implement later catalogue, fulfillment or payment features here.

## Reconciliation and review

- The master roadmap's server-side MFA and cookie requirements govern. The earlier SSR adapter suggestion is narrowed to a server-only token vault because this app does not require browser token access. The immutable owner record and session/audit schema are proposed and separately gated. Existing Phase 1 DB role boundaries remain the baseline.
- Phase 0 required independently scoped owner and guest access. Guest checkout/order tracking remain distinct. Retain explicit local demo and deny it on secure deployments. An authenticated shell in Phase 2 does not make browser demo records authoritative.
- Official Supabase session guidance confirms sign-out can leave a signed access token usable until expiry. Validate current provider session separately from signed AAL2 and local expiry/epoch; do not treat a factor enrollment or fresh JWT issuance as fresh MFA. Hosted revocation after external logout/factor/password change is a release blocker until proven or the owner approves revised semantics. [Supabase sessions](https://supabase.com/docs/guides/auth/sessions) · [MFA](https://supabase.com/docs/guides/auth/auth-mfa) · [Next.js authentication](https://nextjs.org/docs/app/guides/authentication) (checked 2026-12-14).
- Recovery requires a purpose-limited flow. Preserve MFA on password reset, revoke sessions/epoch and require a fresh AAL2 login. Lost factor goes through an independently verified operator procedure. Report no prior implementation tests as Phase 2 evidence.

| Specialist | Contribution |
|---|---|
| Architect | Verified route/client/server boundaries and designed immutable owner/AAL2 identity and server vault. Flagged external revocation and provider refresh limits. |
| Designer | Reviewed current entry, profile control and UX for MFA, recovery, expired sessions and safe return paths. |
| Implementer | Mapped actual admin operations and proposed auth route groups, adapter files and rollout sequence. |
| QA | Built local-versus-hosted test matrix, two-session revocation and regression gates. |
| Reviewer | Challenged historical AAL2, provider logout, refresh/revoke races, vault encryption binding and recovery segregation. |

Reused a hash-current local Graphify 0.9.124 graph (236 nodes, 553 edges, 12 communities); queried admin and DB boundaries and verified important edges in source. No app tests, authentication calls, hosted resources, schema or code changes were performed. Only this 13-file documentation set and the Phase 2 roadmap tracker row change. Phase 3 remains untouched.

## Document index

[Authentication](authentication-architecture.md) · [Authorization matrix](authorization-matrix.md) · [Threat model](security-threat-model.md) · [Session and recovery](session-and-recovery-design.md) · [Audit](audit-logging-design.md) · [Demo transition](demo-mode-transition.md) · [Supabase and roles](supabase-security-integration.md) · [Tests](phase-2-test-plan.md) · [Execution](phase-2-execution-plan.md) · [Owner decisions](open-decisions.md) · [Readiness](phase-2-readiness-checklist.md) · [Graphify](graphify-analysis.md)

**Recommendation:** Approve the implementation scope and judge the hosted revocation proof before relying on it in production. Approve isolated hosted testing, owner provisioning and independent recovery custody, and explicit demo and lifetime policies separately. No implementation started.

## Security revision · 2026-12-15

**Revised planning complete. Implementation and release remain gated.** Fresh getUser is the primary online identity check, paired with independently established provider session liveness, exact challenged-factor freshness, current AAL2 and app owner status/epoch/deadlines. Old AAL2 and successful getUser alone fail the proposed contract. Local vs global revoke are separately scoped, with explicit remote-unconfirmed results. Proposed timeouts, recovery custody and append-only audit privileges are spelled out. The hosted synthetic suite defines 14 pass conditions; no live proof or hosted resource changes occurred.

Five specialist contributions are recorded in [Revision history](revision-history.md). A separate read-only [GitHub publishing audit](../github-publishing-readiness.md) records no local Git metadata and an empty advertised remote at observation, with a future allowlisted first-publish plan. Three project ZIP archives should stay outside the initial staging set. Only the named planning documents and the Phase 2 tracker changed. No auth implementation or Phase 3 work started.

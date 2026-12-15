# Readiness checklist

## Planning evidence

- Existing routes, browser gate, local state and database boundary reviewed in source and local graph.
- Owner/Auth/AAL2 boundary, disaster recovery, audit and authorization matrix proposed and independently challenged.
- Planning file set prepared. No implementation evidence should be inferred.

## Before implementation

- [ ] Owner explicitly approves Phase 2 scope, separate roles/schema changes and SDK selection validation.
- [ ] Isolated synthetic Supabase environment, region, budget, SMTP test path and credential/key custody approvals recorded.
- [ ] Agree owner provisioning, break-glass path, session SLA and retention.
- [ ] Agree secure vs demo environment behavior and exact route allowlist.

## Release blockers

- [ ] Hosted proof for current verified AAL2 and provider out-of-band invalidation. If internally approved SLA cannot be met, revisit design.
- [ ] Direct requests and private RSC checked with no side effects or cache leaks.
- [ ] Logout/revocation, refresh-vs-epoch race, password recovery and lost-factor rehearsal pass.
- [ ] Database role grants and secrets/redaction verified with real test identity and no Data API exposure.
- [ ] Production configuration denies demo admin; local demo and storefront regressions pass; independent QA/review signed off.

## Revised blockers and evidence

- [ ] Approved synthetic hosted project and pinned SDK verified against official contracts.
- [ ] Observed getUser-positive/revoked denial and old AAL2 on exact factor replacement denied before natural expiry, or stop for owner-approved revised policy.
- [ ] Local/global logout scopes and remote-unconfirmed failure UX verified; app revoke never rolls back.
- [ ] Confirm owner, custodian, independent recovery, timeout/retention policy, audit writer/read/delete grants and redaction. All remain proposals.
- [ ] Hosted table in test plan has exact evidence per case. Planning completion does not imply test pass.

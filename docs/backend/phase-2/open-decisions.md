# Owner decisions

| Decision | Recommended default | Consequence if delayed |
|---|---|---|
| Explicit Phase 2 implementation scope | Approve auth, private session/audit foundation and route isolation only; separately approve schema and dependency changes | Planning ends here |
| Synthetic hosted Supabase and funding/region | Approve separate test project and synthetic owner, test SMTP and operator/key access after region review | Local contracts possible, hosted proof and release blocked |
| Owner enrollment and recovery custodian | Verified owner account, authenticator TOTP, independent break-glass custodian/channel and replacement procedure | No onboarding or reliable recovery |
| Revocation requirement | Immediate local revoke and require proven provider out-of-band status before access, approve stricter design or a documented SLA only if necessary | Hosted revocation feasibility gate stays open |
| Session and audit policy | Provisional 30m idle, 8h absolute, 10m recent challenge, 90-day audit; ratify or amend | No enforceable acceptance SLA/retention |
| Demo operating policy | Local explicit dev-only admin, no hosted bypass or fallback; preserve storefront demo until agreed cutover | No secure deploy approval |
| Phase 2 admin shell behavior | Protected shell with synthetic-safe placeholders, no real catalogue/order writes | Domain operations must wait for later phases |

## Revision owner decisions

Name the independent recovery custodian and alternate approver, register separate verified channels, approve operator credential/key custody and incident authority. Ratify or amend 30m/8h/10m lifetime policy and 90-day audit retention. Approve exact liveness/factor proof plans and decide acceptable external revocation SLA only if strict proof cannot be achieved. Approve disposable hosted test project, region/budget, test SMTP and separately authorized cleanup. Approve any private auth schema and narrow projection grants and SDK pin only in future implementation. First Git publishing is separately gated after backup and staged review; decide whether to retain ZIP archives outside Git.

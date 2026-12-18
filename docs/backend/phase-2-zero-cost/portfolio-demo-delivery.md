# Bengalina Phase 2 portfolio demo delivery

December 16, 2026 · Asia/Dhaka

## Verdict

**Conditional Pass.** The permitted standalone implementation is complete and offline-tested. Real Supabase authentication and authorization of Bengalina's existing admin remain unverified. No hosted acceptance case ran.

## Implementation and isolation

The sibling harness is at `D:\Projects\Websites\Bengalina-auth-harness`. It uses the existing lockfile with Supabase JS 2.120.1, Next.js 16.4.6 and React/React DOM 19.3.1. Node 24.16.0 and npm 11.16.0 were used. No packages were added or updated.

The fixture manager pins the synthetic project, validates the run alias, generates canonical owner and optional ordinary identities, named A/B sessions and F/G factors, and records exact case ownership and dependency-ordered cleanup. Both planners reject tampered manifests. Cleanup requires an exact project, run, case and ID set. It rejects unknown or unowned resources, duplicate IDs and parent-only selections that omit children. Output uses synthetic aliases and zero applied operations. There is no live execution option or cleanup by email, wildcard or display name. Aliases are local planning IDs. They carry no authority to touch provider resources.

The server gate binds one synthetic owner to current simulated session and exact factor evidence and requires AAL2. The SDK's injected transport checks synthetic identity at a reserved local fixture origin without network access. Liveness and factor state are modeled locally. The server rejects anonymous, unknown and pre-MFA identities and fails closed on unavailable or mismatched evidence. The policy enforces 30 minutes idle, eight hours absolute from first elevation and ten minutes of recent MFA for sensitive writes. The offline probe intentionally leaves idle time unchanged. Session handles rotate on elevation, and revocation is rechecked after awaited verification.

The harness page, read handler and write action exercise these checks against a disposable counter. The server binds to IPv4 loopback and checks the exact localhost Host, with same-origin mutations. The prototype uses a volatile in-memory store and local HTTP with an HttpOnly, SameSite cookie. Hosted auth is hard-disabled. The existing app admin still uses a browser-local demo flag and grants no server authority through this work. No shared cookie, token, vault, database identity or app integration was added. The current portfolio-only scope supersedes commercial launch and paid hosting assumptions for this work. Historical plans remain intact.

Local recovery invalidates the supplied handle and issues no new access. Total factor loss leaves access blocked. There is no alternate custodian, email-only bypass, or second owner. A distinct TOTP enrollment on an independently secured existing device is a $0 candidate under sole-owner custody. It was not enrolled or verified. Hosted recovery remains blocked pending an eligible synthetic inbox, exact callback and separately approved operation.

## Run and results

From the sibling directory:

    npm test
    npm start
    node fixture-cli.mjs manifest --project fggofmirjutnsenlvaxm --run demo-rehearsal
    node fixture-cli.mjs provision --project fggofmirjutnsenlvaxm --run demo-rehearsal --ordinary
    node fixture-cli.mjs cleanup --project fggofmirjutnsenlvaxm --run demo-rehearsal --case local-logout --resource demo-rehearsal:session-a

Open http://localhost:3127 for the local prototype. The numeric 127.0.0.1 hostname is deliberately rejected by the route. Use the README for further CLI usage.

- Stage 1 baseline reproduced 12/12 tests before changes. The final suite passed 23/23, including independent QA. Harness build passed.
- Provision dry-run with the optional ordinary user planned six resources: two synthetic identities, two sessions and two factors. Exact-ID teardown planned the same six, children before owner. Both applied zero operations.
- Independent Chrome test with JavaScript disabled and external origins blocked passed anonymous and pre-MFA denials, simulated elevation, authorized read, exactly one counter increment and logout denial. Wrong Host returned 404. The Team Lead separately reproduced the native form flow over loopback.
- Main Bengalina lint, TypeScript (incremental writes disabled), and all five commerce tests passed. No main application source or dependencies changed.

## Hosted read-only verification

| Item | Evidence |
| --- | --- |
| Identity, region and status | Supabase connector Get Project returned bengalina, fggofmirjutnsenlvaxm, ap-south-1 (Mumbai), ACTIVE_HEALTHY. |
| Plan | Connector Get Organization reported Free. |
| Resources | Connector metadata listed no public tables, branches or recorded migrations. This does not inventory Auth identities, other schemas, policies or settings. |
| Auth availability and configuration | Earlier audited read-only Auth connectivity succeeded. This run did not retrieve Auth configuration. Email authentication and TOTP enabled, public signup and anonymous sign-in disabled are owner-confirmed. Other provider availability and current configuration remain unverified. |
| Data API, automatic grants and automatic RLS | Connector lacks settings visibility. Automatic grants disabled and automatic RLS enabled are owner-confirmed. Current Data API status remains unverified. |
| Data scope | Owner confirms synthetic-only, with no real customers or unrelated workloads. No identity inventory or data access was performed to infer this. |

Basic TOTP and password auth are supported on Free. Managed session timeouts and phone MFA require paid features outside this scope. Built-in SMTP is best effort, restricted to authorized team email addresses and documented at two messages per hour. Custom SMTP capability does not establish a free eligible sender. Future hosted operations must verify quota headroom and may not initiate billing, upgrades or overages. [Supabase Pricing](https://supabase.com/pricing) · [Supabase Auth sessions](https://supabase.com/docs/guides/auth/sessions) · [SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp)

## Specialists and review

- **Frontend architect** traced existing demo state and the harness's framework boundaries and recommended keeping app integration disconnected until hosted proof exists.
- **UI/UX designer** reviewed the native forms and specified dry-run status, operator confirmation and sole-owner lockout copy.
- **Frontend implementer** implemented strict synthetic owner/session/factor evidence, the disabled hosted boundary, and recovery denial.
- **QA tester** implemented seven fixture tests, ran the final 23-test suite independently and verified the native Chrome flow.
- **Code reviewer** independently checked the dry-run-only path, canonical cleanup and post-verification session recheck. The CLI manifest output was updated to explicitly report zero applied and no hosted execution. Recovery remains a local policy signal, and production durability and transaction-level revocation are outside this demo.

## Files and next approval

Sibling harness additions: `fixtures.mjs`, `fixture-cli.mjs`, `test/fixtures.test.mjs`, `test/policy.test.mjs`. Sibling updates: `gate.mjs`, `sdk.mjs`, `session.mjs`, `session.d.mts`, `README.md`. Bengalina documentation: this report and `docs/backend/MASTER-ROADMAP.md`. No earlier reports were overwritten.

The next hosted mutation requiring separate approval is an operator creating exactly one email-confirmed synthetic owner corresponding to `demo-rehearsal:owner` on `fggofmirjutnsenlvaxm`, using an approved synthetic identity and no email delivery. Before doing so, confirm the approved operator scope, quota, run manifest and cleanup authorization. Expected effect is one fixture identity only, with no login, enrollment or settings change. Record a redacted correlation and the provider-assigned identity ID in a private run record. Rollback is exact-ID removal of that newly created fixture only under separate cleanup approval. Hosted session/factor tests, the recovery inbox and callback, and main app privileged wiring remain separate gates.

No hosted users, sessions or factors were created, deleted, enrolled or revoked. No hosted SQL, settings changes, email, purchases, Git operations or deployment occurred.


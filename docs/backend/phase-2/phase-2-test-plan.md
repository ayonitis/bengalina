# Phase 2 acceptance tests

All cases are planned. Use synthetic owner/non-owner and fixture data only. Execute repeatably and attach logs with exit codes, browser state and redacted evidence.

| Gate | Concrete tests | Environment |
|---|---|---|
| Identity and guard | Anonymous, malformed/foreign/expired token, wrong owner, disabled owner, old epoch, non-owner AAL2 and owner AAL1 denied across every matrix row. Verified AAL2 succeeds on allowed read/test command. Tampered role, ID and browser flag rejected. Provider/store outage yields no protected data/writes. | Local stubs for branches, real hosted token evidence |
| Bypass and CSRF | Direct action, handler, RSC, prefetch, deep link, bad segment, stale fetch and cross-origin requests. Assert denied no read/write or cache. Two browsers verify no private shared response or cookie replay. | Local + hosted boundary |
| Login/MFA | Unknown and invalid credentials indistinguishable; correct owner enrollment/challenge success, invalid/expired/replayed factor, partial enroll, AAL1 deny, fresh factor step-up, removed/reset factor deny, throttles and alerts | Local contracts plus hosted Supabase |
| Sessions | Rotation fixation test at login/MFA, expired idle/absolute, two sessions logout one/all as applicable, password/MFA change epoch revoke, concurrent refresh vs logout, in-flight write ordering, already-issued JWT external revocation, Back/Refresh after logout; prove secure cookies and no token in storage/bundle. | Local concurrency + authorized hosted proof |
| Recovery | Uniform reset response, single-use PKCE/context, wrong origin/purpose/project, expired/reused link, reset cannot grant owner AAL2 or remove factor, fresh MFA after reset, lost factor/owner replace drill and audit. | Hosted synthetic recovery plus local policy tests |
| DB/logs | Clean/replay authorized new auth migrations when approved, actual distinct role denies DDL/GRANT/Data API and audit rewrite, access/restore revokes old sessions. Secret/PII redaction in traces and browser. Existing DB tests unchanged. | Local PostgreSQL, hosted grant regression |
| Prototype | npm test, lint, nonincremental typecheck/build; homepage, search/filter, PDP, wishlist/cart, demo checkout/confirmation/tracking and explicit demo-admin; secure prod refuses demo, owner login flows keyboard and seven widths (320/375/390/768/1024/1280/1440). | Local browser plus isolated HTTPS test |

Release requires exact build/version, posture screenshots sanitized, direct-request denial and no-side-effect evidence, real hosted revocation and MFA, remote recovery/SMTP proof, tested demo isolation, role evidence, independent QA/security approval. Local mocks cannot certify provider behavior.

## Hosted synthetic stop/go rehearsal

Requires separately approved isolated Supabase project and app with matching test issuer, callback allowlist and private DB role credentials. Choose region after residency, latency and managed-feature review; set owner-approved budget/spend alerts and an explicit teardown date (confirm actual controls). Use synthetic owner plus non-owner, distinct A/B browser sessions, dedicated restricted test SMTP/sink, disposable TOTP device, separate test-only auth/migration/audit roles and backup/key custody in approved vault. No production links, credentials or records. Refuse wrong project, issuer, DB and environment before mutation. Keep elevated provisioning secrets in operator tooling only. After approval and exercise, revoke/remove identities and factors, disable SMTP/callback and destroy test resources only under separate approved cleanup, rotate credentials and retain redacted evidence.

Each case must record project alias, pinned SDK/build, UTC timestamp, expected/observed outcome, scope and redacted event ID. For denied cases require zero private payload and writes. No passwords, raw cookies/tokens, factor seeds, reset links or network dumps in evidence. Hosted tests below are all pending.

| Case | Exact pass condition |
|---|---|
| 1 Normal login | Correct synthetic owner gets pre-auth only; unknown/wrong credentials return same generic error. |
| 2 Enrollment and challenge | Only independently authorized pre-auth can enroll; wrong/expired/reused code denied, correct factor yields rotated AAL2 handle. |
| 3 AAL2 access | Valid identity, live same-subject session, exact factor/epoch and current AAL2 allow synthetic protected read/action. |
| 4 AAL1 deny | Valid enabled owner at AAL1 cannot read/write through HTML, RSC, handler or action. |
| 5 Local logout | A denied before expiry, cookie gone and B stays valid; provider confirms local revoke or evidence says unconfirmed while A stays denied. |
| 6 Global security revoke | A and B locally denied before expiry, epoch advanced, remote denied separately confirmed. Failure injection stays suspended and reports pending. |
| 7 Out-of-band provider logout | Revoke A provider session from separate authorized control; test original A before JWT expiry. Deny even if getUser still identifies owner; B unchanged when scope targets A only. |
| 8 Password-change invalidation | For mediated change, A/B denied before provider change returns; external change also challenged with old JWT before expiry. Any stale success blocks release unless revised policy expressly approved. |
| 9 Factor removed/replaced | Old AAL2 bound to removed/replaced factor denied before JWT expiry, even if second factor remains; reactivation requires fresh approved challenge. |
| 10 Password recovery | Callback bound/one-use, unsafe/expired/used callback denied; reset retains factor, old sessions denied and fresh login+AAL2 needed. |
| 11 Lost factor | Inbox alone fails. Named independent custodian verifies synthetic proof, suspend/revoke, authorized re-enrollment and fresh AAL2; audit recorded. |
| 12 Suspended owner | Valid current provider AAL2 on suspended mapping denied in every path. |
| 13 Outage/verification failure | Inject getUser, session and factor endpoint failures individually; safe unavailable response, no cached allow or stale refresh resurrection. |
| 14 Direct bypass | Direct API/action/RSC calls, wrong owner or tampered IDs denied, cross-origin requests show zero effect. |

Also verify idle and absolute expiry using a controlled app clock, refresh keeps fixed deadlines, recent-MFA expiry prompts only step-up, and rotate vs revoke races do not resurrect local state. Repeat prototype and seven-width regressions from the original plan. Local mocks cannot substitute for hosted proof.

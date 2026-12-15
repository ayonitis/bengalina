# Phase 2 security threat model

Likelihood and impact H/M/L are design estimates before controls. P0 is release blocking until the listed verification passes. Asset, actor and path are identified per row. No production risk was tested.

| Risk | Asset / attacker and path | L/I | Control and evidence | Residual |
|---|---|---|---|---|
| P0 anonymous page | Admin data / visitor requests deep URL or Flight | H/H | Guard before JSX/data, no-store; test HTML/RSC/prefetch | Route drift |
| P0 anonymous API | Admin data / direct handler request | H/H | Handler and DAL guard; assert 401 and no query | New endpoint omission |
| P0 direct action | Mutations / visitor submits known action | H/H | Action and service authorization; exercise direct request with valid transport and no session | Framework change |
| P0 non-owner | Owner privilege / signed user calls admin | M/H | Exact issuer+UUID mapping; test valid non-owner AAL2 | Provisioning error |
| P0 owner AAL1 | Privilege / password holder skips MFA | M/H | Current independently verified AAL2 for every protected read/write; direct AAL1 matrix | MFA implementation bugs |
| P0 stolen token | Session / attacker reuses copied cookie or signed token | M/H | HttpOnly opaque handle, encryption, epoch, short lifetimes, rotation, step-up; revoked/expired/AAL1 replay tests | Active valid AAL2 cookie until revoke/expiry |
| P0 CSRF | Mutations / cross-origin browser submit | M/H | Trusted origin and CSRF proof, SameSite; login/logout/MFA/write checks | Same-origin XSS |
| P1 brute force | Availability/owner credentials / repeated sign-ins | H/H | Provider + shared app throttling by keyed account and network, alert; indistinguishable responses and bounded attempts | Distributed attempts or targeted lockout |
| P0 password reset abuse | Account / attacker requests or replays recovery | M/H | Uniform responses, verified callback and one-use purpose gate; expired/replayed/foreign callback tests | Compromised mailbox with separate factor required |
| P0 lost-factor abuse | MFA / caller impersonates owner | M/H | Offline independent identity proof and owner/operator checks, no email-only reset; synthetic recovery rehearsal | Social engineering |
| P0 stale session | Admin / change security state while JWT remains valid | M/H | App epoch + hosted proof, race tests and fresh MFA; no new writes after local revoke | Upstream detection SLA if explicitly accepted |
| P0 client bypass | Admin / edit browser storage/claims | H/H | Browser flags have demo effect only; tampered local state in production-mode test | Future mixed imports |
| P0 leaked service credential | Provider/PII / browser bundle/log/preview secret | M/H | No service-role key in normal app, narrow operator custody and redaction; artifact scanning | External operator compromise |
| P0 database escalation | Schema/data / runtime turns Auth into SQL authority | M/H | Distinct NOLOGIN owner, auth-specific scoped role and catalogue readonly; real grants/DDL tests | Managed role differences |
| P0 demo enabled | Real admin / deploying unsafe mode | M/H | Server environment deny by default, no fallback, production demo 404 and RSC test | Misclassified environment |
| P0 PII/token disclosure | Sessions/contact / cache, URL, telemetry | M/H | No-store, minimal DTOs, clean redirects, no secrets logging, Back/parallel user edge tests | Browser screenshot and authorized viewing |
| P0 wrong mapping | Owner / email/metadata/foreign project spoof | M/H | Immutable keyed owner record and pinned project token binding; test wrong issuer/sub/deactivated owner | Human identity verification error |
| P1 owner loss | Store operations / email and factor loss or attacker lockout | M/H | Offline continuity controls, alerts and independent custody drills; fail closed | Temporary downtime while verifying owner |

Reference controls, checked 2026-12-14: [OWASP ASVS](https://asvs.owasp.org/) · [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) · [Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

## Revised release blockers

Signed-but-revoked JWT, getUser-positive/session-dead, password changed outside Bengalina, stale aal2 after exact factor removal (even with another factor remaining), and refresh completing after local revoke are distinct P0 tests. Gate on fresh provider liveness plus exact factor match and current app epoch; deny on outage. Record local and remote revocation independently. Residual race between provider observation and a later upstream change must be characterized, with permission to release contingent on approved SLA and tests. Email-only/one-person lost-factor override remains release blocking. Audit writer cannot alter or purge history. No implementation or hosted risk test was performed in this revision.

# Hosted Supabase preflight

**Conditional pass for preparation. Hosted testing remains pending.**

| Check | Evidence |
|---|---|
| Project status and region | Read-only project connector returned ACTIVE_HEALTHY and ap-south-1 (Mumbai) for fggofmirjutnsenlvaxm. |
| Plan | Read-only organization connector returned free. No billing UI, payment method or metered settings were inspected. |
| Data API, automatic API grants and automatic RLS | Unverified individually. The connector does not expose the controls. |
| Auth providers and TOTP | Exact provider toggles, signup, anonymous sign-in and MFA settings unverified. Basic TOTP is documented on Free. |
| Email | Project SMTP configuration, allowed inbox and delivery unverified. Default SMTP is intended for testing, restricted to project-team addresses and documented at two messages per hour. Custom SMTP availability on Free does not establish zero-cost sender eligibility. |
| Synthetic user creation | Documented server-side administrative creation supports email auto-confirmation without sending mail. Existing dashboard/operator access and project behavior unverified. This can bootstrap an isolated fixture and does not prove recovery delivery. |

The browser automation failed at startup, and the web reader could not access the authenticated dashboard. Provider documentation describes capabilities rather than observed project settings. [Dashboard](https://supabase.com/dashboard/project/fggofmirjutnsenlvaxm) · [Pricing](https://supabase.com/pricing) · [API security](https://supabase.com/docs/guides/api/securing-your-api) · [TOTP MFA](https://supabase.com/docs/guides/auth/auth-mfa) · [Email](https://supabase.com/docs/guides/auth/auth-smtp) · [Admin createUser](https://supabase.com/docs/reference/javascript/auth-admin-createuser)

## Approval and test isolation

1. Inspect dashboard labels read-only for Data API, automatic grants, automatic RLS, providers, email, MFA and redirect allowlist. Preserve existing settings during inspection. Capture only labels and states.
2. Subject to separate owner approval, propose Data API off if unnecessary, automatic API grants off, automatic RLS on for new exposed tables, public signup and anonymous sign-in off, only required password Auth and TOTP enabled, and one exact isolated test callback. Automatic RLS is not evidence regarding existing tables. No blanket grants or auth schema exposure. Approve any setting, credential or database-side change individually before execution.
3. Approve a disposable local Node harness pinned to this project's HTTPS origin and a separate guarded Next.js test surface for app-level cases. Use synthetic fixtures. Node 24.16.0 is available and the Supabase SDK is absent. Approve an exact SDK pin in the harness, test-only publishable credentials when required, and narrowly scoped server-side liveness/factor evidence. Use separately controlled operator access for future synthetic user setup, with any elevated secret kept out of application runtime. The local Phase 1 database scripts must not target hosted. Free session pooler connectivity and TLS require later validation if needed.
4. Approve an eligible synthetic recovery mailbox and independent custodian and alternate. Do not add an app fixture to the Supabase team just for mail. Approve synthetic account creation and cleanup separately. No paid plan, card, add-on, SMS MFA or paid SMTP.

Core Free Auth permits provider probes in an approved standalone harness without changing current app files. All 14 acceptance cases cannot be completed with the existing demo alone. Preserve the full app-layer criteria in a separately approved isolated Next.js surface.

## Test-by-test readiness

No hosted cases executed. Use synthetic owner A/B sessions and a non-owner, with disposable TOTP. Capture sanitized timestamps, expected and observed result, scope, time relative to expiry and counts of protected reads/writes on denial.

| Case | Readiness and evidence still needed |
|---|---|
| 1 Password login | Provider probe after approved fixture setup. Correct owner pre-auth only and generic wrong/unknown failures require app evidence. |
| 2 Enroll and challenge | Confirm TOTP and approved synthetic enrollment. Wrong, expired and replayed denial plus actual verified AAL2 handle rotation. |
| 3 AAL2 allow | App harness and verified current subject, session, factor and epoch required. |
| 4 AAL1 deny | App harness. No protected payload or write across direct routes, RSC, handlers and actions. |
| 5 Local logout | Verify current app cookie/handle denied before expiry, B remains active and remote result separately evidenced. |
| 6 Global revoke | Verify both local sessions denied before expiry, epoch advanced, and remote outcome observed separately under success/failure. |
| 7 Provider-side logout | Independently revoke A and prove denial before token expiry even if identity lookup succeeds. |
| 8 Password change | Test mediated and out-of-band change against older sessions before expiry. |
| 9 Factor removal/replacement | Prove stale AAL2 denied while another factor survives. Re-enroll only under approved fresh challenge. |
| 10 Password recovery | Blocked on eligible hosted mailbox, exact callback approval and delivery proof. Verify one-use callback, factor retention and old-session denial. |
| 11 Lost factor | Blocked on independent owner verification, named custodians and synthetic rehearsal approval. |
| 12 Suspended owner | App mapping and guarded test surface required. Deny verified AAL2 while suspended. |
| 13 Verification outage | Controlled app harness fault injection for identity, liveness and factor checks. No cached allow or writes. |
| 14 Direct bypass | Separately approved guarded Next.js surface. Exercise unauthenticated, non-owner, wrong-origin and tampered inputs with zero disclosure or writes. |

## Specialist review

- Architect mapped Mumbai, local BFF isolation and hosted DB least privilege.
- Designer specified synthetic inboxes, concurrent browser profiles, MFA and recovery UX evidence.
- Implementer checked Node/SDK and standalone harness compatibility.
- QA mapped all 14 cases and denial evidence.
- Reviewer challenged exposure, settings inspection and control-plane membership risks.

Only this documentation was added. Project settings, database objects, application files and credentials were untouched. No SQL, auth tests, Git changes or deployment occurred.

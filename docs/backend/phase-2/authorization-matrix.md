# Authorization matrix

Verified 2026-12-14. The only current admin entry is app/admin/[[...sections]]/page.tsx:1–8, rendering components/admin.tsx. There are no current Route Handlers, Server Actions, auth middleware/proxy or privileged HTTP mutation APIs. All listed current operations are local. Tests below are future acceptance, not executed.

**P** means valid authenticated identity + enabled exact owner + active, unexpired epoch-matching session + verified **current AAL2**. **R** adds recent challenge for a security/destructive operation. Applies individually to reads and writes, including private RSC loader, endpoint and service. Denials: pages redirect anonymously/expired to login, owner AAL1 to MFA and non-owner to generic 403; missing/invalid API session 401, non-owner or insufficient AAL 403, provider/session store outage fail closed with safe 503. Actions use equivalent typed denials before fetch/write. No private JSX, payload or successful audit on denial. Unsupported/disabled routes and later operations return 404 or explicit unavailable with no data and no side effects.

| Route / operations | Current source | Proposed requirement and tests |
|---|---|---|
| /admin, /admin/overview | Admin routing :53–62, Overview :242+ reads demo metrics | P; verify anonymous/non-owner/AAL1 cannot read dashboard or prefetch payload; AAL2 minimal synthetic metrics only if scoped. |
| /admin/products | admin-management :28–179, :470–496 product list/editor, media preview, create/update/delete and variant edits | P read/upload/create/edit, R deletion/archive. Test cross-object IDs, tampered ownership, oversized media, direct action and no browser DB access. Business persistence deferred. |
| /admin/categories | admin-management :788–845 list/add/edit/delete | P read/save, R destructive; test invalid department/category and denied delete. |
| /admin/inventory | admin-management :629–665 variant/stock list and adjustment | P reads and adjustments, R when policy classifies adjustment high-risk; test stale version, invalid stock and denied writes. |
| /admin/orders | admin.tsx :624–749 table, Kanban, details/contacts and state/cancellation | P each read/transition, R cancellation; test private PII, direct order-ID lookup, forbidden transition and unauthorized drag/action. |
| /admin/promotions | admin-management :985–1018, :1138 onward coupon list/create/update/activation | P, R for approved destructive equivalents; test body role tampering and replay. |
| /admin/banners | admin.tsx :779–807, :907–918 banner and announcement edits | P for list/create/edit/activation; test direct calls and blocked untrusted links. |
| /admin/settings | admin.tsx :931+ popup/announcement settings and demo reset | P view/save, R for sensitive settings. Demo reset only in isolated demo, never a production reset route. |
| /admin unknown or extra segments | catch-all presently selects first segment | Explicit canonical allowlist; reject unsupported/extra path and validate normalized return URL; test direct, encoded and nested variants. |
| Proposed login, recovery request / callback | Browser flag :88–107, otherwise absent | Anonymous entry with rate/CSRF protections and validated one-use callback. Generic failures. Recovery-only purpose; no private reads. |
| Proposed MFA enroll/challenge/verify and logout | Absent | Verified enabled owner pre-auth (AAL1) for enrollment/challenge; no admin data. Post successful challenge verify current AAL2. Logout requires suitable local session and CSRF; idempotently clear cookies. Factor change R or offline break-glass. |
| Proposed auth operations and guarded test-only service entry | No current API/actions | Repeat exact checks at boundary and service entry. Direct action/handler invocation, replay, no-cookie, wrong subject and provider outage all denied. |
| Future database commands | server/db/environment.ts:84+ Phase 1 CLI only, runtime browse read-only | P/R decision before server query, private scoped login and privileged repository with immutable owner context. No browser SQL access, runtime role widening or Phase 3 CRUD in Phase 2. |

Test every row with anonymous, expired, revoked, disabled owner, valid non-owner AAL2, owner AAL1 and verified owner AAL2. Assert denied paths cause no row writes or PII leakage. Positive server writes for later business phases are contract cases only.

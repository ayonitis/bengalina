# Bengalina — Production Backend Master Roadmap

**Document type:** Master implementation roadmap and Codex execution contract  
**Project:** Bengalina — Bangladesh-wide, single-brand clothing ecommerce  
**Version:** 1.0  
**Prepared:** 12 December 2026  
**Status:** Planning baseline — implementation requires phase-by-phase approval  
**Owner:** Bengalina project owner  
**Primary project directory:** `D:\Projects\Websites\Bengalina`

---

## 1. Purpose and governing rule

This document is the durable source of truth for Bengalina's backend work. It is intended for both the project owner and Codex. It exists to prevent lost decisions, inconsistent implementation, security omissions, scope drift and premature launch claims.

**No backend implementation starts merely because this roadmap exists.** The project owner must explicitly approve each implementation phase. Codex must first inspect the current repository and the existing architecture documents, reconcile differences, and report its proposed scope before editing code.

This is a production-oriented roadmap, not a promise that a prototype is legally compliant, secure, payment-enabled or ready to accept real orders. Production readiness must be demonstrated by evidence and operational sign-off.

### Non-negotiable execution rules

1. Read this file and the architecture documents before every substantial backend task.
2. Inspect the actual repository, package versions, routes, data model and current behaviour before making assumptions.
3. Do not replace working frontend behaviour or redesign the storefront/admin unless the approved scope requires it.
4. Do not implement future phases early. Work only on the approved phase and its explicitly approved dependencies.
5. Do not invent provider API behaviour, credentials, legal obligations, delivery rates or business policies. Verify them from primary sources and record uncertainty.
6. Do not put secrets, real customer data, production credentials or private keys in source control, browser code, screenshots, logs or generated reports.
7. Do not use demo payment success, browser-local data or mock courier events as evidence of a production integration.
8. Never mark a phase complete based only on compilation. Provide automated tests, manual workflow evidence, security checks and a list of remaining risks.
9. Do not commit, push, deploy, migrate a production database, enable real payments or contact customers without explicit authorization.
10. Stop and ask for a decision when a requirement is ambiguous, contradictory, legally sensitive, financially consequential or cannot be verified safely. Do not silently guess.
11. Keep a decision log and update this roadmap when an approved decision changes.
12. Use one coordinated implementation owner for shared files. Specialists may review or work on isolated scopes, but must not make overlapping edits.

---

## 2. Product and business baseline

These decisions are currently established and should be treated as constraints unless the owner explicitly changes them.

| Area | Agreed baseline |
|---|---|
| Brand | Bengalina (working name; name, domain and trademark checks remain outstanding) |
| Business model | One brand's own store; not a marketplace |
| Market | Bangladesh |
| Delivery coverage | Nationwide from launch, subject to verifying serviceability and operational coverage for each address |
| Currency | BDT / ৳ |
| Store positioning | Accessible premium everyday clothing |
| Customer accounts | Guest checkout supported; customer accounts are not required for initial launch |
| Admin | One owner/admin account |
| Admin security | MFA required; authorization enforced on the server |
| Payment in prototype | Simulated only |
| Production payment | COD-first operational launch is the current direction; online gateway activation only after merchant approval, sandbox verification and owner sign-off |
| Primary gateway candidate | SSLCOMMERZ; not yet an approved production integration |
| Courier | Manual Pathao merchant-panel fulfillment initially; automation only after account/API access and verified contract |
| Database architecture | PostgreSQL through Supabase |
| Data access | Drizzle ORM with `node-postgres`, subject to validation against the existing architecture |
| Hosting direction | Next.js application on Vercel Pro; Supabase PostgreSQL/Auth/Storage; final region, backup and cost decisions remain open |
| Application architecture | Modular monolith; no premature microservices |
| Inventory | Variant-level (size/colour) stock and movement ledger |
| Checkout | Server-authoritative totals, coupon validation, stock holds and transactional order creation |
| Orders | Immutable order/product/price snapshots and explicit state transitions |
| Existing UI | Wave 1 storefront and admin prototype is the baseline to preserve |

### Storefront catalogue baseline

- Main departments: Men, Women, Accessories.
- Dynamic collections: New Arrivals, Best Sellers and Sale.
- Product examples include T-shirts, polo shirts, casual/formal shirts, jeans, trousers/chinos, hoodies/sweatshirts, jackets/outerwear, caps, tops, blouses, dresses, bags, belts and wallets.
- Existing prototype contains 30 demo products. Seed data must be reproducible and clearly marked as demo data.
- Product variants must represent sellable combinations such as size and colour. Stock is tracked per variant.

### Bangladesh checkout baseline

Checkout must support:
- Customer name and a validated Bangladeshi phone number.
- Division, district, area/upazila/thana as appropriate, and detailed address.
- Nationwide serviceability checks, not a Dhaka-only assumption.
- Delivery method/zone and a transparent, configurable delivery charge.
- Order summary with item prices, discounts, delivery fee and final payable amount.
- Clear payment method and delivery/returns information before order placement.
- Guest checkout without forcing account creation.

The location hierarchy and delivery fee rules must be data-driven and maintainable. Do not hardcode a brittle list of locations or assume every courier serves every location. Confirm address granularity, serviceability and fees against the selected courier/merchant account before launch.

---

## 3. Existing architecture to reconcile

The earlier Wave 2.1 architecture package is expected under:

`docs\architecture\`

It contains:
- `README.md`
- `architecture-overview.md`
- `technology-decisions.md`
- `database-schema.md`
- `entity-relationship-diagram.md`
- `checkout-and-order-flow.md`
- `api-contracts.md`
- `security-and-privacy.md`
- `integrations-bangladesh.md`
- `migration-strategy.md`
- `implementation-roadmap.md`
- `cost-estimates.md`
- `architecture-decisions.md`

Codex must verify which files exist and read them. If they conflict with this roadmap, do not silently choose one. Produce a conflict list and ask the owner to approve the resolution. This roadmap governs sequencing, security gates and execution discipline; detailed technical decisions remain subject to repository inspection and explicit approval.

The current architecture direction is:
- Next.js modular monolith.
- Supabase PostgreSQL, Auth and Storage.
- Drizzle + `node-postgres`.
- One owner account with MFA and server-side authorization.
- PostgreSQL-backed job table for expiry/reconciliation/retry work.
- Variant-level stock ledger, durable holds and immutable order snapshots.
- Gateway calls outside the database transaction, with server-side verification and reconciliation.
- SSLCOMMERZ as primary gateway candidate, ShurjoPay as a possible alternative.
- Manual Pathao fulfillment initially; REDX may be evaluated as an alternative.
- No microservices, Redis, mandatory customer accounts or automated courier integration at the outset.

---

## 4. Real-world operating model

Backend design must support the actual work Bengalina must perform every day, not just the happy path.

### 4.1 Product and catalogue operations
- Create, edit, archive and publish products.
- Manage product descriptions, SKU, category, images, price, cost, active status and SEO fields.
- Manage size/colour variants independently.
- Prevent sale of inactive, unavailable or out-of-stock variants.
- Preserve historical product/price snapshots on placed orders.
- Track who changed prices, costs, stock and product publication status.

### 4.2 Inventory operations
- Track available, reserved, committed and returned/damaged stock per variant.
- Record every adjustment as a stock movement with reason, actor, timestamp and reference.
- Prevent negative stock through database constraints and transaction-safe operations.
- Support receiving stock, manual corrections, order reservations, fulfilment, cancellation, return and restock.
- Provide low-stock thresholds and an auditable stock history.
- Do not let an admin edit a stock number without creating a traceable adjustment record.

### 4.3 Order operations
- Support COD and approved online payments.
- Provide explicit order states, payment states and fulfilment states; do not collapse them into one ambiguous status.
- Support owner review/confirmation policy for COD orders (owner decision still required).
- Handle cancellation, failed delivery, customer refusal, return, exchange and refund as separate business events.
- Preserve an immutable order timeline and actor/audit trail.
- Prevent duplicate orders from repeated clicks, retries or webhook deliveries.

### 4.4 COD and cash reconciliation
- Distinguish the amount the customer owes, the amount the courier collects, courier charges, remittance amount and amount actually received by Bengalina.
- Record courier consignment references, delivery outcome, collection amount, remittance batch/date and reconciliation status.
- Support partial/missing remittance, fees, failed delivery, return-to-origin and discrepancies.
- Never mark COD proceeds as received merely because a parcel is marked delivered.
- Require owner reconciliation before treating remitted funds as settled.

### 4.5 Nationwide delivery
- Maintain normalized Bangladesh address data or a controlled location dataset.
- Keep serviceability and delivery pricing configurable by provider/zone/weight or other confirmed provider rules.
- Store the address snapshot on each order so later address dataset changes do not rewrite historical orders.
- Initially allow manual courier booking and tracking-reference entry.
- Add courier API automation only after the merchant account, API documentation, authentication, rate limits, cancellation/return behaviour, webhook events and settlement model have been verified.
- Do not promise a delivery date or fee that has not been confirmed for the destination.

### 4.6 Customer support and promotions
- Search orders by safe identifiers and phone number with access controls.
- Record support notes without exposing sensitive payment credentials.
- Manage coupons with usage limits, expiry, eligibility, stacking rules and server-side validation.
- Keep promotional consent separate from order fulfilment communications.
- Provide a way to correct inaccurate customer contact/address information through a controlled workflow.

---

## 5. Security and reliability baseline

Security is a release requirement, not a later polish task. The implementation should use OWASP ASVS as a verification framework (target Level 2 controls where applicable to a public ecommerce application), OWASP API Security guidance and current OWASP Cheat Sheets. The exact control mapping must be documented and tested.

### 5.1 Identity, authentication and authorization
- One owner account initially; no public admin registration.
- MFA mandatory for the owner, with a secure recovery procedure.
- Strong password policy and secure recovery flow; no security-question authentication.
- Rate-limit login, recovery, OTP/MFA and sensitive operations.
- Use secure, HttpOnly, SameSite cookies and appropriate Secure settings in production.
- Revoke sessions on password reset, MFA reset, account compromise and explicit logout where supported.
- Enforce authorization on every server-side admin action and data access; hiding UI controls is not authorization.
- Re-authenticate for high-risk actions such as changing owner credentials, payment settings, secrets or destructive data operations.
- Record admin security events and sensitive mutations in an append-only audit trail.

### 5.2 Database and service privileges
Define and document separate identities for:
1. Application runtime.
2. Schema migration/deployment.
3. Backup and restore.
4. Human administration/break-glass operations.

The normal application runtime must not be a database owner, superuser or migration identity. Grant only the minimum required privileges. Document exact grants by schema/table/sequence/function. Migration credentials must never be exposed to runtime/browser code. Review Supabase RLS and database grants together; RLS is not a substitute for correct privileges.

### 5.3 Secrets and environments
- Separate development, test/staging and production projects and credentials.
- Keep all provider keys and database secrets in the hosting secret manager/environment configuration.
- Never prefix server secrets with public environment variable names.
- Never commit `.env` files containing secrets; maintain a safe `.env.example`.
- Rotate secrets on a documented schedule and immediately after suspected exposure.
- Document who can access production secrets and how access is revoked.
- Do not use production credentials in local development or automated tests.
- Ensure logs, error pages and diagnostics cannot reveal secrets or connection strings.

### 5.4 Personal data and privacy
- Create a data inventory: data item, purpose, lawful basis/consent need, system, recipients, retention period and deletion/anonymization rule.
- Collect only what checkout, delivery, payment, fraud prevention and support actually require.
- Publish clear privacy and cookie notices before production.
- Separate transactional messages from marketing consent.
- Define processes for access, correction, withdrawal/objection where applicable, deletion/anonymization and complaints.
- Encrypt data in transit and use managed encryption at rest; identify any additional field-level encryption needs for addresses/phone numbers.
- Define encryption key storage, rotation, access, backup and recovery before enabling field-level encryption. Losing a key must not silently destroy access to required business records.
- Restrict PII access by role and purpose; redact phone/address/payment details from application logs and analytics.
- Set retention schedules for abandoned checkouts, customer records, order records, logs, support notes and backups.
- Document processor/vendor sharing, cross-border processing and hosting location.
- Obtain Bangladesh-qualified legal advice on current privacy, consumer, ecommerce, tax and payment obligations before production. Do not treat this technical roadmap as legal advice or assume a draft bill is law.

### 5.5 Application and API security
- Validate every request on the server with schemas and strict size/type/range limits.
- Use parameterized queries/ORM-safe queries; never concatenate untrusted SQL.
- Apply CSRF protections to cookie-authenticated mutations.
- Restrict CORS to required origins; do not use wildcard credentials.
- Apply a restrictive Content Security Policy and security headers after testing compatibility.
- Prevent IDOR/BOLA by checking ownership/authorization for every resource.
- Rate-limit public endpoints, search, checkout, tracking, coupon validation and admin login.
- Protect against automated abuse, enumeration, scraping and denial-of-service with sensible throttles and provider-level controls.
- Avoid returning stack traces, internal IDs or sensitive fields to public clients.
- Use safe error responses and structured server-side logging with request/correlation IDs.
- Validate uploads by MIME/content, file size, dimensions and allowed formats; randomize object names; prevent executable content; use private buckets for private files and signed access where appropriate.
- Keep dependencies updated; run dependency, secret and static analysis scans in CI.
- Do not add unnecessary third-party scripts or trackers.

### 5.6 Payment security
- Never store card numbers, CVV or raw payment credentials.
- Treat browser redirects and client-supplied “success” states as untrusted.
- Initiate payments on the server using a server-generated unique transaction reference.
- Verify every payment server-to-server with the gateway's official validation API.
- Compare transaction reference, order reference, amount, currency, merchant identity and final status against the pending payment record.
- Verify webhook/IPN authenticity as supported by the provider; also perform server-side transaction validation.
- Make webhook processing idempotent and safe under duplicate, delayed and out-of-order events.
- Do not mark an order paid until verification is complete and committed.
- Store gateway references and minimal response metadata, not sensitive card data.
- Implement reconciliation for timeouts, missing callbacks, gateway outages and late success after stock reservation expiry.
- A payment received after an order/hold is no longer valid must enter a controlled exception/refund review flow; do not silently revive the order or oversell stock.

### 5.7 Backups, recovery and observability
- Define RPO (acceptable data loss) and RTO (acceptable recovery time) with the owner before production.
- Configure automated backups and point-in-time recovery where available and justified.
- Keep backup credentials separate from application runtime.
- Encrypt backups and restrict access.
- Perform and document an actual restore drill before launch and periodically thereafter.
- Monitor application errors, failed jobs, payment exceptions, inventory anomalies, suspicious admin activity, backup health and provider availability.
- Alert the owner on high-impact failures; do not rely on someone checking logs manually.
- Create incident response steps: contain, revoke/rotate credentials, preserve evidence, assess data exposure, restore service, communicate and document lessons.
- Define a rollback plan for application releases and database migrations.

### 5.8 Operational security
- No destructive production migrations without a reviewed backup and rollback/recovery plan.
- Use additive/expand-contract migrations for risky schema changes.
- Require review for SQL that deletes, rewrites or backfills production data.
- Keep an audit log for admin actions, stock changes, price/cost changes, order state changes, refunds and payment configuration.
- Keep system clocks consistent and store timestamps in UTC; render local Bangladesh time in the UI.
- Ensure logs and analytics never become an alternate store of sensitive personal data.

---

## 6. Critical domain rules that must be tested

### 6.1 Money
- Store money in integer minor units (poisha) or a rigorously defined fixed-precision decimal strategy; never use binary floating point for financial arithmetic.
- Store currency explicitly (`BDT`).
- Calculate all totals on the server from authoritative prices and validated rules.
- Snapshot unit price, discount, tax if applicable, delivery fee and total on the order.
- Define rounding rules once and test them.
- Price/cost changes after an order must not alter historical orders.
- Gross profit and net profit must not be confused. Net profit requires expense data and accounting rules.

### 6.2 Inventory reservations
The architecture proposal used a **20-minute online payment hold** and a **24-hour COD hold** as starting values. These are provisional policy values, not immutable facts. Make them configurable and have the owner approve them before live use.

Implement:
- Atomic reservation of variant quantities.
- Transaction-safe locking/conditional updates to prevent overselling.
- A unique reservation/order relationship.
- Expiry jobs with leases, retry and idempotent release.
- Consistent locking between checkout, payment finalization, expiry, cancellation, returns and admin adjustments.
- Safe handling of payment success arriving after expiry.
- COD confirmation rules when the hold is near expiry.
- Tests with concurrent requests proving stock cannot become negative or be sold twice.

### 6.3 Background jobs
A PostgreSQL job table is the initial direction. The implementation must specify:
- How jobs are scheduled and how often.
- Atomic claiming (e.g. safe row locking/claim semantics).
- Lease duration, lease renewal, timeout and fencing against stale workers.
- Retry policy with bounded exponential backoff and jitter.
- Dead-letter/terminal failure state and operator replay procedure.
- Idempotency for each job type.
- Monitoring, alert thresholds and failed-job dashboard/operations.
- Behaviour during deploys, worker restarts and prolonged provider outages.

Do not assume a Vercel request or cron invocation is a durable worker. Validate the actual hosting execution limits and choose a reliable worker/scheduler arrangement. Do not add Redis unless evidence shows PostgreSQL-backed jobs are insufficient.

### 6.4 COD order and settlement
Model separately:
- Order payment due.
- Courier collection expected.
- Courier collection confirmed.
- Courier fees/adjustments.
- Remittance expected.
- Remittance received.
- Reconciliation completed or discrepancy opened.

A delivered status is not proof that funds reached Bengalina. Provide manual reconciliation until reliable automation is verified.

### 6.5 Order state model
Document allowed transitions and reject illegal transitions server-side. Keep separate dimensions for:
- Order lifecycle.
- Payment lifecycle.
- Fulfilment/courier lifecycle.
- Return/refund lifecycle.

Every transition must record actor/source, timestamp, previous state, new state and reason. Webhook retries must not duplicate side effects.

---

## 7. Phased implementation roadmap

Each phase has a deliverable, a verification gate and a stop point. Codex must not start the next phase automatically.

### Phase 0 — Repository and architecture reconciliation
**Goal:** Establish exactly what exists and resolve contradictions before code changes.

Deliverables:
- Repository inventory and current architecture diagram.
- Read/reconcile all `docs/architecture` files with this roadmap.
- Dependency/runtime/version audit.
- Current UI/backend data-flow map.
- Data classification and threat model.
- Open decisions and risk register.
- Final proposed schema and migration sequence.
- Phase 1 implementation plan and acceptance criteria.

Gate:
- Owner approves architecture conflicts, environment strategy, database region/cost assumptions and Phase 1 scope.
- No application code changes in this phase.

### Phase 1 — Secure environment and database foundation
**Goal:** Establish a safe, repeatable PostgreSQL foundation.

Deliverables:
- Separate development, test/staging and production configuration plan.
- PostgreSQL schema and reviewed SQL migrations.
- Explicit DB role/privilege matrix.
- Drizzle schema and migration workflow.
- Foreign keys, unique constraints, check constraints and indexes.
- Idempotent demo seed for the existing 30 products and variants.
- No demo customer/order/payment records copied into production.
- Migration rollback/recovery guidance.
- Automated migration and seed tests.
- Backup configuration and a documented restore drill in non-production.

Gate:
- Migration is repeatable on a clean database.
- Constraints reject invalid data.
- Runtime role cannot perform migration/owner-only operations.
- Restore test succeeds.
- Existing storefront/admin still works against the approved development data path.

### Phase 2 — Owner authentication and admin authorization
**Goal:** Secure the single-owner admin surface.

Deliverables:
- Supabase Auth configuration and owner bootstrap process.
- Mandatory MFA and safe recovery plan.
- Server-side session verification and authorization guards.
- Admin route/API protection.
- Secure cookie/session settings.
- Login/recovery throttling.
- Audit events for login, MFA, session and privileged changes.
- No public admin registration.
- Tests for unauthenticated access, unauthorized actions, session expiry and recovery edge cases.

Gate:
- Direct API requests cannot bypass admin UI restrictions.
- MFA is enforced in the intended production configuration.
- No secrets are exposed to the browser.

### Phase 3 — Catalogue, media and product administration
**Goal:** Move catalogue management from browser-only demo state to persistent backend data.

Deliverables:
- Product, category, collection, SKU and variant persistence.
- Product price and cost history/audit.
- Image upload/storage policy and validation.
- Draft/published/archived lifecycle.
- Search/filter/sort/pagination API contracts.
- Admin product CRUD integrated with the existing UI.
- Reproducible seed data.
- Tests for validation, permissions, upload abuse and historical order independence.

Gate:
- Product changes persist across sessions/devices.
- Public API exposes only published and safe fields.
- Admin mutations require owner authorization.

### Phase 4 — Variant inventory and stock ledger
**Goal:** Prevent overselling and make every stock movement traceable.

Deliverables:
- Variant-level inventory balances and stock movement ledger.
- Receiving, adjustment, reservation, commitment, cancellation and return operations.
- Low-stock thresholds.
- Transaction-safe inventory services.
- Concurrency tests using real PostgreSQL.
- Admin stock history and adjustment reason.
- Reconciliation checks between ledger and current balance.

Gate:
- Concurrent checkout tests cannot oversell.
- No negative stock can be committed.
- Every adjustment has an actor, reason and reference.

### Phase 5 — Checkout, orders and COD operations
**Goal:** Create reliable real orders without online gateway dependency.

Deliverables:
- Guest checkout API.
- Bangladesh address and nationwide delivery-zone/serviceability model.
- Server-side pricing, coupon, stock and delivery-fee calculations.
- Idempotent order creation and duplicate-submit protection.
- Transactional order creation and stock holds.
- Configurable online/COD hold duration and expiry worker.
- Order/payment/fulfilment state machines.
- Owner COD confirmation policy (only after owner decision).
- Manual courier consignment fields and order timeline.
- COD collection/remittance ledger and reconciliation workflow.
- Customer receipt/order tracking with privacy-preserving access token or equivalent.
- Cancellation, failed delivery, return and refund workflow definitions.
- Integration tests for normal and failure paths.

Gate:
- A complete COD order can be created, fulfilled manually, marked delivered and reconciled without falsifying payment status.
- Guest tracking does not reveal another customer's order.
- Duplicate submissions do not create duplicate orders or reservations.
- Nationwide location handling is verified against the selected operating model.

### Phase 6 — Payment gateway integration (sandbox first)
**Goal:** Integrate online payment safely without trusting browser redirects.

Deliverables:
- Provider account and sandbox credentials configured outside source control.
- Gateway adapter isolated behind a provider interface.
- Server-side payment session initiation.
- IPN/webhook endpoint and authenticity checks supported by provider.
- Server-to-server transaction validation.
- Amount/currency/order/reference/merchant checks.
- Idempotent payment event storage and processing.
- Reconciliation jobs for missing callbacks and uncertain outcomes.
- Late payment after hold expiry exception workflow.
- Simulated success/failure tests plus real sandbox end-to-end tests.
- Refund/void capability and operational limitations documented.

Gate:
- No order is marked paid based solely on a browser redirect.
- Duplicate, forged, delayed, out-of-order and mismatched callbacks are safely rejected or reconciled.
- Owner approves fees, settlement terms, refund process and production merchant activation separately.

### Phase 7 — Nationwide courier operations and optional automation
**Goal:** Support real fulfilment across Bangladesh.

Deliverables:
- Verified provider serviceability and delivery-fee configuration.
- Manual booking workflow and courier reference/tracking capture.
- Pickup/dispatch/attempted/delivered/failed/returned states.
- COD collection and remittance reconciliation.
- Provider terms, service limitations, claims and return handling recorded.
- Optional API integration only after merchant access and official docs are verified.
- If automated: secure credential storage, request signing/authentication, rate limiting, webhook verification, idempotency, retry and reconciliation.

Gate:
- Test shipments across representative locations are successful.
- Delivery fees and coverage are confirmed with the actual merchant account.
- COD settlement can be reconciled.
- No automated integration is enabled based on unofficial endpoints or copied community code.

### Phase 8 — Admin operations, reporting and business controls
**Goal:** Give the owner reliable operational visibility.

Deliverables:
- Dashboard backed by real database aggregates.
- Product, variant, inventory, order, payment, coupon, banner and settings management.
- Order list/Kanban with valid transition rules.
- Sales, discounts, delivery costs, gateway fees, COD remittance and refunds reporting.
- Gross profit reporting using product cost snapshots.
- Expense capture and accounting assumptions before any net-profit claim.
- CSV export with permission checks and audit logging.
- Operational exception queues: failed jobs, payment exceptions, COD discrepancies, stock discrepancies and returns.

Gate:
- Metrics reconcile to underlying records.
- Dashboard labels distinguish gross sales, collected cash, gateway settlement, gross margin and net profit.
- Exports do not expose unnecessary personal data.

### Phase 9 — Privacy, compliance and production readiness
**Goal:** Complete operational, security and legal review before live customers.

Deliverables:
- Privacy notice, terms, delivery, cancellation, returns/exchange, refund and contact policies reviewed by qualified local counsel.
- Data inventory, retention schedule, consent records and data-subject request workflow.
- Tax/VAT/trade licence/business documentation review by qualified local professionals.
- Gateway and courier merchant agreements verified.
- Threat model and OWASP ASVS control matrix with evidence.
- Dependency/secret/static analysis scans.
- Dynamic security testing and independent review.
- Rate-limit and abuse testing.
- Load/performance testing for realistic traffic.
- Backup restore and disaster recovery exercise.
- Incident response and credential rotation runbook.
- Monitoring and alerting.
- Production migration, rollback and release checklist.
- Customer support and COD reconciliation procedures.

Gate:
- All critical/high security findings resolved or explicitly accepted by the owner with mitigation.
- Legal/business prerequisites confirmed by qualified parties.
- Recovery test and operational rehearsal pass.
- Owner gives explicit production launch approval.

### Phase 10 — Controlled launch and post-launch operations
**Goal:** Start with controlled exposure and maintain reliability.

Deliverables:
- Production deployment and database migration under explicit approval.
- Real payment activation only after gateway sign-off.
- Nationwide delivery coverage and fees published only where verified.
- Initial order-volume and error monitoring.
- Daily reconciliation of COD, gateway settlements, refunds and stock.
- Incident/rollback readiness.
- Weekly review of conversion, failed checkout, delivery failure, returns, stockouts and customer complaints.
- Prioritized backlog based on real customer and operational evidence.

Gate:
- Launch success measured against agreed operational metrics, not merely “site is live”.
- Post-launch issues are triaged and recorded; risky changes use the same review process.

---

## 8. Testing strategy and minimum evidence

Every phase must include tests at the correct layer.

### Required test categories
- Unit tests: money arithmetic, coupon rules, state transitions, phone/address validation, permissions.
- Integration tests: PostgreSQL constraints, transactions, migrations, jobs, storage and provider adapters.
- Concurrency tests: simultaneous checkout, reservation expiry, payment finalization and admin stock adjustment.
- Security tests: unauthenticated access, authorization bypass, IDOR/BOLA, CSRF, rate limiting, input abuse, upload validation, secret leakage and webhook forgery.
- End-to-end tests: customer browse-to-order and owner order-to-fulfilment/reconciliation workflows.
- Failure tests: database timeout, worker crash, duplicate webhook, delayed payment, gateway outage, courier outage, retry exhaustion and restore.
- Regression tests: preserve the current responsive storefront and admin flows.

### Required evidence in each phase report
1. Exact files created/changed.
2. What each specialist actually contributed.
3. Commands run and their real exit status.
4. Test names, counts and pass/fail results.
5. Build, lint and typecheck results.
6. Security checks performed and findings.
7. Manual scenarios tested, browser/device widths where relevant.
8. Known limitations and residual risks.
9. Database migration/rollback status.
10. Explicit statement of what was not tested.
11. Whether any external service was mocked, sandboxed or live.
12. Recommendation: pass, conditional pass or blocked.

A passing build is not a passing security review. A mocked payment is not a verified gateway integration. A successful local test is not proof of production backup/recovery.

---

## 9. Codex team workflow and responsibilities

Use the existing five specialist agents where available:

1. **`frontend_architect`** — owns architecture consistency, domain boundaries, data flow, API contracts, migration safety and technical decision records.
2. **`ui_ux_designer`** — checks that backend workflows fit the existing customer/admin experience, identifies missing operational states and prevents confusing or unsafe user flows. Do not redesign without scope.
3. **`frontend_implementer`** — implements only the explicitly assigned, approved code scope; coordinates shared interfaces and avoids overlapping file edits.
4. **`qa_tester`** — independently designs/runs tests, including negative, concurrency and failure-path scenarios; reports actual evidence.
5. **`code_reviewer`** — independently reviews security, correctness, data integrity, authorization, performance, maintainability and scope compliance.

### Team Lead requirements
- The main Codex agent is Team Lead and the only point of contact.
- Delegate meaningful, non-overlapping tasks to all five agents for substantial phases.
- The Team Lead owns integration, resolves conflicts and ensures no agent silently expands scope.
- Do not claim an agent contributed unless it actually did.
- Do not let specialists spawn more agents unless explicitly authorized.
- Have QA and code review inspect implementation independently, not merely repeat the implementer's summary.
- If a specialist is unavailable, report that limitation and do not fabricate participation.

---

## 10. Required project documentation

Maintain these documents in the repository:

- `docs/backend/MASTER-ROADMAP.md` — this document.
- `docs/backend/DECISION-LOG.md` — dated decisions, options, owner approval and consequences.
- `docs/backend/OPEN-QUESTIONS.md` — unresolved business, provider, legal and technical questions.
- `docs/backend/THREAT-MODEL.md` — assets, trust boundaries, threats, mitigations and residual risks.
- `docs/backend/DATA-INVENTORY.md` — personal/business data, purpose, access, retention and deletion.
- `docs/backend/DB-PRIVILEGES.md` — database identities and exact grants.
- `docs/backend/OPERATIONS-RUNBOOK.md` — jobs, alerts, reconciliation, backup, restore and incident steps.
- `docs/backend/SECURITY-CONTROLS.md` — OWASP control mapping and evidence.
- `docs/backend/RELEASE-CHECKLIST.md` — pre-production and launch gates.

If architecture docs already contain equivalent material, link to and maintain one canonical version rather than creating conflicting duplicates.

At the end of every phase, update:
- Roadmap phase status.
- Decision log.
- Open questions.
- Architecture/API/schema documents affected.
- Test and security evidence.

---

## 11. Owner decisions still required

Do not silently decide these:

1. **COD confirmation:** Does every COD order require manual owner confirmation, or only high-risk/flagged orders?
2. **Delivery pricing:** Flat rate, zone-based rate, provider quote, weight-based pricing, or a combination? What should the customer see before order placement?
3. **Delivery promises:** What delivery estimates can Bengalina operationally commit to by location?
4. **Returns/exchanges:** Allowed window, unworn/tag conditions, who pays return delivery, exchange stock handling and refund timing.
5. **Cancellation:** Which order states can customers cancel directly and which require owner approval?
6. **Payment activation:** When to activate online payment, which gateway contract/fees/settlement terms are accepted, and who handles refunds.
7. **Courier operations:** Pathao merchant approval, COD remittance schedule/fees, return-to-origin fees, claims and serviceability.
8. **Data hosting:** Approved hosting/database region and any cross-border transfer restrictions after legal review.
9. **Recovery targets:** RPO, RTO and acceptable backup/monitoring budget.
10. **Accounting:** Whether tax/VAT, gateway fees, courier fees, packaging, returns and other costs will be captured for profit reports.
11. **Customer communications:** SMS/email provider, transactional templates, consent and budget.
12. **Business/legal readiness:** Trade licence, tax/VAT, consumer policy, privacy and other applicable requirements confirmed with qualified Bangladesh professionals.

Record the selected answer, date, approver and downstream impact in `DECISION-LOG.md`.

---

## 12. Initial priority and recommended sequence

The correct order is not “build every endpoint quickly”. It is:

1. Reconcile architecture and decisions.
2. Establish secure environments, database roles and migrations.
3. Secure owner authentication and authorization.
4. Persist catalogue and variants.
5. Build the stock ledger and concurrency-safe reservations.
6. Build checkout, order lifecycle and COD operations.
7. Integrate online payments in sandbox and reconcile exceptions.
8. Operationalize nationwide delivery and COD remittance.
9. Complete admin reporting and business controls.
10. Complete security, legal, recovery and operational launch gates.
11. Launch under explicit owner approval.

Do not integrate payments before the order, inventory, idempotency and reconciliation foundations are correct.

---

## 13. Current research references and verification notes

The following primary or standards references informed this roadmap. Codex must re-check current versions and terms before implementation; provider contracts and regulations can change.

### Bangladesh
- Bangladesh Laws (official legislation portal), Consumers' Right Protection Act, 2009: http://bdlaws.minlaw.gov.bd/act-1014.html
- SSLCOMMERZ integration documentation: https://sslcommerz.com/integration-document/
- SSLCOMMERZ developer documentation: https://developer.sslcommerz.com/docs.html
- SSLCOMMERZ sandbox: https://sandbox-gw.sslcommerz.com/
- Pathao Courier service information: https://pathao.com/courier/
- Pathao Merchant Panel: https://merchant.pathao.com/

### Security and engineering
- OWASP Application Security Verification Standard: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP API Security Project: https://owasp.org/www-project-api-security/

### Verification notes
- SSLCOMMERZ documentation describes IPN and server-side transaction validation. The integration must validate the transaction, amount and currency against Bengalina's own pending payment record; do not trust a redirect or callback payload alone.
- Pathao publicly describes nationwide delivery and COD services, but actual merchant eligibility, serviceability, rates, COD remittance, return fees, API access and terms must be verified against Bengalina's approved merchant account and current contract.
- Do not rely on unofficial courier API wrappers or community code as the source of truth for production integration.
- Bangladesh legal requirements may involve consumer protection, digital commerce, privacy/data protection, tax/VAT, payment and business licensing. This roadmap does not determine the current legal position. Obtain qualified local advice and verify enacted laws, rules and effective dates from official sources before launch.
- Do not copy fee figures from old architecture research into production configuration without a current written provider quote.

---

## 14. Codex master execution instruction

The following instruction applies whenever Codex is asked to work on Bengalina backend tasks:

> You are the Bengalina backend implementation team. The project owner is the sole approver of scope and production actions. Read `docs/backend/MASTER-ROADMAP.md`, all relevant `docs/architecture/` documents, the decision log and open questions before acting.
>
> First inspect the real repository and report the current state. Identify conflicts, missing decisions, risks and dependencies. Do not assume that documentation matches the code.
>
> Work only on the exact phase explicitly approved by the owner. If the owner has not approved implementation, remain in planning/review mode and do not modify application code. Do not advance to another phase without a new explicit approval.
>
> Use the five named specialists for substantial work, with non-overlapping responsibilities and independent QA/security review. The Team Lead is the single point of contact and owns integration.
>
> Treat security, privacy, financial correctness, inventory integrity, idempotency, observability, backup/recovery and real-world operations as acceptance criteria. Test negative, concurrent, delayed, duplicate and failure cases—not only the happy path.
>
> Never trust client-side prices, stock, coupon results, admin visibility, payment redirects or webhook payloads without server-side validation. Never expose service-role keys or provider secrets to the browser. Never store card data. Never allow negative inventory or duplicate financial side effects.
>
> Verify current official provider documentation, account-specific contracts and applicable legal requirements. Clearly label mocked, sandboxed and live integrations. Never invent API endpoints, fees, policies or legal conclusions.
>
> Preserve the current storefront/admin experience unless the approved scope explicitly changes it. Keep demo data separate from production data.
>
> Do not commit, push, deploy, run production migrations, activate real payments, contact customers or make irreversible changes without explicit owner authorization.
>
> At completion, provide the full evidence report defined in Section 8, update the project documentation and mark the phase as pass, conditional pass or blocked. State what remains incomplete. Do not claim production readiness unless every applicable launch gate has passed and the owner has approved launch.

---

## 15. Roadmap status tracker

Update this table only when evidence supports a status change.

| Phase | Status | Owner approval | Evidence / notes |
|---|---|---|---|
| Phase 0 — Reconciliation | Conditional pass | Phase 1 approval pending | [Phase 0 evidence](phase-0/phase-0-final-report.md). Architecture and environment decisions await owner approval. |
| Phase 1 — Database foundation | Pass | Phase 1 approved | [Local PostgreSQL foundation and evidence](phase-1/phase-1-final-report.md). Phase 2 requires separate approval. |
| Phase 2 — Owner auth/security | Offline harness passed. Main repo owner guard implemented and offline-tested. | Local backend approved. Supabase operations are owner-managed. | [Portfolio demo delivery](phase-2-zero-cost/portfolio-demo-delivery.md). The private PostgreSQL owner/session schema, least-privilege reader and digest-only adapter passed 8 isolated PostgreSQL tests. The server-side provider evidence adapter and guard passed 8 mock-provider tests in addition to the existing 18 offline tests. All 4 Phase 1 and 8 Phase 2 PostgreSQL regressions passed. A live authoritative source for session liveness and exact factor binding remains unverified. Secure route wiring remains pending. |
| Phase 3 — Catalogue/media | Local storefront catalogue reads passed | Local catalogue integration approved | Shop, collection and product detail use the Phase 1 PostgreSQL runtime in explicit PostgreSQL mode. 5 catalogue tests, 4 Phase 1 database regressions and 26 offline tests passed. Admin writes remain pending. |
| Phase 4 — Inventory ledger | Local checkout reservation and release verified | Local guest checkout approved | Existing ledger applies COD holds atomically. Expiry releases stock once. Fulfilment, returns and admin inventory operations remain pending. |
| Phase 5 — Checkout/orders/COD | Local COD guest checkout and token-protected receipts verified | Local guest checkout approved | 8 guest checkout integration tests, 5 catalogue tests, 4 Phase 1 regressions and 26 offline tests passed. Owner-confirmed fulfilment and hosted operation remain pending. |
| Phase 6 — Payment gateway | Not started | Required | |
| Phase 7 — Nationwide courier | Not started | Required | |
| Phase 8 — Admin/reporting | COD order operations verified locally with offline provider fixtures | Local order operations approved | 7 admin PostgreSQL tests and existing offline, guest-order, catalogue and database regressions passed. The admin orders route denies access until an authoritative provider source is wired. Reporting remains pending. |
| Phase 9 — Production readiness | Not started | Required | |
| Phase 10 — Controlled launch | Not started | Required | |

**Current instruction:** Start with Phase 0 only. Do not implement Phase 1 until Phase 0 is reviewed and the owner explicitly approves it.

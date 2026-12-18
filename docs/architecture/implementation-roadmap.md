# Implementation roadmap

Explicit architecture approval precedes Wave 2.2. Each wave ships only its acceptance scope into an isolated environment. Restore, payment and privacy gates apply before real customer traffic.

| Wave | Scope and dependencies | Deliverable, owner and acceptance | Main risks and test gates |
|---|---|---|---|
| 2.2 | Data foundation after blueprint approval | Architect and implementer deliver migrations, private roles, schema constraints, repeatable seed and disposable restore. QA and reviewer inspect constraints and environment isolation. | Apply fresh and previous-schema upgrades, verify unauthorized role access fails, restore seed + media inventory and compare expected counts. |
| 2.3 | Owner auth after 2.2 | Architect selects SSR identity boundary; implementer integrates login/logout and recovery; designer reviews expired/denied states. | QA verifies MFA, disabled signup, direct action denial, revoke/recovery, throttles and CSRF. Reviewer signs off token lifecycle. |
| 2.4 | Catalogue and media after 2.2–2.3 | Implementer connects server reads and admin catalogue/image mutations; designer verifies visual parity. | Stable slugs, all collections and search, cache invalidation after publish, reject malicious/big media, verify variants and unpublished access. |
| 2.5 | Inventory after 2.4 | Implementer ships variant inventory ledger and versioned adjustments; architect reviews lock order and indexes. | QA runs concurrent writes/last unit, negative stock, deadlocks, ledger balance, adjustment reason and permissions. |
| 2.6 | Checkout and COD after 2.5 | Implementer ships quote, idempotent order creation/holds and owner COD confirmation. Designer reviews repricing and mobile errors. | API and real-DB tests for tampered amounts, repricing, coupon contention, deduplication, deadline and rollback. QA verifies guest receipt/lookup redaction and existing UI. |
| 2.7 | Online payments after 2.6 and merchant sandbox | Implementer adds hosted adapter, verification, reconciliation/exception and refund sandbox. Architect and reviewer approve transaction and egress assumptions. | Fault inject accepted-but-timeout, duplicate callback, stale job, mismatched binding, late payment, refund timeout and limit. No online go-live until gate passes. |
| 2.8 | Courier and tracking after 2.6; coordinate with 2.7 COD reconciliation | Start manual Pathao shipment/tracking/remittance. Implementer adds adapter only with approved contract. Designer validates status UX. | QA checks zone fees, duplicate creation, handoff/returns, out-of-order status, tracking redaction and COD delivered vs paid/remitted. |
| 2.9 | Hardening and deployment after accepted dependencies | Architect and owner review SLA, policies, costs, recovery and business approvals. Implementer prepares staged release and rollback. Reviewer and QA sign off. | Repeat test/lint/typecheck/build, 7-width journeys, auth and security regression, sandbox reconciliation, load, backup restore, accessibility, canary and rollback drill. |

## Testing approach

- Unit tests cover exact poisha math, deterministic discount allocation, normalization, coupon boundaries and independent status transitions.
- Migration/integration suites run against disposable real PostgreSQL with separate connections and synchronization barriers. Assert a single winner on the last unit and coupon use, verify inventory ledger/reconciliation after commit, release and concurrent admin adjustments.
- API contract tests target every auth tier, malformed shapes, authorization by resource, idempotency/changed payload, token loss recovery, throttling, limits and safe errors.
- Sandbox/adapter tests use synthetic customers and signed or authenticated fixture evidence. Simulate replay, mismatch, reordered event, crashed worker, lease renewal/reclaim, pre-deadline capture discovered after release and refunds. Verify financial and inventory reconciliation after a restore.
- Browser regression runs preserve responsive Wave 1 storefront/admin behavior, purchase progress, hosted handoff, accessible pending/expired states, COD and redacted tracking. Keep live merchant and courier pilots behind explicit business approval.

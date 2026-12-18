# Migration from Wave 1

Keep the current Bengalina layout, routes and user flows as the integration baseline. Perform the migration in independently testable waves. Production launch is a deliberate environment cutover after inventory, auth and checkout gates pass.

## Verified prototype behavior and replacement

| Current behavior | Target behavior |
|---|---|
| `app/layout.tsx` mounts `DemoProvider` for storefront and admin | Route server pages and services provide authoritative data. Keep an isolated test/demo harness during rollout and remove production dependency on the provider after the last feature moves |
| `lib/storage.ts` validates the versioned `bengalina-demo-v1` snapshot used by `lib/demo.tsx` | Guest bag and wishlist get separate small schemas containing identifiers and quantities only. Popup frequency and UI preferences can remain local. No order, customer, admin, stock or coupon source of truth remains in browser storage |
| Client catalogue filtering, search and selection in `components/store.tsx` | Preserve collection URLs, filter query semantics and visual components. Read published catalogue and product details from server data. Use query contracts for search, filters and paging, and fresh stock checks for product options when needed |
| `placeOrder`, `couponQuote`, `cartItems`, `deliveryFee` derive checkout in the browser | Server services normalize inputs and verify authoritative amounts, variant quantity, coupon eligibility and shipping fee. Keep only provisional display calculations locally. Preserve current selection when a changed quote needs customer confirmation |
| `OrderPage` accepts a temporary receipt flag from `sessionStorage`, and `Track` compares order reference and phone against the demo snapshot | Authorize a receipt with a high-entropy scoped capability in a secure cookie, or an equivalent verified lookup grant. Preserve the tracking entry point with a rate-limited verification flow, a generic failure result and a minimal private response |
| Admin uses `bengalina-admin` in session storage. Metrics and mutations depend on the shared state | Owner auth gates both rendering and command entry. Read metrics through server queries and retain table, form and board views. Replace generic `update` calls with explicit authorized commands, showing current server state after conflicting edits |
| Admin media previews can reside in the snapshot and seed product images live under `public/images` | Validated quarantine/publish media flow in Supabase Storage. Keep local development assets for fixtures. Production uses reviewed assets, ordered metadata and stable media URLs |

## Type and data mapping

- Product demo IDs are generated from product name and serve as route slugs. Preserve the slug when approved and add an immutable primary key. Seed variant IDs such as `sand-m` repeat across products. Use a generated primary key plus unique SKU and a per-product color/size uniqueness rule. Map old references with the composite `(productId, variantId)`, never variant ID alone.
- Resolve category by department and normalized slug, then reference its database ID. Validate that category choices match department rules. Map New Arrival and Best Seller through separate memberships, with sale derived from active selling price or offer policy.
- Demo `price`, `cost` and `salePrice` are whole BDT numbers. Convert reproducibly to exact BDT minor units. Format with currency explicitly. Exclude costs and exact private inventory from public DTOs except intentional availability indicators.
- Split `Order` into order, line snapshots, payment attempts, delivery, status history and reservation data. Preserve product name, SKU, chosen attributes, price and cost, quantity and applicable discounts at purchase. Treat order/payment/fulfillment status independently.
- Replace unstructured promo and banner writes with validated scheduling, typed coupons and redemption records. Preserve Dhaka calendar semantics using explicit zone and boundary tests rather than server timezone assumptions.

## Seed and environment policy

1. In local and test environments, derive deterministic seed fixtures from the 30 reviewed demo products and their generated variants. Use an explicit snapshot date for repeatable fixture history and create opening inventory movements with the seeded quantities. Set known IDs or resolve stable keys so repeated seed runs cannot duplicate variants or stock movements.
2. Retain the 18 synthetic order examples only in optional test/staging fixtures. Define whether fixture orders affect available inventory and never silently subtract them twice. Place at least one order through each real integration sandbox path in test, rather than treating a seeded delivered order as proof of checkout correctness.
3. Verify product and variant counts, unique keys, money conversion, nullable sale prices, zero-stock variants and image ordering with a repeatable import report. For reference, those counts and mappings come from `lib/seed.ts`.
4. Start production with empty orders, payments and customer records. Import only a merchant-approved catalogue, authorized media and counted opening inventory. Production settings, prices, promos, delivery rules and payment credentials are explicit per environment. Never import browser demo snapshots, demo admin access, mock receipts or simulated payment outcomes into production.
5. Use explicitly separated local/test/staging/production endpoints and storage, with preview builds pointed at disposable or synthetic data. Keep demo payment enabled only in nonproduction, with a test proving production cannot select it. Make payment sandbox/live credentials and callback origins environment-specific. 

## Integration and release gates

| Gate | Exit condition |
|---|---|
| Foundation | Independently reproducible schema and fixture path. The migration job is separated from application startup. Verify schema constraints, restore procedure and runtime database privileges |
| Protected admin | Account setup, password recovery, session expiry, logout and server-side denial pass. The demo switch confers no privileges |
| Catalogue, media and inventory | Read server data before switching writes. Reconcile slugs and media, test unpublished products, upload limits, inventory changes and all main browse routes |
| Cart and checkout | Validate quote versus order totals, conflict recovery, ownership and idempotency. Checkout remains disabled in production until tested payment and manual fulfillment paths are ready |
| Production enablement | Inventory count signed off, secure guest verification confirmed, callback live onboarding approved, incident and refund instructions rehearsed, and browser journeys retested |

Avoid dual authoritative writes. Switch each read/write pair together behind controlled test environments or an explicit release gate. Keep migrations forward-compatible with the prior deploy using expand, backfill, verify, and contract steps. If a release needs rollback, disable affected mutating flows first, retain payment ingress and reconciliation when live attempts exist, and roll the application back to a schema-compatible version. Rolling back must not restore the browser demo checkout in production.

## Degraded behavior

- Where server catalogue data is temporarily unavailable, show a safe cached published view if available and disable any unavailable live actions with a retry message. Clearly distinguish unavailable inventory from zero stock.
- Preserve guest bag choices while quote validation is unavailable. Checkout and admin writes fail closed. After an unknown submit result, look up the original idempotent intent instead of creating a second attempt.
- If the gateway is unavailable, show the attempt as pending verification. Expire and release the finite inventory hold independently while continuing financial reconciliation. Block replacement payment for the uncertain attempt. COD requires explicit shopper selection and policy approval.
- Tracking shows a generic retryable error during outages and reveals no order information without verification. Keep the admin board or form draft available on transient errors and refetch before retrying an uncertain mutation.

## Open launch inputs

Obtain merchant-approved product and media rights, physical opening stock by variant, delivery fee/coverage and COD policy, owner recovery setup, and rules for retention and customer contact verification. Coordinate data-cutover and rollback authority before enabling checkout.

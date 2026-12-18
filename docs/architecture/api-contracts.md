# API and service contracts

Wave 2.1 proposal, 11 December 2026. Endpoint names below are proposed application interfaces. The existing storefront and admin can retain their routes and visual components as the data source changes.

## Boundaries and response conventions

- Next.js Node Server Components call read services directly. Catalogue, category, product, signed-in admin dashboard and management pages do not need internal HTTP requests to their own application.
- Route Handlers serve browser-side guest mutations, private tracking exchange and external provider callbacks. Protected admin Server Actions handle mutations used only by this application. Resolve the owner session in every protected read, action and admin handler. Layout or navigation checks can improve redirects but confer no permissions.
- Hosted online payments keep card and wallet credentials on provider pages. Only COD and the hosted online option are shown for live checkout. Keep simulated outcomes behind a development-only adapter and use distinct sandbox callback credentials and origins.
- Successful HTTP calls return JSON except where a documented callback acknowledgment or redirect is needed. Action results use a discriminated result object with equivalent errors. Use UTC ISO 8601 timestamps and explicit Asia/Dhaka interpretation for date-only admin fields. Include pagination and normalized, allowlisted filter and sort values in keys.
- Format BDT for display in the existing UI. Use exact monetary amounts at storage and service boundaries. A wire money object carries BDT and canonical base-10 integer minor units as a string, for example { minor: '59900', currency: 'BDT' } for ৳599. Use integer minor-unit arithmetic for totals and deterministic rounding allocation.
- Every HTTP write that changes a resource uses schema validation and request limits. Same-origin browser mutations require origin/CSRF checks and HTTPS. Mutations with external effects use a stable idempotency key. Owner actions that edit mutable rows accept an expected version and return the current version or a conflict. Report request IDs without echoing internal stack traces, authentication tokens or PII.
- Guest data, quotes, availability, write results and admin views are private/no-store. Published catalogue and merchandising views can use short read caching and invalidate on an owner edit. Always recheck publication, inventory and prices inside order creation.

```ts
type Money = { minor: string; currency: 'BDT' }
type LineInput = { variantId: string; quantity: number }
type AddressInput = {
  divisionId: string
  districtId: string
  areaId?: string
  areaText?: string
  addressLine: string
}
type CheckoutInput = {
  lines: LineInput[]
  contact: { name: string; phone: string; email?: string }
  address: AddressInput
  deliveryMethodId: string
  couponCode?: string
  method: 'COD' | 'ONLINE'
  acceptedQuoteToken: string
}
type PriceBreakdown = {
  merchandiseSubtotal: Money
  merchandiseDiscount: Money
  deliveryFee: Money
  deliveryDiscount: Money
  payable: Money
}
type Problem = {
  code: string
  message: string
  fieldErrors?: Record<string, string[]>
  requestId: string
}
type Result<T> = { ok: true; value: T } | { ok: false; problem: Problem }
type Page<T> = { items: T[]; nextCursor: string | null }
type CheckoutResult = {
  reference: string
  status: 'AWAITING_PAYMENT' | 'PLACED'
  paymentState: 'INITIATING' | 'PENDING' | 'AWAITING_COD'
  totals: PriceBreakdown
  holdExpiresAt: string
  hostedUrl?: string
}
```

Checkout creates a high-entropy receipt grant independently of the reference. Store only its digest, scope, expiry and revocation state, with the bearer conveyed via a secure, HttpOnly first-party cookie. An unchanged idempotent retry from the established guest principal can mint a fresh receipt grant if the response is lost. Bound coexisting grants and keep separate receipt and tracking cookies on the order-scoped API path. Only receipt scope can resume payment. The reference-and-phone flow issues a separate, short-lived, order-scoped grant with strictly redacted read-only tracking access. Never include customer contact data or the grant in redirect URLs. The storefront maps internal order and payment states to separate customer-facing labels. Use machine codes plus localized display copy; an order can await fulfilment even when online payment has succeeded.

### Common errors

| Code | HTTP status | Client behavior |
| --- | --- | --- |
| `INVALID_INPUT`, `COUPON_INVALID` | 422 | Preserve inputs and show field-level guidance |
| `UNAUTHENTICATED`, `FORBIDDEN` | 401 / 403 | Redirect to owner sign-in or show no-access screen |
| `NOT_FOUND`, `ORDER_LOOKUP_FAILED` | 404 | Generic absent/unverified message for private order resources |
| `STOCK_CHANGED`, `QUOTE_CHANGED`, `VERSION_CONFLICT`, `INVALID_TRANSITION`, `IDEMPOTENCY_CONFLICT` | 409 | Review revised lines/totals, refresh stale editor or retry with correct intent |
| `RATE_LIMITED` | 429 | Respect Retry-After on applicable browser requests |
| `TEMPORARY_UNAVAILABLE`, `PROVIDER_UNAVAILABLE` | 503 | Let customers retry safely without clearing cart; keep an existing payment pending if outcome is ambiguous |

Malformed payloads can return 400. Add response-specific codes where the UI can act. Quoting may return several line warnings simultaneously; submitting an invalid order must fail atomically.

## Storefront inventory

| Contract / transport | Purpose and access | Input and validation | Output and expected errors |
| --- | --- | --- | --- |
| `catalog.list` / server read | Published products and collections, public | Department/category/collection slug, bounded query, allowed sort, min/max price, size/color/fit, availability, opaque cursor and limited page size. Apply stable tie-breakers. | `Page<ProductCardView>` with public price, product media/swatches and labels; invalid filters normalize or return `INVALID_INPUT` where relevant. |
| `catalog.get` / server read | Product detail, public | Canonical public slug; only published products and eligible variants. | Product detail DTO with ordered media and variant options; `NOT_FOUND`. Never return cost or exact inventory ledger. |
| `catalog.categories`, `merchandising.get` / server reads | Published category tree, active banners and announcements, public | Department and locale as needed; effective schedule evaluated server-side, link destinations validated. | Category IDs/slugs and counts if needed; active merchandising DTO. Empty arrays valid. |
| `catalog.search` / server read | Search with current route and filters, public | Same limits as list, bounded keyword, parameterized PostgreSQL query. | Same paginated DTO as list. Empty hits are a normal result. |
| `GET /api/store/search/suggestions` | Optional header suggestions, public/rate-limited | Query length bounds, small fixed result limit, published catalogue only. | Lightweight title/slug/thumbnail results; `INVALID_INPUT`, `RATE_LIMITED`. |
| `GET /api/store/availability` | Current publication and orderability, public/rate-limited | Bounded set of public variant IDs; no owner-only fields. | Per-variant orderable indicator and optional buyer quantity cap; `INVALID_INPUT`, `RATE_LIMITED`. |
| `GET /api/store/delivery-options` | Valid Bangladesh destinations and service choices, public | Division/district/area IDs, coherent parent relation; address street text unnecessary for this read. | Supported options, service availability and indicative public rate. Final rate belongs to quote. |
| `POST /api/store/cart/quote` | Validate cart and coupon for guest; rate-limited | Unique variant IDs, integer quantity, max lines/units, optional coupon, delivery/zone, optional phone for rules only when appropriate. No client totals. | Authoritative line snapshots, line issues, coupon outcome, price breakdown and expiring signed/server-backed quote token. Guest estimates may defer first-order eligibility. |
| `POST /api/store/checkout` | Atomically place COD order or reserve online order; server-issued opaque guest cookie and UUID Idempotency-Key | `CheckoutInput`. Normalize phone; validate readable identity/address, allowed delivery, coupon, stock, quote ownership and current authoritative price. Token communicates accepted revision; recalc in transaction. | `CheckoutResult`, typically 201 or existing result replay. `QUOTE_CHANGED` can include fresh quote and require explicit reconfirmation; `STOCK_CHANGED`, `COUPON_INVALID`, `IDEMPOTENCY_CONFLICT`, `PROVIDER_UNAVAILABLE`. |
| `POST /api/store/orders/lookup` | Issue private tracking access, anonymous verification entry | Reference plus normalized phone, tight per-IP and per-reference limits. Use same response for bad reference and phone. Apply verification escalation or extension only after approved policy. | Short-lived scoped tracking grant; generic `ORDER_LOOKUP_FAILED`, `RATE_LIMITED`. Avoid raw identifiers in URLs or logs. |
| `GET /api/store/orders/[reference]` | Receipt/tracking, valid order grant only | Reference must match grant scope; no-store. | DTO with reference, fulfilment/payment states and eligible tracking link; the separate checkout receipt scope also returns purchased items and totals. Exclude contact, full address, cost, provider response and admin notes in both scopes. `ORDER_LOOKUP_FAILED`. |
| `POST /api/store/orders/[reference]/payment-session` | Recover hosted initiation or explicitly resume eligible payment, valid checkout receipt grant | Idempotency key; verify order method/state, reservation TTL and existing provider attempt. Refuse to open a second payable attempt while the previous outcome is ambiguous. | Existing/recovered provider URL or pending status; `INVALID_TRANSITION`, `PROVIDER_UNAVAILABLE`, `ORDER_LOOKUP_FAILED`. |

Guest basket and wishlist can remain browser-local as ID/quantity preferences, namespaced away from demo state. Revalidate identifiers, prices, stock and coupon availability against the server. Never import demo contact, order, payments, coupon redemption or owner edits into production.

## Admin inventory

Each row below requires an active owner session with server-side authorization, except sign-in and the managed-auth recovery entry. All writes validate schema, normalize data, record applicable audit context and invalidate only affected view caches. A listing accepts an allowlisted sort, bounded filters and cursor; editor and mutation errors additionally include `NOT_FOUND`, `VERSION_CONFLICT` or `INVALID_INPUT` as applicable.

| Contract / transport | Purpose | Input and validation | Output and operation-specific errors |
| --- | --- | --- | --- |
| `auth.signIn` / action or provider callback | Start owner session | Auth-provider credentials and MFA challenge where configured; rate-limit and verify explicit owner membership. No public sign-up. | Session cookie, safe redirect; generic authentication failure or rate limit. |
| `auth.signOut` / POST action | End owner session | Active session and same-origin request; revoke current server-side session as supported. | Cookie cleared and sign-in redirect. Revocation path for all sessions is an owner recovery operation. |
| `auth.recover` / provider-managed flow | Recover owner access | Validated email and allowlisted return origin; anti-enumeration and provider challenge. | Generic acknowledgment, recovery result via authenticated callback; invalid/replayed grant or rate limit. |
| `admin.dashboard.get` / server read | Dashboard metrics | Time range and granularity, interpret date filters in Asia/Dhaka; bounded range. | Paid merchandise revenue, gross profit using cost snapshots, order status counts and sellable inventory summaries with metric definitions. |
| `admin.products.list/get` / server reads | Catalogue table and editor | Search, status/category filters, cursor or product UUID. Include draft products only for owner. | Product summaries or full editor DTO including costs, version, media and variants. |
| `admin.products.create/update/archive` / actions | Product management | Slug/name, descriptions, category IDs, retail and sale prices, cost policy, publish flags; unique slug and valid category. Update/archive takes expected version. | Created/updated product or archive status; duplicate slug, conflicting references or stale edit. Archive preserves history. |
| `admin.categories.list/save/archive` / reads/actions | Category management | Category ID and department, name, slug, order and expected version for changes. Categories are flat within each department; reject duplicates. | Category/version or blockers if active product assignments require reassignment. |
| `admin.variants.list/save/archive` / reads/actions | Product variant management | Product ID, variant ID/version, SKU and structured option IDs; enforce unique canonical SKU and per-product option tuple. | Full owner variant DTO; duplicate SKU/combination, invalid variant state or active commitments. Stock changes use the inventory action. |
| `admin.media.requestUpload`, `admin.media.completeUpload`, `admin.media.reorder/detach` / actions | Authorize upload and associate validated images | Product ID/version, file size/type hints, storage object key, alt and order values, optional variant scope. Verify actual file content, object ownership, accepted image format and size before publishing. | Single-object scoped upload authorization or published media DTO; unsupported/oversize file, expired authorization, missing object or stale operation. |
| `admin.inventory.list/adjust` / read and action | Review inventory and make a traceable adjustment | Variant ID, signed delta, reason, expected version and unique operation key. Reject results that violate inventory or existing commitments. | New sellable/on-hand/reserved quantities and movement reference; conflict, disallowed adjustment. |
| `admin.orders.list/get` / server reads | Owner table, Kanban and detail views | Status/payment filters, bounded dates, cursor or reference. Avoid sending unnecessary PII in list responses. | Order list or restricted order DTO with approved fulfilment fields and timelines. |
| `admin.orders.transition` / action | Table or Kanban move | Order ID, expected version, allowed target, reason when required and idempotency key. Consult payment, shipment and terminal-state rules. | Updated state and timeline; invalid transition or stale board. Paid cancellations follow refund policy. |
| `admin.coupons.list/save/deactivate` / reads/actions | Promotions | Normalize unique code; type, exact amount or basis points, minimum, date window, cap and eligibility. Validate compatible fields and boundaries. | Coupon/version and allowed aggregate usage; duplicate code, inconsistent windows/limits, stale version. History is preserved. |
| `admin.banners.list/save/archive` / reads/actions | Campaign management | Approved media, placement, dates, valid safe internal or allowlisted links, state/version. | Campaign DTO/version; invalid schedule/link, stale edit. |
| `admin.settings.get/update` / read and action | Store and delivery settings | Allowlisted typed fields for announcement, promotional popup, delivery rates and public merchant metadata. Never include credentials in DTO. | Settings/version; invalid rate/popup/link, stale edit. Security and provider config stays in deployment secrets. |

## Integration inventory

| Contract / transport | Purpose and authentication | Input and validation | Output and expected errors |
| --- | --- | --- | --- |
| `payments.createSession` / private service | Create a hosted payment attempt after DB commit; server-owned adapter credentials | Attempt/reference, immutable BDT payable amount, callback routes and provider-compatible contact only. Stable internal/provider merchant attempt key. Apply deadline and check live reservation. | Hosted URL, provider attempt ID and expiry or existing pending status. Timeout/ambiguous results require reconciliation before new initiation. |
| `GET/POST /api/payments/[provider]/return` | Provider browser return; redirect is a signal | Allowlisted provider and bounded fields, reject open redirect. No PII or grant query parameters. Correlate hint if available; run the same verified settlement pipeline. | Redirect to first-party status page using authorized workflow; no client-reported success changes payment state. |
| `POST /api/payments/[provider]/webhook` | Provider notification; authenticate using documented provider mechanism | Raw body where required; cap size; verify signature/auth where supported. Otherwise treat event as untrusted hint and verify out of band with credentials. Deduplicate using stable event ID or verified transaction identity. | Provider-defined acknowledgment after durable acceptance. Invalid authentication/body fails safely; transient persistence failures can retry. |
| `payments.verifyAttempt` / private service | Verify gateway settlement and reconcile unresolved attempts | Registered merchant account, expected provider attempt, expected currency/amount, API credential and immutable internal context. Reject mismatches; idempotently settle with payment/stock transaction. | Verified success/failure/pending or review-required mismatch; unavailable verification leaves pending or enters a reconciliation queue. |
| `admin.payments.requestRefund` / protected action plus worker | Initiate allowed refund when provider supports it | Owner session, order/payment ID, bounded exact amount, reason, version and idempotency. Support partial amounts only when business policy and provider contract permit. | Refund ID and pending state; unavailable capability or invalid lifecycle. Refund success follows provider verification; record separately from inventory disposition. |
| `admin.shipments.create/record` / protected action | Create local shipment for the manual workflow, later invoke provider adapter | Order ID/version, eligible fulfilment status, provider/mode, approved contact/address, optional verified manual tracking reference and unique operation key. | Shipment DTO with reference, tracking, status; existing shipment conflict, unavailable provider. No manual workflow action implies an external booking succeeded. |
| `admin.shipments.transition` / protected action | Record manual courier events | Shipment ID/version, reason/source; validate allowed ordered transitions, lock affected order and shipment. | Updated shipment/order timeline; external delivery and COD remittance remain distinct states. |
| `POST /api/couriers/[provider]/webhook` / later | Receive courier status events when documented | Authenticated provider notification or authenticated provider verification, bounded body, unique event identity, valid external reference and allowed state transition. | Provider acknowledgment, safe duplicate handling, retry for transient persistence failures. |
| `shipping.getTracking` / private adapter or manual lookup | Refresh courier tracking, if supported | Authorized order/shipment context and allowlisted gateway host; normalize courier statuses; debounce refresh and avoid leaking customer data. | Safe delivery timeline/tracking link, unavailable status or provider-limited refresh. Guests consume sanitized tracking through their authorized order read. |

Provider adapters own provider-specific transport and response mapping. Core checkout owns business transitions, immutable snapshots and inventory, including idempotent callback processing. Read [checkout and order flow](checkout-and-order-flow.md) for transaction boundaries and [Bangladesh integrations](integrations-bangladesh.md) for confirmed provider capabilities.

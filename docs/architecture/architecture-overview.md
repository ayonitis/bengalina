# System architecture

Wave 2.1 planning proposal. Official technical sources reviewed on 11 December 2026. Provider choices and rollout remain subject to approval.

## What exists

| Evidence | Current implementation | Backend integration point |
|---|---|---|
| `app/layout.tsx`, `app/page.tsx`, `app/[...segments]/page.tsx`, `app/admin/[[...sections]]/page.tsx` | App Router route entries mount the storefront or admin client component, with a root-mounted `DemoProvider` | Keep public URLs and visual components. Move data loading and authorization to explicit server boundaries as routes migrate |
| `components/store.tsx` | Client catalogue, search, PDP, cart, checkout, receipt, tracking and wishlist read `useDemo`. Receipt access depends on a tab-local flag and tracking matches a phone number locally | Replace authoritative reads and writes. Preserve filters, dialogs, thumbnail selection, and other interaction state on the client |
| `components/admin.tsx`, `components/admin-management.tsx` | A session flag unlocks the admin. Dashboard aggregates orders in memory. Products, inventory, promotions and order moves change the shared browser snapshot | Gate all admin access on the server, query metrics privately, and replace each mutation with a validated command |
| `lib/model.ts`, `lib/demo.tsx`, `lib/storage.ts`, `lib/seed.ts` | Prototype shapes, demo policy helpers, versioned snapshot validation, in-browser checkout and seed data share one state model | Extract display contracts and regression fixtures. Store prices, inventory, coupons and order state in PostgreSQL |
| `package.json`, `tests/commerce.test.mts` | Next 16.4.6, React 19, strict TypeScript, Tailwind, Lucide and Recharts. Existing checks cover the current prototype | Retain the stack and checks. Add real PostgreSQL and HTTP integration fixtures in their corresponding waves |

## Topology

```mermaid
flowchart LR
  Browser[Storefront and owner browser] -->|HTTPS| App[Next.js Node application on Vercel]
  App --> Services[Catalogue, inventory, checkout, orders and admin]
  App --> Auth[Supabase Auth]
  Services -->|Drizzle and pg| DB[(Supabase PostgreSQL)]
  Services --> Media[Supabase Storage]
  Browser -->|Published product images| Media
  Browser -->|Hosted checkout redirect| Gateway[SSLCOMMERZ candidate]
  Services -->|Initiate and verify| Gateway
  Gateway -->|Server notification| App
  Schedule[Authenticated scheduled trigger] --> App
  Services --> Delivery[Manual courier workflow initially]
  Services -.-> Future[Future courier adapter]
  App --> Ops[Structured logs and alerts]
```

Use one Next.js deployment per environment and one logical database per environment. Keep application tables in an unexposed schema with scoped runtime grants and a separate migrator. Use a bounded `pg` pool through Supabase transaction pooling for horizontally scaled app runtimes, subject to load and driver compatibility tests. Use a direct or session-pooled connection for migrations according to the environment network path. Avoid prepared named statements and session-level assumptions on transaction-pooled connections. [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres)

## Application boundaries

| Boundary | Responsibility |
|---|---|
| App Router pages and layouts | Compose views, parse query parameters, load server data, handle loading/error boundaries and protect admin rendering |
| Client UI | Own variant selection, gallery, dialog state, forms, browser-local guest bag and wishlist, and presentation of server-verified outcomes |
| Server application services | Implement validation, authorization, business invariants, transactions and orchestration across database and provider adapters. Use server-only module boundaries |
| Database access | Use scoped repositories or query modules only where useful. Let service commands share the same transaction handle. Use parameterized SQL when locking or index behavior warrants it |
| Provider adapters | Initiate and verify hosted payments, process refunds where approved, manage storage media and encapsulate manual or later API-backed shipping |
| Operational work | Scheduled authenticated handlers run bounded reservation expiry, uncertain payment reconciliation and later cleanup. Persist retry state, claim work atomically and alert after the retry budget |

Server Components call the service modules directly, avoiding an HTTP loop through the app's own handlers. Client Components keep only serialized data they need. Use Server Actions for same-site admin/login form mutations, with schema validation and authorization inside the action. Use Route Handlers for payment/courier callbacks and browser JSON contracts such as catalogue search, availability, cart quotes, checkout submit, status polling and guest lookup where explicit HTTP semantics benefit the feature. Signed URLs are short-lived. Owner recovery returns pass through a dedicated auth route. In every case transports call the same service logic. [Next.js server and client boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components) · [Next.js backend for frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)

## State and caching

- Cache public published catalogue and promotional metadata only if there is a tested invalidation path from admin writes. Tag by catalogue, product, category and campaigns as needed and use a bounded expiry so scheduled campaigns can change without an edit.
- Treat live availability, quotes, checkout, guest tracking, owner sessions and admin metrics as private or uncached according to the endpoint. Browse views may display indicative availability, with a fresh check on cart and checkout. Avoid forwarding auth session refresh responses through shared caching.
- Share transport-neutral DTOs and validation rules across the boundary. Use stable product slugs for URLs, database IDs for mutations, exact BDT minor units for money, and independent payment/order/fulfillment statuses. Keep database rows, cost prices, secrets and full audit records server-side.
- Provide consistent error codes for validation, unavailable stock, price changes, ineligible coupons, expired sessions, conflict and transient service failures. Return safe messages and a correlation ID. Only show success after the command commits and use one checkout idempotency key across uncertain retries.

## Authentication and operations

Provision the single owner in Supabase Auth with public sign-up disabled, a verified recovery channel, and MFA before launch. Verify identity server-side, check the current active owner allowlist and require the intended MFA assurance level for protected operations. The request interceptor may refresh supported cookie sessions and smooth navigation. Every privileged service entry still verifies authorization. Use short token lifetime and explicit server-side invalidation checks for privileged access where immediate revocation is required. Configure recovery and cookie options deliberately and verify their behavior against the selected SSR adapter. [Supabase SSR client](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs)

Keep gateway calls outside SQL transactions. Persist local intent and provider events durably, reconcile ambiguous calls before retrying, and restrict webhooks to provider-verified state transitions. Expired holds with subsequently confirmed payment require explicitly reviewed handling, without automatically reviving unavailable stock. Maintain query latency and pool saturation checks, error-rate and stuck-payment alerts, audit trails for manual decisions, and separate database/media restore exercises. Next.js server module placement below is proposed structure, with no application changes in this wave.

```text
app/              Existing page routes, auth and integration HTTP entry points
components/       Existing views and interaction components
lib/              Shared transport contracts, display and pure validation logic
server/db/        Database schema mapping and connection
server/services/  Catalogue, inventory, checkout, order and owner services
server/providers/ Payment, delivery and media adapters
```

## Interaction integration

Preserve the existing layouts and controls. Use RSC loading/empty/error states for discovery, and keep filters and entered checkout details through transient errors. Show changed stock or coupon totals before a fresh explicit acknowledgement, with row-level correction. Keep a stable idempotency key after network uncertainty. On hosted return show pending verification, verified payment, gateway failure, expiry or COD confirmation as distinct states. Redacted tracking never exposes full receipt, address or customer details.

Keep the current admin layout and order table/Kanban. Show authoritative pending/error state on individual operations, restore the previous position on conflict, and allow keyboard status selection. On expired owner sessions clear protected rendered data and return after reauthentication with non-sensitive view context. Do not persist admin drafts containing PII. Keep separate labels for order fulfillment, online verification and COD remittance. Announce status changes and fields through existing accessible patterns rather than every poll.

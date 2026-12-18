# Bengalina Wave 2.1 backend architecture

**Proposed for owner review · 2026-12-11**

Bengalina can move from browser-local commerce to a single Next.js Node application backed by managed PostgreSQL. Use Supabase Postgres, Auth and Storage, Drizzle with node-postgres, and Vercel Pro. Keep guest checkout and one owner account. Start with COD and manual Pathao fulfillment while proving online payment in a sandbox. SSLCOMMERZ is the primary payment candidate and ShurjoPay is the fallback. REDX is the alternate courier.

The initial data model makes variant stock authoritative with an append-only ledger and timed reservations. Orders snapshot product, SKU, selected attributes, prices, discounts, delivery and purchase-time unit costs. Online checkout creates durable intent before contacting the hosted gateway. Server verification, idempotency and order-locked stock commit prevent duplicate fulfillment and overselling. Expiry releases stock independently of the financial result. A late verified capture enters reconciliation and refund review without reallocating inventory.

```mermaid
flowchart LR
 Shopper[Shopper or owner browser] --> Next[Next.js on Vercel]
 Next --> Auth[Supabase Auth]
 Next --> SQL[(Supabase PostgreSQL)]
 Next --> Assets[Supabase Storage]
 Shopper -->|Hosted checkout| PSP[SSLCOMMERZ or ShurjoPay]
 PSP -->|Notifications| Next
 Next -->|Verification and refunds| PSP
 Next -->|Manual launch and later adapter| Courier[Pathao or REDX]
 Jobs[Authenticated scheduler] --> Next
 Next --> Ops[Monitoring and alerts]
```

## Documents

1. [System architecture and source inventory](architecture-overview.md)
2. [Technology and hosting choices](technology-decisions.md)
3. [PostgreSQL schema](database-schema.md)
4. [Mermaid entity relationship diagram](entity-relationship-diagram.md)
5. [Checkout, inventory and payment sequences](checkout-and-order-flow.md)
6. [API and service contracts](api-contracts.md)
7. [Security, privacy and reliability](security-and-privacy.md)
8. [Bangladesh provider research](integrations-bangladesh.md)
9. [Frontend transition and rollback](migration-strategy.md)
10. [Implementation waves and test gates](implementation-roadmap.md)
11. [Operating costs](cost-estimates.md)
12. [Decision records](architecture-decisions.md)

## Approval and launch decisions

- Approve the blueprint before Wave 2.2. Decide whether COD-only is acceptable for the first launch, which gateway and courier contracts to pursue, and who handles cash reconciliation and exceptions.
- Confirm service area, delivery fees, return/restocking and refund policy, hold durations and guest abuse thresholds. Decide whether email notifications or stronger tracking verification are required.
- Approve hosting/data regions after local legal review, recovery objectives and realistic cost ceiling. Determine whether refund IP allowlisting or a tighter database recovery target requires paid infrastructure.
- Approve production catalogue content, actual variants, prices, cost basis and opening stock. Demo orders, customer contacts and owner state remain development fixtures.

A local development setup can cost $0. The early production planning estimate is **$47–108/month** before merchant, shipping, tax and usage charges. Payment availability, data location, merchant terms and refund behavior are launch gates.

## Specialist contributions and resolution

| Specialist | Contribution |
|---|---|
| Frontend architect | Audited App Router and provider boundaries, verified composite demo variant IDs and drafted the architecture and migration. |
| UI/UX designer | Traced checkout, tracking and admin flows and specified loading, repricing, session expiry and scoped-receipt states. |
| Frontend implementer | Audited prototype data ownership and drafted storefront, admin and integration contracts with exact money, versioning and guest grants. |
| QA tester | Defined database concurrency, deadline and lease-race tests, lost response recovery and phased acceptance gates. |
| Code reviewer | Challenged receipt replay, authorization scopes, hold abuse, lease fencing, provider ambiguity and data-contract consistency. |

Review decisions are incorporated into the relevant documents. The proposal uses a scoped, recoverable receipt grant, an explicit database-clock cutoff, a worker lease generation, flat categories and a manual courier launch. The architecture wave did not deploy, provision, install or change application code.

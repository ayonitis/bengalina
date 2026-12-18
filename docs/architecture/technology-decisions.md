# Technology decisions

Research date 2026-12-11. Decisions are proposed pending owner approval and compliance checks.

| Area | Recommendation | Alternatives and consequences |
|---|---|---|
| Application | Existing Next.js App Router on Node.js, deployed as one modular monolith | Separate API or microservices add deployment, network and authorization seams. Server Components call server-only services; browser interactions use typed actions/handlers over the same services. |
| Database | Supabase managed PostgreSQL Pro in an approved region | Neon is credible if independent serverless Postgres/branching matters more than integrated Auth/Storage. RDS offers more operational control with a larger footprint. Supabase consolidates vendors, with private schemas and least-privilege SQL roles. |
| Database access | Drizzle with node-postgres pooled connections | Drizzle exposes explicit SQL and transactions for ledger/locks. Prisma is viable with strong generated client ergonomics; the critical scenarios still need explicit SQL and pool verification. Raw SQL alone offers precision with more mapping and drift risk. Use reviewed Drizzle migration SQL, including explicit postgres constraints, partial indexes and locks. Never use schema push on production. |
| Admin identity | Supabase Auth, invite-only owner, MFA, server-side allowlist | Auth.js is viable with a selected identity provider; credentials/password recovery and durable revocation would add ownership. Managed Auth supplies password storage, verification and recovery. No custom password table. |
| Product media | Supabase Storage, private staging and controlled public product bucket | Cloudinary offers a stronger dedicated media pipeline with extra vendor/plan exposure. S3-compatible storage is portable but requires a separate transform/CDN/policy design. Keep storage keys stable and optimize approved WebP/AVIF variants in the app pipeline. |
| Hosting | Vercel Pro, Node functions located near approved database region | A managed VPS or container fits fixed outbound IP or durable workers but adds patching and scaling. Remain portable; never assume serverless default egress is static. Separate local, staging and production. |
| Jobs | PostgreSQL inbox/outbox and one authenticated periodic runner | No Redis or separate broker until justified by measurable backlog. Use short leases, operation IDs, bounded retries and dead-letter alerts. A hosted scheduler calls an authenticated Node handler; check cadence and runtime limits before launch. |
| Payments | SSLCOMMERZ hosted checkout, sandbox first; ShurjoPay fallback | aamarPay remains credible. Launch conditional on written merchant terms, refund/egress feasibility and verification behavior. |
| Shipping | Manual Pathao Merchant Portal at first, then Pathao adapter if approved; REDX alternative | Avoid making an unverified API contract a launch dependency. Keep rate estimates and carrier fulfillment as separate concerns. |

Use transaction-mode Supavisor for function traffic subject to verified driver prepared statement behavior and conservative pool sizing. Direct/session connectivity for migrations, dump/restore and any session-dependent tasks. Use only transaction-scoped advisory locks on pooled requests. Test TLS verification, connection limits, queueing and region latency before staging approval. Backup logical data, auth recovery material where supported, and media independently. Test restoration into a disposable environment. Region is a compliance and latency decision, not a preselected vendor default.

On media uploads, authorize and issue short-lived destination-scoped upload authorization into quarantine, cap bytes/pixels and allowed formats, read magic bytes, decode/re-encode, strip metadata, reject SVG/HTML and publish only validated immutable objects. Use content-hashed filenames, alt text, ordered product/variant assignments and asynchronous orphan deletion after a grace period. Never trust browser MIME or allow arbitrary remote fetch URLs. Independently back up binaries and manifest.

## Sources

- [Supabase pricing and backups](https://supabase.com/pricing), [connection pooling](https://supabase.com/docs/guides/database/connecting-to-postgres), [Drizzle setup](https://supabase.com/docs/guides/database/drizzle), [Auth SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).
- [Drizzle transactions](https://orm.drizzle.team/docs/transactions), [Prisma PostgreSQL](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql), [Neon pricing](https://neon.com/pricing).
- [Vercel pricing](https://vercel.com/pricing), [function limits](https://vercel.com/docs/limits), [Next.js authorization](https://nextjs.org/docs/app/guides/authentication).

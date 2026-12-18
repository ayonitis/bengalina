# Whole-project $0 assessment · 2026-12-16

**Local development is feasible with installed tools. Synthetic hosted testing is conditional. A reliable, terms-compliant $0 commercial launch has not been established.** The approved $0 constraint includes hosting and eventual fulfillment, not merely fixed subscriptions.

| Component | Local/synthetic use | Public commercial launch |
|---|---|---|
| Next.js | Local Node is sufficient for a gated HTTPS harness with hosted Auth, subject to callback/cookie validation. No deployment required. | Vercel Hobby is restricted to personal, non-commercial use. The prior Vercel Pro recommendation conflicts with $0. Cloudflare Workers Free with Next.js adapter is a candidate to investigate only, with hard limits, edge/runtime differences and no validated BFF/pg behavior. |
| PostgreSQL/Auth/Storage | Supabase Free can hold tiny synthetic datasets if approved | Pausing, quotas and no automatic backup/PITR limit durability. Do not assume a reliable recovery target or managed access equivalence. |
| Email | Local Mailpit or eligible approved synthetic hosted inbox | Built-in SMTP is best-effort and restricted to team recipients. Custom SMTP capability does not supply a no-card sending account, reviewed sender/domain or deliverability. |
| Domain and DNS | Loopback plus provider hostname, no purchase | A free public subdomain does not establish reliable/business-critical service or sender identity. No domain acquisition authorized. |
| Payment | Later provider sandbox only under separate scope | SSLCOMMERZ publicly advertises setup and transaction fees. COD postpones gateway fees, while fulfillment costs remain. |
| Courier | Synthetic/manual tracking fixtures | Pathao publishes delivery and COD charges. Manual panel use does not eliminate those costs. Written terms, returns and payout fees remain unverified. |
| Backup/monitoring | Existing encrypted local synthetic restore and sanitized test logs | Need durable off-host backups, media restore, alert ownership and tested recovery. No recurring $0 production path was validated. |

Cloudflare Free is a capped experimentation path, with no broad prohibition on business found in reviewed terms but restrictions on card-information handling for Free Services, CPU limits and production guidance for workers.dev. Do not put real payment data on it or treat an adapter as verified. A privately hosted demo must also meet actual terms; traffic being private alone does not make commercial use noncommercial. No provider selected for launch.

[Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Cloudflare terms](https://www.cloudflare.com/terms/) · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Next.js support](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) · [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) · [Supabase pricing](https://supabase.com/pricing) · [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [SSLCOMMERZ pricing](https://sslcommerz.com/pricing/) · [Pathao rates](https://help.pathao.com/what-is-the-delivery-charge-inside-or-outside-the-city/)

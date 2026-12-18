# Architecture reconciliation

The master roadmap governs phases 0–10. Older Wave 2.x documents remain proposals. All 13 are present.

| Architecture document | Verdict | Resolution to approve |
|---|---|---|
| README.md | Accepted with conditions | Use the master phases and approval gates. COD-first and manual Pathao remain the baseline. |
| architecture-overview.md | Accepted with conditions | Next.js modular monolith, private server services and public DTOs fit the current shells. Add actual worker mechanism and mandatory server-only owner auth. |
| technology-decisions.md | Accepted with conditions | Supabase, Drizzle/pg and Vercel Pro are appropriate once pool/TLS, region, contracts and backups pass. |
| database-schema.md | Requires revision | Split order/courier/payment/return states and add COD settlement ledger, serviceability/rates, price history and precise PII fields. |
| entity-relationship-diagram.md | Requires revision | Reflect COD batches, multi-consignment history and returned stock disposition. |
| checkout-and-order-flow.md | Requires revision | 20m online/24h COD are provisional. Universal owner confirmation remains undecided. Expiry and financial reconciliation independent. |
| api-contracts.md | Requires revision | Phase-gate online capabilities, split tracking from receipt authorization, add COD discrepancy/returns commands and explicit quote version. |
| security-and-privacy.md | Requires revision | Define exact grants, owner cookie/MFA controls, key recovery and restore. |
| integrations-bangladesh.md | Blocked by missing evidence for live use | Vendor candidates accepted. Merchant contracts, actual serviceability, terms and settlement remain approval gates. |
| migration-strategy.md | Requires revision | Live callbacks cannot gate COD-only launch. Preserve demo UI while Phase 1 is schema-only. Exclude browser data entirely. |
| implementation-roadmap.md | Requires revision | Master phases 1–10 supersede combined Wave 2.2–2.9 gates, especially dedicated reporting, readiness and launch. |
| cost-estimates.md | Accepted with conditions | Historic range is planning input. Region, PITR, worker and fixed egress costs need fresh quotes when applicable. |
| architecture-decisions.md | Accepted with conditions | Keep proposed statuses and link Phase 0 changes as recommendations awaiting owner approval. |

Verified mismatches include Delivered→Paid (lib/demo.tsx:229), partial district dataset (components/store.tsx:1669) and browser admin authority (components/admin.tsx:88). Preserve those only as demo behaviour until assigned phases replace the backend boundary. No new microservices, Redis, customer signup, or automated courier needed. Payment, shipping, production privacy and backup approvals are independent gates. See [database corrections](database-review.md), [risk controls](security-threat-model.md) and [Phase 1 gate](phase-1-execution-plan.md).

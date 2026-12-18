# Architecture decision records

Status for all records is **proposed**, 2026-12-11. Owner approval gates Wave 2.2.

| ADR | Context and decision | Trade-off and revisit trigger |
|---|---|---|
| 001 | One established Next.js/Node app with server-only domain services, component reads, protected actions and integration route handlers. | One deployable limits operational complexity. Extract worker only on timing, static egress or backlog requirements. |
| 002 | Choose Supabase PostgreSQL and Drizzle/node-postgres. Use exact BDT minor units and reviewed SQL migrations. | More migration discipline than implicit schema sync. Revisit managed DB if residency/SLA, recovery cost or capacity fails. |
| 003 | Supabase Auth owner allowlist with MFA and server authorization; guest checkout. | Smaller support footprint, no customer account sync. Revisit with demonstrated cross-device account needs. |
| 004 | Variant-level stock ledger and durable timed holds, release/commit exactly once, immutable order snapshots. | More transactional rows, but trustworthy inventory and detail history. Revisit hold duration after provider/courier pilots. |
| 005 | Hosted payment adapters with SSLCOMMERZ first, verified events and explicit exception refunds. | Requires reconciliation and may require static egress. Revisit with signed merchant terms and sandbox evidence. |
| 006 | Start manual Pathao fulfillment and model normalized shipping separately from COD settlement. | Small manual workload to start; automate once tested API contract and volumes justify it. |
| 007 | Supabase Storage with validated immutable product media and separate backup. | Reduces vendor count. Consider Cloudinary if transform/egress workload grows. |
| 008 | Versioned anonymous local cart and wishlist, server authoritative quote, no import of demo orders or arbitrary private browser changes. | Launch cart may reset on environment switch. A catalog-ID mapping plus review can later restore safe items if explicitly wanted. |
| 009 | PostgreSQL jobs with durable dedupe and separately replayable provider verification. | Scheduler latency and connection contention need monitoring; upgrade worker capacity when service targets fail. |

# Phase 1 schema

Private bengalina namespace and separate guarded identity and Drizzle journals. UUID identities; BDT prices in signed bigint poisha constrained to nonnegative values. Sale must be below list price. Explicit unique indices and foreign keys reject malformed references.

| Relation | Role in foundation |
|---|---|
| categories | Unique department and slug, name required. |
| products | Stable unique slug, category FK, display and material/fit/care fields, published state and version. |
| collections, product_collections | Unique collection slug, composite product/collection PK, ranked browsing and reverse FK access. Sale stays price-derived. |
| product_variants | Product FK, global canonical SKU, normalized color/size uniqueness per product, required display labels/swatch and exact price/cost/sale. |
| product_media | Safe relative image key, alt, dimensions optional as a pair, ordinal unique per product. Composite optional variant+product FK prevents cross-product assignment. |
| inventory_balances | One row per variant created automatically at zero. Nonnegative on-hand and version. |
| inventory_movements | Unique operation key, nonzero delta, variant FK, actor/reason/timestamp; history index. AFTER INSERT updates the balance in the same transaction. Rewriting movements is denied by trigger. |

FKs preserve referenced rows via RESTRICT. Runtime is read-only and has no balance/ledger write; the owner and migrator remain schema administration, which is separately controlled. Integer overflow or insufficient stock aborts the movement. An ON CONFLICT DO NOTHING replay never triggers balance mutation. Archive lifecycle, price history, reservoirs, customer tables, orders and external integrations belong to later approved scope.

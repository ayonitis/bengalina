# Synthetic catalogue seed

npm run db:seed runs insert-only deterministic mapping from the 30 current synthetic products. Stable slugs and namespace-derived UUIDs preserve the identity map. A demo variant ID is product-local; deterministic variant identity keys include its product. Existing manual edits survive replay. Opening stock emits a uniquely keyed movement only for nonzero quantities. Media paths are safe metadata, not uploaded objects.

| Relation/measure | Expected | Observed |
|---|---:|---:|
| Categories | 23 | 23 |
| Products | 30 | 30 |
| Collections | 2 | 2 |
| Collection memberships | 22 | 22 |
| Variants and balances | 198 each | 198 each |
| Media records | 60 | 60 |
| Opening movements | 175 | 175 |
| Stock units | 1643 | 1643 |

New Arrivals and Best Sellers are explicit; Sale is derived. No customer, browser snapshot, demo order, receipt, or financial record is transferred. The source IDs do not become public credential material. To reset, recreate a new isolated fixture environment under the migration runbook. Seed is intentionally not a reset command.

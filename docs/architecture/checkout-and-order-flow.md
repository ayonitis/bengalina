# Checkout, payment and inventory

| State machine | Allowed paths |
|---|---|
| Fulfillment | pending → confirmed → processing → shipped → delivered. Pending/confirmed/processing may cancel before handoff, subject to payment/refund policy. After handoff use shipment exception/return, not a stock-restoring cancel. Expired is terminal. |
| Reservation | active → committed or released, exactly once. Committed cancellation uses compensating movement only when units are physically available. |
| Online payment | created → initiated/uncertain → verified captured, failed or cancelled. An independent refund state handles refund requested, completed or failed. A later provider success after failure or expiry is a reconciliation exception, never a stock allocation. |
| COD | Pending confirmation → confirmed after owner approval → collected by courier → remitted/settled. Payment stays separate from fulfillment. |

Guest checkout takes item IDs, quantities, normalized address/contact, coupon, delivery option, payment method and a UUID Idempotency-Key. A server-created opaque guest identifier scopes the key. Perform strict field/quantity/address checks and fresh catalog, stock and delivery-rate checks. A previous quote is only an expectation; if amount or availability changes, return a fresh review with explicit reacceptance. Use exact BDT minor units and deterministic remainder allocation.

Create the guest cookie during quote before checkout. An authenticated same-guest idempotency replay may mint a fresh scoped receipt grant after a lost response because the original token is stored only as a digest. Use separate receipt and tracking cookie names with order-scoped API paths and bounded live grants per order; preserve recent parallel-tab grants. Never expand tracking permissions. Keep idempotency rows at least seven days and while payment is unresolved; allow read/recovery replays after expiry while rejecting a new payment for the expired attempt. Cap active holds per guest and normalized contact, throttle by IP and checkout velocity, and set global and per-SKU quantity safeguards. Initial thresholds require owner and QA review before launch.

## Transaction boundaries

1. In a short DB transaction claim the scoped idempotency key and compare a digest of normalized checkout intent. Identical replay returns the same order and attempt state; conflicting payload returns 409. Acquire relevant locks in consistent order: checkout request or order, contact advisory lock where required, coupon, variant/inventory rows sorted by variant ID, then records owned by the order. Workers never lock inbox or outbox across domain work.
2. Recompute totals, validate coupon and stock; insert order and immutable snapshots, hold coupon use, reserve quantities and append inventory movements. Create provider attempt ID and outbox job atomically for online payment. Return public reference, its scoped access grant, hold expiry and status. Use one immutable gateway merchant reference per attempt.
3. Initiate hosted payment outside the transaction. A timeout after calling the gateway leaves an uncertain attempt. Query by merchant reference before retrying initiation; if the provider cannot reliably resolve or deduplicate, hold the order for reconciliation and never blindly start a second charge.
4. Receive callback or IPN, apply bounded parsing and supported signature verification, store a deduped inbox event, and durably enqueue verification. Never use browser redirect as proof. Verify directly with the provider, binding merchant/store account, attempt/transaction, currency, exact amount, and success status. Replays and stale failure events cannot downgrade capture.
5. Finalization locks the order and its affected rows. For an active hold, one verified capture reduces both on_hand and reserved together, records ledger movements, redeems the coupon, advances order state and emits post-commit work. With no valid hold, record the actual payment as an anomaly and queue operator review/refund; do not confirm the order. Concurrent expiry and capture serialize on the same order lock.
6. Expire uncompleted online holds after the configured window (initial proposal 20 minutes, validate against provider). Finalization may commit a hold only if it is still active and the database clock checked after acquiring the order lock is strictly before the deadline. Even a capture made before deadline is an exception if verified after the deadline. Expiry releases reserved units and coupon holds once but retains uncertain financial attempts for reconciliation and blocks replacement payment. Allow only resuming the same live attempt at launch. A COD hold initially expires after 24 hours unless owner confirms. Confirmation commits stock and coupon use; dispatch does not manufacture payment collection. Until a business policy is approved, a completed first-order purchase does not regain eligibility after refund; a never-completed cancelled/expired hold releases eligibility.
7. External operations use durable retry jobs with bounded exponential backoff and lease fencing/deduplicated results. Daily reconciliation compares provider and courier reports, alerts anomalies, and never invents a refund or shipment result.

```mermaid
sequenceDiagram
 actor Buyer
 participant App as Next.js
 participant DB as PostgreSQL
 participant PSP as Hosted payment provider
 Buyer->>App: Checkout intent + idempotency key
 App->>DB: Lock, price, create order and stock/coupon holds
 DB-->>App: Order and durable payment job
 App->>PSP: Initiate with stable merchant reference
 PSP-->>Buyer: Hosted payment screen
 PSP->>App: IPN or callback
 App->>DB: Dedupe event and enqueue verification
 App->>PSP: Verify reference, amount and currency
 App->>DB: Commit capture and stock atomically
 Buyer->>App: Read authorized confirmation
```

```mermaid
sequenceDiagram
 participant Job as Expiry or COD worker
 participant DB as PostgreSQL
 participant Pay as Verified payment finalizer
 alt reservation deadline passed
 Job->>DB: Lock order and release active reservations once
 Pay->>DB: Late capture, record anomaly and queue refund review
 else owner confirms COD in time
 Job->>DB: Commit hold, redeem coupon, confirm fulfillment
 Note over Job,DB: Cash collected and remitted are recorded separately
 end
```

# Entity relationship diagram

```mermaid
erDiagram
 AUTH_USERS ||--o| ADMIN_USERS : allows
 AUTH_USERS o|--o| CUSTOMERS : authenticates
 CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : saves
 CUSTOMERS o|--o{ ORDERS : optionally_places
 CATEGORIES ||--o{ PRODUCTS : classifies
 PRODUCTS ||--o{ PRODUCT_VARIANTS : defines
 PRODUCTS ||--o{ PRODUCT_IMAGES : displays
 PRODUCT_VARIANTS o|--o{ PRODUCT_IMAGES : illustrates
 PRODUCTS ||--o{ COLLECTION_PRODUCTS : listed
 COLLECTIONS ||--o{ COLLECTION_PRODUCTS : contains
 PRODUCT_VARIANTS ||--|| INVENTORY : counts
 PRODUCT_VARIANTS ||--o{ INVENTORY_MOVEMENTS : records
 PRODUCT_VARIANTS ||--o{ INVENTORY_RESERVATIONS : reserves
 INVENTORY_RESERVATIONS o|--o{ INVENTORY_MOVEMENTS : produces
 ORDERS ||--|{ ORDER_ITEMS : freezes
 PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : selected
 ORDER_ITEMS ||--o| INVENTORY_RESERVATIONS : holds
 ORDERS ||--|| ORDER_DELIVERY : snapshots
 ORDERS ||--|{ ORDER_STATUS_HISTORY : transitions
 ORDERS o|--o| CHECKOUT_REQUESTS : replays
 ORDERS ||--o{ GUEST_ACCESS_TOKENS : scopes
 COUPONS ||--o{ COUPON_USES : limits
 ORDERS ||--o| COUPON_USES : applies
 ORDERS ||--o{ PAYMENTS : attempts
 PAYMENTS o|--o{ PAYMENT_EVENTS : receives
 PAYMENTS ||--o{ REFUNDS : reverses
 ORDERS ||--o| SHIPMENTS : dispatches
 SHIPMENTS ||--o{ SHIPMENT_EVENTS : tracks
 ADMIN_USERS o|--o{ AUDIT_LOGS : acts
```

Store settings, announcements, banners and outbox jobs have no required business-entity FK. The outbox carries validated resource IDs; the schema document is canonical for exact constraints. Customer/account entities are deferred.

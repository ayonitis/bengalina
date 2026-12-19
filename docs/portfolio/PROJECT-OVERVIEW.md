# Bengalina

Bengalina is a fashion ecommerce project built around an editorial storefront and an operations console. The storefront takes shoppers from collections and size-specific product choices through guest checkout and order tracking, with prices in Bangladeshi taka. The admin console brings catalogue, inventory and order workflows together.

## What you can explore

- **Storefront** — browse collections and product variants, save a wishlist, manage a shopping bag, check out as a guest and look up a receipt.
- **Demo mode** — explore the storefront and admin console with sample data and browser-local state. The screenshots show this mode, with a sample item added to the bag for the cart and checkout views.
- **Local PostgreSQL mode** — load catalogue data from PostgreSQL, create guest orders with server-calculated prices, reserve inventory atomically and retrieve receipts through access keys. PostgreSQL-backed product, inventory, order, payment and shipment operations have isolated test coverage. Protected admin operations remain unavailable in the running application pending authoritative live owner authentication verification.
- **Simulated operations** — cash-on-delivery collection, online payments, refunds, courier dispatch and shipment events are simulations. The project has no real payment or courier integration, customer accounts or production authentication.

## Implementation

Bengalina uses Next.js App Router, React, TypeScript and PostgreSQL, with CSS for the storefront and admin layouts. Browser-local cart and wishlist state stays separate from server-side catalogue and order repositories. The checkout transaction validates authoritative product and stock data, reserves inventory, and writes the order and item snapshots together. The owner authorization boundary separates provider evidence from database session state and denies access when trusted evidence is unavailable.

## Screenshots

The desktop and mobile folders show the homepage, New Arrivals collection, product detail, populated cart, guest checkout, order tracking, and the admin dashboard, products and inventory screens.

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Homepage | [Desktop](desktop/01-home.png) | [Mobile](mobile/01-home.png) |
| Collection | [Desktop](desktop/02-collection.png) | [Mobile](mobile/02-collection.png) |
| Product detail | [Desktop](desktop/03-product.png) | [Mobile](mobile/03-product.png) |
| Cart | [Desktop](desktop/04-cart.png) | [Mobile](mobile/04-cart.png) |
| Checkout | [Desktop](desktop/05-checkout.png) | [Mobile](mobile/05-checkout.png) |
| Tracking | [Desktop](desktop/06-tracking.png) | [Mobile](mobile/06-tracking.png) |
| Admin dashboard | [Desktop](desktop/07-admin-dashboard.png) | [Mobile](mobile/07-admin-dashboard.png) |
| Admin products | [Desktop](desktop/08-admin-products.png) | [Mobile](mobile/08-admin-products.png) |
| Admin inventory | [Desktop](desktop/09-admin-inventory.png) | [Mobile](mobile/09-admin-inventory.png) |

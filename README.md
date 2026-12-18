# Bengalina

Bengalina is an interactive frontend prototype for a Bangladesh fashion store. It uses Next.js App Router, React, strict TypeScript, Tailwind CSS, Lucide and Recharts. Prices are demo values in BDT. Imagery is generated for this demonstration and stored as local WebP assets.

## Local preview

Use Node.js 24 or a Node release supported by the installed Next.js version.

```powershell
cd 'D:\Projects\Websites\Bengalina'
npm ci
npm run dev
```

Open [the storefront](http://localhost:3000/) or [the admin](http://localhost:3000/admin) and select **Enter demo admin**. The entrance is a browser-session demo switch. If port 3000 is busy, pass `-- --port 3001` and update both URLs.

## Routes

| Route | Experience |
|---|---|
| `/` | Campaigns, collection tiles, new arrivals, best sellers and newsletter simulation |
| `/shop/[collection]` | All, men, women, accessories, new arrivals, best sellers and sale |
| `/product/[id]` | Image gallery, stock-aware color and size options, size guide and related products |
| `/wishlist`, `/cart` | Saved items, shopping bag and discounts |
| `/checkout`, `/order/[id]`, `/track` | Sample delivery, simulated payments, receipts and reference/phone verification |
| `/info/[slug]` | Store and policy information |
| `/admin` | Revenue, gross profit, order and inventory reporting |
| `/admin/products`, `/admin/categories`, `/admin/inventory` | Catalogue and variant management |
| `/admin/orders` | Table and drag-and-drop board with keyboard/touch status selection in order details |
| `/admin/promotions`, `/admin/banners`, `/admin/settings` | Coupons, campaigns, announcements, popup and reset |

## Exploring the demo

- Start with 30 products. Choose a color and an available size before adding clothing. Cart limits and checkout use variant stock.
- Try `WELCOME10` for a first-order discount, `BENGALINA15` from ৳1,500 or `FREESHIP` from ৳900.
- At checkout use synthetic details such as `Nadia Demo`, `01700000000` and `Demo building 12, Road 3`. Mobile and card forms provide success, failure and cancellation controls. Cash on delivery creates a pending payment. Order lookup uses the reference and synthetic phone. The seed supports `BG-DEMO-1001` and `01000000000`.
- In admin, try changing stock or publishing a product, then use the storefront in the same browser. Orders normally advance one status at a time. Cancellation asks for confirmation and restores stock consumed by a locally placed order.
- Reset under **Admin → Settings** to restore sample products, stock, promotions and orders and clear bag, wishlist and popup dismissal.

## Structure and persistence

`app/` contains route entry points and styles. `components/` contains the storefront, admin shell, dashboards and management forms. `lib/model.ts` owns shared types and pricing rules, `lib/demo.tsx` owns state and transitions, `lib/seed.ts` supplies the initial catalogue and orders, and `lib/storage.ts` validates stored browser snapshots.

The storefront and admin share a versioned browser-storage snapshot. Missing or malformed snapshots fall back to seed data. The current browser profile and origin own the data. Separate profiles use separate state, and concurrently edited tabs can overwrite each other. Image previews count against browser storage quota. The dashboard reports paid merchandise revenue after discounts and estimates gross profit using the saved purchase-time product costs. Delivery is excluded from these figures.

All inventory, orders, payments, access, policy copy and newsletter interactions are demonstrations. Use synthetic personal information only. The browser has no production authorization, payment, messaging or cross-device sync. A generated detail crop can show a closer crop of the primary image. Browser drag support varies on touch devices, where the order details selector also works.

## Checks

```powershell
npm test
npm run lint
npm run typecheck
npm run build
```

## Next wave

Model products, variants, inventory movements, orders and coupon redemption in PostgreSQL. Add server-side authorization and transactional checkout, move media into managed storage, and then integrate payment and shipping sandboxes with verified callbacks.

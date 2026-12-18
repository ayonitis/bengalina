# Repository audit · 2026-12-12

Verified directly in D:/Projects/Websites/Bengalina. Git reported no repository, so the evidence represents a working-tree snapshot. Installed Node 24.16.0, npm 11.16.0, Next 16.4.6, React/DOM 19.3.1, TypeScript 5.9.3, ESLint 9.39.5, Tailwind 4.3.5, Recharts 3.10.1 and Lucide 0.562.0. npm has dev/start/build/lint/typecheck/test scripts. No database, auth, PSP, courier or ORM package. Config exposes no deployment integration in the inspected project. Dependency compatibility was inventoried. A registry vulnerability scan was outside the executed baseline and remains a security gate.

```mermaid
flowchart LR
 Routes["App Router: home, public catch-all, admin catch-all"] --> UI["Store and Admin client views"]
 UI --> Context["Root DemoProvider"]
 Context --> Store["Validated localStorage snapshot"]
 Context --> Seed["Synthetic fixtures"]
 UI --> Session["Tab-local admin and receipt flags"]
```

| Verified source | Behaviour and integration consequence |
|---|---|
| app/layout.tsx:21, app/page.tsx, app/[...segments]/page.tsx, app/admin/[[...sections]]/page.tsx | Server route shells mount client views and root provider. No route handlers or server actions found. Preserve paths and interactions. Migrate reads and commands by feature. |
| components/store.tsx:2204, 835, 1339 | Home, shop collections, products, cart, wishlist, checkout, receipt, track and informational paths dispatch through Store. Filtering, images and visible availability are based on client fixtures. |
| lib/demo.tsx:25–100, lib/storage.ts:142 | One validated localStorage snapshot with seed fallback and full-snapshot writes. No transactions, cross-device persistence, or safe multi-tab merge. Preferences and anonymous bag IDs may remain local. |
| lib/seed.ts:65–182, lib/model.ts:1–117 | 30 products with synthetic orders, size/colour and repeated product-local variant IDs. Prices are number values in whole BDT. Stable product slug and composite demo variant mapping are needed in seed migration. |
| lib/demo.tsx:102–215, lib/model.ts:124–181 | Cart quantities, stock, coupon, quote and checkout are local. Checkout deducts stock immediately and simulated online payment can be paid immediately. Recompute all amounts and stock on server later. |
| components/store.tsx:1669–1714, 1731, 2034, 2084–89 | District subset and free-text area are demo fields. Phone validation differs from provider. Receipt flag and reference+phone operate on local snapshot. Replace with data-driven location, shared server normalization and separate grant scopes. |
| components/admin.tsx:80–120, 242–317, 624–749; lib/demo.tsx:217–246 | Browser admin flag, in-memory dashboard, client state transitions and Delivered→Paid shortcut. This is demo UX, not authentication, reconciliation or a production finance rule. |
| components/admin-management.tsx:28–44, 629 onward | Canvas-generated WebP data URI and browser-local catalogue/inventory edits. Future quarantine, content validation and object storage. Preserve UI, replace command path. |
| tests/commerce.test.mts | Five pure/demo assertions for state, delivery, coupons, cart and transitions. No real DB, concurrent requests, payment, auth, recovery or production browser tests here. |

Do not migrate synthetic orders, tab grants, admin/browser edits or data URLs. Seed independently with stable SKU IDs, reviewed image manifests and explicit opening inventory. Preserve all key Wave 1 flows as regression acceptance, including navigation, cart, coupons, payment simulation, tracking, admin CRUD and Kanban.

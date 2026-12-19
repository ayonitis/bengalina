# Bengalina

Bengalina is a Bangladesh-focused clothing ecommerce demo with an editorial storefront and a companion admin console. Shop collections in BDT, choose a size, place a guest order, and look up its progress. The project pairs a browser-local demo with an isolated PostgreSQL workflow for exploring catalogue, checkout, and inventory behavior.

**[Live Demo](https://bengalina-ecommerce.vercel.app/)** · Open the deployed storefront prototype on Vercel.

## A look at Bengalina

![Bengalina storefront homepage at desktop width](docs/portfolio/desktop/01-home.png)

| Mobile product detail | Mobile guest checkout | Desktop admin dashboard |
| --- | --- | --- |
| [![The Everyday Tee product detail](docs/portfolio/mobile/03-product.png)](docs/portfolio/mobile/03-product.png) | [![Bengalina guest checkout form](docs/portfolio/mobile/05-checkout.png)](docs/portfolio/mobile/05-checkout.png) | [![Demo admin dashboard with order and inventory metrics](docs/portfolio/desktop/07-admin-dashboard.png)](docs/portfolio/desktop/07-admin-dashboard.png) |

See all 18 desktop and mobile captures in the [portfolio overview](docs/portfolio/PROJECT-OVERVIEW.md). The screenshots use Demo mode and sample data.

## What you can explore

- Browse collections, view product galleries, and select stock-aware color and size variants. The bag and wishlist persist in the browser.
- Check out as a guest and revisit a receipt through order tracking. Use synthetic contact and delivery details.
- In Demo admin, explore dashboard metrics, manage products and categories, change variant stock, and advance sample orders. Open `/admin` and select **Enter demo admin**.

| Mode | How it works |
| --- | --- |
| **Demo** | Default mode. The storefront and admin share sample data and state in the current browser. Order lookup uses the demo reference and phone number. |
| **Local PostgreSQL** | The server reads the catalogue, calculates checkout prices, reserves stock and saves guest orders. Guest receipt lookup uses an order reference and access key. Product, inventory, order, payment, and shipment operations have isolated test coverage. Protected PostgreSQL admin operations remain unavailable in the running app pending authoritative live owner authentication verification. |

COD collection, online payments, refunds, courier dispatch, and shipment events are simulated. Real payment and courier integrations, customer accounts, and production authentication are outside the project’s current scope.

## Stack and architecture

Next.js App Router and React power the UI, with TypeScript, custom CSS and Tailwind CSS. PostgreSQL access stays in server-side repositories using node-postgres.

- [`app/`](app) and [`components/`](components) contain route entry points, API handlers and the storefront and admin UI.
- [`lib/`](lib) contains shared models, sample data and browser-local state.
- [`server/db/`](server/db) contains database access, migrations and transaction logic. Checkout reads authoritative product and stock data before persisting the order, item snapshots and reservations together.
- [`server/auth/`](server/auth) separates provider evidence from local owner-session state and denies access when trusted evidence is unavailable.

## Run locally

Use Node.js 24 and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open the [storefront](http://localhost:3000/) or [demo admin](http://localhost:3000/admin). Demo mode works without environment variables or a database.

For PostgreSQL mode, use a disposable loopback PostgreSQL instance. Follow the [migration runbook](docs/backend/phase-1/migration-runbook.md) and [environment matrix](docs/backend/phase-1/environment-matrix.md) to provision roles, apply the foundation migrations and load synthetic seed data. Guest checkout additionally needs the [checkout schema](server/db/checkout.sql) and its dedicated connection.

Use [`.env.example`](.env.example) as the template. Set `BENGALINA_CATALOGUE_SOURCE=postgres`, choose the matching `BENGALINA_DB_ENV` and `BENGALINA_DB_PORT`, and supply the scoped runtime and checkout URLs to the local server. Keep local credentials in an ignored `.env.local` or the process environment. Export the required variables in the shell when running the standalone database scripts.

## Verification

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

The offline suite runs without PostgreSQL. Run `npm run db:test` only against the isolated test database described in the migration runbook.

## Project documentation

- [Portfolio overview and full screenshot gallery](docs/portfolio/PROJECT-OVERVIEW.md)
- [Backend roadmap and verified milestones](docs/backend/MASTER-ROADMAP.md)
- [Phase 1 database schema](docs/backend/phase-1/database-schema.md)

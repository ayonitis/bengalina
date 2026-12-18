# Graphify analysis · 2026-12-12

Official existing graphifyy **0.9.124** discovered via pip metadata and the user Python 3.14 Scripts directory. Package metadata links to the official repository. The executable was outside PATH, so the equivalent Python module was used. No package or hook installation. [Official repository](https://github.com/Graphify-Labs/graphify) · [PyPI distribution](https://pypi.org/project/graphifyy/)

Inspected project ignore rules. Copied only .ts/.tsx/.mts/.css from app, components, lib and tests into a local allowlisted scratch snapshot, excluding environment, dependency, build, documentation, image and export paths. Checked code for secret-shaped patterns and verified fixtures are synthetic. Original graph artifacts remain local under work/phase0/graph-input/graphify-out/. No repository uploads or semantic LLM labeling.

Commands in the scratch directory, after inspecting help:

```text
python -m graphify --help
python -m graphify extract . --code-only
python -m graphify cluster-only . --no-label
python -m graphify god-nodes --top 8
python -m graphify explain useDemo
python -m graphify query "placeOrder stock cart coupon"
```

Completed on 15 files, **176 nodes, 435 edges, 12 communities**. Graph is a fresh working-tree snapshot (no Git metadata). Test .mts yielded no extracted symbols and was checked directly. Query text was budget-truncated. AST relationships do not prove runtime behaviour or access controls.

| Graph-derived, checked in source | Consequence |
|---|---|
| useDemo has 29 connections, lib/demo.tsx:62. Store has 20 and Checkout 17. | Highest migration impact is the client context contract. Evidence from direct calls at components/store.tsx:1698 and 2205 and components/admin.tsx:84. |
| DemoProvider has 15 connections, lib/demo.tsx:67. RootLayout imports and mounts it at app/layout.tsx:21. | Keep demo and production modes isolated by boundary. Avoid dual authoritative writes. |
| Cart has 15; traverse to placeOrder, couponQuote, stock checks and deliveryFee. | lib/demo.tsx:140–215 verifies local checks and browser write; future server quote/checkout must replace authority as a unit. |
| Admin has 14, with imported provider and downstream order and management interfaces. | components/admin.tsx:242/624 and admin-management.tsx confirm shared demo state. Move auth and command verification server-side independently of UI. |

Coverage excludes non-code assets, vendor modules and user state. Direct source verification is canonical for migration risks.

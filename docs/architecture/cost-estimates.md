# Operating cost estimate

Research date 2026-12-11. USD budget, before taxes, FX and payment/courier charges. Assumes one owner, a small catalogue, one production database, low transactional mail volume and a single region approved for personal data. Pricing on provider pages and actual invoices controls.

| Service | Development | Early production/month | Notes |
|---|---:|---:|---|
| Next.js hosting | $0 local | $20 base | Vercel Pro is the commercial budget; variable usage and static egress extra. [Pricing](https://vercel.com/pricing) |
| PostgreSQL/Auth/Storage | $0 local development; optional hosted sandbox Free within quota | $25 base | Supabase Pro one project at baseline compute. Storage/auth included subject to caps; additional projects, compute, transformations, disk and egress extra. Pro automatic daily DB backups with seven-day retention. Object bytes need separate protection. [Pricing](https://supabase.com/pricing) |
| Mail | $0 local capture or Free within quota | $0–20 planning allowance | Use auth recovery SMTP and transactional notifications if enabled. Budget cap is an estimate; verify tier and deliverability. [Resend](https://resend.com/pricing) |
| Monitoring | $0 local tools | $0–30 allowance | Error/uptime service and platform logs. Disable PII capture and session replay by default. [Sentry](https://sentry.io/pricing/) |
| Domain | $0 local | $1–3 amortized | Planning allowance $12–36/yr; confirm renewal, local TLD and registrar fees. |
| Independent backup storage | $0 local | $1–10 allowance | Encrypted periodic DB export where supported, plus media manifest and object copy. Confirm egress and restore pricing. [Object storage example](https://developers.cloudflare.com/r2/pricing/) |

Estimated early recurring total **$47–108/month**, excluding variable fees, extra environments and any static IP requirement. An isolated paid staging project adds compute and possibly storage. Do not use production customer data in preview. Budget **$150–400+/month** as a scenario, not a quote, for increased database compute, paid monitoring, dedicated egress and/or point-in-time recovery. Supabase currently lists PITR from $100/month per seven days of retention; recheck when setting RPO. More traffic shifts cost toward function duration, origin bandwidth, image operations and delivery.

Gateway merchant setup and per-order fees, courier base/weight/zone/return charges, COD fees, settlement delays and tax are separate variable cost and cash-flow items. [Bangladesh integration research](integrations-bangladesh.md).

Set billing alerts, access controls and spend reviews. Reforecast using delivered orders, checkout attempts, image egress, backup size and provider invoice data from the launch pilot.

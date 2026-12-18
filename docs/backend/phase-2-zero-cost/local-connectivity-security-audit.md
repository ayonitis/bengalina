# Bengalina Phase 2 local connectivity security audit

December 16, 2026 · Asia/Dhaka

## Result

The development-only health endpoint made a read-only request to the existing Mumbai Supabase project's Auth settings endpoint. Both the local storefront and health route returned HTTP 200. The health JSON contained exactly `connected: true` and `upstreamStatus: 200`. No credential exposure or privileged operation was found in the reviewed connectivity changes.

## Endpoint and credential boundaries

- `app/api/supabase/health/route.ts` loads the key only from `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and checks its publishable-key prefix. It requires `NEXT_PUBLIC_SUPABASE_URL` to match the approved HTTPS origin exactly. It sends the key in the `apikey` header on a GET to `/auth/v1/settings`, rejects redirects, disables upstream fetch caching and times out after five seconds. The route has no database client, admin Auth request, user token, SQL or mutation.
- Success returns a boolean and upstream HTTP status. Upstream rejection returns HTTP 502 with a boolean and upstream status. A thrown request returns HTTP 502 with a fixed reason. Invalid configuration returns HTTP 503 with a fixed reason. Outside development the route returns an empty HTTP 404. It never relays the upstream body, headers, credentials, tokens, connection strings, stack traces or Auth configuration.
- Source and generated development browser assets were scanned without printing matching values. No Supabase secret or service-role key exposure was found. The current app does not import a browser Supabase client. The public environment variable is suitable for a publishable key and must stay free of privileged credentials. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- Git matched `.env.local` against the root `.gitignore` line 5 (`.env*`) and confirmed the file is absent from the index. The exception applies to `.env.example`. Local credential values were omitted from this report.

## Files from the preceding setup

| Action | Project path | Purpose |
| --- | --- | --- |
| Added | `app/api/supabase/health/route.ts` | Development health route |
| Added, ignored | `.env.local` | Project URL and publishable key |
| Modified | `package.json` | Supabase CLI dev dependency |
| Modified | `package-lock.json` | Resolved CLI 3.1.0 and dependencies |
| Added | `supabase/.gitignore` | Local CLI ignore rules |
| Added | `supabase/config.toml` | Local CLI configuration |

Generated local artifacts included `supabase/.temp/cli-latest`, `node_modules/`, `.next/dev/`, `next-env.d.ts`, and `tsconfig.tsbuildinfo`. The plugin installer also updated user-level plugin configuration outside the project. No project documentation, root ignore rules, storefront UI, admin UI, or existing migrations were changed by the connectivity work according to the recorded commands and corroborating timestamps. Git tracks only 13 documents in this checkout, so it cannot provide a full source diff for the setup.

## CLI and hosted changes

The setup record shows `npm install supabase --save-dev` and `npx supabase init`. The local Supabase folder has no link marker, branches directory or migration directory. The project was not linked, and no migration or SQL command ran during setup or this audit. The generated TOML describes local defaults. [Supabase CLI setup](https://supabase.com/docs/guides/local-development/cli/getting-started)

No database tables, Auth users, policies or hosted settings were changed by the recorded setup or this audit. That conclusion follows from the commands and the route's sole read-only hosted operation. Hosted logs and changes by other actors were outside this audit. No paid operations, commits, pushes or deployments were performed.

## Verification

| Check | Result |
| --- | --- |
| Live GET of storefront | HTTP 200 |
| Live GET of health route | HTTP 200 with exactly the two expected fields |
| Six in-memory route checks | Passed. Covered production guard, wrong origin, invalid key format, upstream success, upstream rejection and thrown fetch. The upstream was mocked and no files were written. |
| `npm run lint` | Passed |
| `npm run typecheck -- --incremental false` | Passed with compiler cache writes disabled |
| `npm test` | All five existing commerce tests passed |

## Security concerns and scope

The route uses the development-mode guard and the server's loopback binding. The route has no separate IP check. If the dev server is exposed through a network bind or proxy, callers can trigger an upstream probe and observe the status. The upstream fetch bypasses cache, while the response has no explicit cache-control header. This matters if the route is later placed behind a caching proxy. Database access, session handling, MFA, RLS and role grants remain unverified.

## Specialist contributions

- **Frontend architect** verified server and environment boundaries, local CLI markers, and setup file provenance.
- **UI/UX designer** checked the storefront and admin source for connectivity UI, navigation, and status changes. The only integration in the reviewed UI source directories was the API route.
- **Frontend implementer** traced all response and request paths and scanned client source and generated browser assets for credential exposure.
- **QA tester** independently verified both live GETs and ran five mock-based guard and error checks. Existing commerce tests do not exercise the route.
- **Code reviewer** independently checked the host pin, response minimization, lack of privileges, local configuration interpretation, and residual network exposure.

This report was the only project file intentionally written for the audit. Application source, dependencies, credentials, and hosted resources were untouched.


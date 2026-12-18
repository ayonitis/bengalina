# GitHub integration readiness

Read-only Git check on 2026-12-12. git --no-optional-locks status --short exited 128 (no repository metadata). git ls-remote --symref https://github.com/ayonitis/bengalina.git HEAD 'refs/*' with prompting disabled and no credential helper exited 0 with no refs. The requested remote was empty of advertised refs at observation. The direct web view was unavailable and first sandboxed network call was blocked; the later approved read-only call verified refs.

Future procedure under separate approval: preserve full local backup, verify local project path and remote owner/refs, initialize in place only if owner wants this tree tracked, inspect ignore exclusions and literal staged file list before first commit, confirm remote still empty before any link/push, and stop if refs appear. Never clone over or overwrite the working tree. Compare a new checkout in an isolated directory if needed.

Ignore actual .env files, URLs, operator keys, certificates, backups/dumps, node_modules, .next, Graphify artifacts, real PII and payment/order data. Include only placeholder env example and vetted synthetic fixtures. No init, remote mutation, fetch/pull/clone, branch/tag, commit, push, action setup or deploy occurred.

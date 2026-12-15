# GitHub publishing readiness · 2026-12-15

**Read-only verdict:** The local root was verified as D:/Projects/Websites/Bengalina. No .git metadata at the root or checked parents. Branch, remotes, tracked/untracked index status, working-tree diff and commit history therefore do not exist here. No local history to compare. The approved read-only git ls-remote --symref for HEAD and refs/* returned exit 0 and no refs from https://github.com/ayonitis/bengalina.git. This establishes an empty advertised ref set at observation. Ownership, write access, hidden refs and future remote state were not inferred. Recheck before first publish.

## Sensitive-file audit

Enumerated 153 files excluding the dependency/build trees and .git. Hollow output only: 84 likely text files scanned for private-key markers, common token formats and credential-bearing URLs. Two candidate paths were reviewed as five placeholders in .env.example and one isolated loopback configuration-test fixture in server/db/foundation.test.ts. No unexpected credential-shaped text candidate was found by these patterns. This is heuristic evidence, not proof. No actual .env, dump, key or backup paths identified in the scanned tree. Files under ignored dependency/build trees, binary imagery and archive contents were outside the text scan.

Three unignored archives, docs/backend/phase-0.zip, phase-1.zip and phase-2.zip, contained 9, 12 and 13 Markdown entries by ZIP metadata. Preserve locally and exclude from first publish; embedded content was not scanned. .gitignore already covers .env except example, node_modules, .next, tsbuildinfo, next-env.d.ts, graph output, .bga/.dump/.backup and common keys. Extend approved exclusions later for ZIP/export archives, raw PostgreSQL data, key stores, local scratch, editor credentials and test evidence/logs; this audit did not edit ignore rules. Never add real customer/payment records, keys, endpoint credentials or restore artifacts.

Preserve reviewed application code, lockfile, local public images, plain-text architecture and phase docs (review content), tests, migration/bootstrap SQL, placeholder example and original roadmap. Make a complete separately stored and access-controlled local backup including private/untracked files, verify hashes and restore into a different directory before any Git initialization. Keep scratch/backup outside the repository and do not clone over the project.

## Future approved first publish

Run only under explicit approvals for initialization, remote configuration, commit and push. From the verified root, repeat read-only ref check, stop if refs appear, review local identity and branch name, and stage only explicit paths. The trusted directories below must themselves be enumerated and scanned first. Stage the actual individual reviewed Markdown filenames under docs; no blanket docs add because ZIP files are present. Review staged diff locally without exposing secrets and scan the index, then proceed only with approval.

```powershell
git ls-remote --symref https://github.com/ayonitis/bengalina.git HEAD 'refs/*'
git init -b main
git add -- .gitignore .env.example README.md package.json package-lock.json tsconfig.json eslint.config.mjs postcss.config.mjs next.config.ts
git add -- app components lib public/images server tests
git add -- ':(glob)docs/**/*.md'
git status --short
git diff --cached --name-status
git diff --cached --check
git remote add origin https://github.com/ayonitis/bengalina.git
git remote -v
git ls-remote --symref origin HEAD 'refs/*'
git commit -m "Initial import of Bengalina"
git push --set-upstream origin main
```

The docs glob is suitable only after **every** matched Markdown file is cleared for publication; otherwise pass exact approved filenames. Scan the actual staged blobs with a vetted secret scanner before commit. If the remote has history, halt and separately compare a temporary checkout outside this tree. Prefer reviewing an import onto the remote history or a separate destination over combining unrelated histories. If an unexpected staged change appears, stop and unstage only that approved path without touching working files. If a secret has already been disclosed, rotate/revoke and use an approved remediation plan. Never use force-push, hard reset, clean, overwrite, rebase or unrelated-history merge as an automatic fix. No future publish commands were executed during this audit. [GitHub first-publish guide](https://docs.github.com/en/get-started/git-basics/adding-a-local-repository-to-github-using-git)

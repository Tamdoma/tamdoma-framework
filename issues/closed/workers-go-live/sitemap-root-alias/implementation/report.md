# Report: sitemap-root-alias

Serial-solo run (every plan wave holds one unit); A implemented the plan itself, no workers.

## Base and head

- Base (`AKROGON_BASE` / `origin/main`): `ff9c9a8ea9430bdcd39b21171804b97150d99f74`
- Committed head: `9aff4338718bdf377b98dbb4887d9e2f76bb6bd2`
- Refresh: branch already on `origin/main` at implement start and at end; no rebase needed.

## Changed files

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (commit `276aed9e5`, `Test-Change` trailer): three new tests for criteria 1–3, shown red at base before product code.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (commit `9aff43387`): `fetchSitemapResource` uses `redirect: "manual"` and records the raw `Location`; `SitemapFetchResult` response variant gains `location: string | null`; `classifySitemapRoots` gains the exact-target alias case through `sitemapAliasTargets`; `SITEMAP_HTTP_ERROR` context gains `flat_location`/`index_location`; `requireChunkResponse` context gains `location`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (commit `9aff43387`): served-sitemap invariant gains the alias clause.

## Criterion proofs (committed head `9aff43387`)

1. Criterion 1 → `check c1-alias-roots: 0` — `bun test --timeout=30000 --test-name-pattern "sitemap root alias resolves" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: 1 pass, 20 expects (10 cases: 5 statuses × 2 directions; relative `Location` on the 301 index→flat case, exactly two root requests). Log: `implementation/check-c1-alias-roots-1792602473192-3425643.log`. Red at base recorded in plan.md.
2. Criterion 2 → `check c2-non-alias-redirects: 0` — `bun test --timeout=30000 --test-name-pattern "sitemap root alias rejects|retries transient HTTP and transport" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: 2 pass, 36 expects (8 rejected-redirect cases assert `SITEMAP_HTTP_ERROR` with both statuses and `flat_location`/`index_location`; existing transport-retry test still green for `SITEMAP_FETCH_FAILED`). Log: `implementation/check-c2-non-alias-redirects-1792602475583-3425766.log`.
3. Criterion 3 → `check c3-chunk-and-dual: 0` — `bun test --timeout=30000 --test-name-pattern "sitemap chunk redirect" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: 1 pass (chunk 301 halts `SITEMAP_HTTP_ERROR` with `chunk_url`, `status_code: 301`, `location: "/sitemap-1.xml"`; two 200 roots still halt `SITEMAP_MULTIPLE_ARTIFACTS`). Log: `implementation/check-c3-chunk-and-dual-1792602475582-3425768.log`.

## Checks

- `akrogon verify` on `9aff43387`: green — `verify leaf 9aff4338718bdf377b98dbb4887d9e2f76bb6bd2: green`, cheap log `implementation/check-cheap-1792602524314-3426626.log`. `merge_checks` not run (merge phase only).

## Limitations

- Bun's `redirect: "manual"` behavior was proven once against Cloudflare's edge (recorded in `readiness.yaml`/`forks/sitemap-alias.md`); the tests exercise the boundary at stubbed `globalThis.fetch` with constructed 3xx responses, per standing design.
- Standing dissent B (chunks could keep following redirects; a disposable Worker `_redirects` proof) recorded in the fork; the locked decision adopted the single manual rule.

No known-unverified criteria, no Nits self-observed.

## check.fix — 2026-10-21 (F1 handed to A by B)

- Fix: B's F1 — the three new tests stubbed fetch without reading `init`, so nothing proved `redirect: "manual"` reached the real fetch; removing the option left every assertion green.
- Repair (commit `fe67110ec`, `Test-Change` trailer): each of the three test stubs now asserts `init?.redirect === "manual"` on every root and chunk request (c1: 10 alias cases; c2: 8 reject cases; c3: chunk + dual-200 stubs).
- Red proof of the gap: `check fix1-manual-red: 1` (`implementation/check-fix1-manual-red-1792602756351-3450475.log`) — with `redirect: "manual"` removed from `fetchSitemapResource`, all three tests fail (the init assertion rejects inside the stub, fetch throws, retries exhaust → `SITEMAP_FETCH_FAILED`). Product file restored unchanged before the commit.
- Rerun on head `fe67110ec`: `check c1-alias-roots: 0` (`check-c1-alias-roots-1792602782816-3453926.log`), `check c2-non-alias-redirects: 0` (`check-c2-non-alias-redirects-1792602785868-3454704.log`), `check c3-chunk-and-dual: 0` (`check-c3-chunk-and-dual-1792602785865-3454706.log`).
- `akrogon verify` on `fe67110ec`: green — `verify leaf fe67110eca45caaba9eda40035c46c2fa7b7d4bd: green` (`check-cheap-1792602817787-3455097.log`).
- Reviewed base/head prior: `ff9c9a8ea`/`9aff43387`; handed-off base/head: `ff9c9a8ea`/`fe67110ec`. Branch still on `origin/main` (fetch confirmed, no rebase).

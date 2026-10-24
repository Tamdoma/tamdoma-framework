# Review A: sitemap-root-alias

- Base: `ff9c9a8ea9430bdcd39b21171804b97150d99f74`
- Reviewed head: `9aff4338718bdf377b98dbb4887d9e2f76bb6bd2`
- Diff: 3 files, +155/−3 (deploy-core.ts, deploy-core.test.ts, SKILL.md).

## Findings against plan and criteria

- D1–D7 land as decided: `redirect: "manual"` on every sitemap fetch, `location` on the response variant, alias predicate `sitemapAliasTargets` (3xx set + `URL.canParse` + exact `toString()` equality + other side 200), `flat_location`/`index_location`/`location` context keys, unchanged evidence shape and unchanged `requireSitemapResponses`/retry path.
- Criterion 1: covered by `sitemap root alias resolves to the other root` (10 cases; 301 index→flat uses relative `Location`; exactly two root requests asserted; evidence `toEqual`). Red-first recorded in plan.md and reproduced (`check c1-alias-roots: 1` at base, `: 0` at head).
- Criterion 2: all eight named reject shapes plus target-non-200 assert `SITEMAP_HTTP_ERROR` with both statuses and both location keys; `SITEMAP_MULTIPLE_ARTIFACTS` is unreachable for non-200 pairs. `SITEMAP_FETCH_FAILED` path unchanged and still green.
- Criterion 3: chunk 301 halts `SITEMAP_HTTP_ERROR` with `chunk_url`, `status_code`, `location`; dual-200 roots still halt `SITEMAP_MULTIPLE_ARTIFACTS`.
- Edge check: self-redirect, mutual redirect, other host/scheme/port/query/fragment and 3xx-to-3xx chains all resolve to non-equal `toString()` comparison or non-200 target → `SITEMAP_HTTP_ERROR`, matching the locked design.
- Docs: SKILL.md:274 invariant updated and accurate; `kit/quickref.md` and `.claude/skills/AREA.md` carry no claim this diff makes stale. No `AREA.md` in the reviewed diff.

## Verification evidence

- `check c1-alias-roots: 0` — `implementation/check-c1-alias-roots-1792602473192-3425643.log`
- `check c2-non-alias-redirects: 0` — `implementation/check-c2-non-alias-redirects-1792602475583-3425766.log`
- `check c3-chunk-and-dual: 0` — `implementation/check-c3-chunk-and-dual-1792602475582-3425768.log`
- `akrogon verify` on `9aff43387`: green — `verify leaf 9aff4338718bdf377b98dbb4887d9e2f76bb6bd2: green` (`implementation/check-cheap-1792602524314-3426626.log`)

## Verdict

`ready` — no Fixes, no Nits, no operator actions.

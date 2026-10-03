# Brief U8R: sitemap SEO filter, route siteUrl, e2e green

## 1. Goal

Apply the two source-verified pattern fixes and run the e2e suite fully green. Plan notes R5a, R5b; acceptance AC7. Prerequisite: U8's spec exists (copied into this worktree as the starting state) and U9 is landed.

## 2. Numbered acceptance criteria

- U8R.1: `kit/emdash/pattern-emdash-sitemap-route.ts` and the fixture copy `site/src/pages/sitemap.xml.ts` fetch `SELECT content_id FROM _emdash_seo WHERE collection = ? AND seo_no_index = 1` per walked collection (batched with the existing counts queries) and drop walked entries whose `data.id` is in the returned set, before calling `buildSitemapUrls`. A comment cites the cause: the list loader never selects `_emdash_seo` (single-entry path only), so walked `data.seo` is always absent. `sitemap-builder.ts` is unchanged.
- U8R.2: Every `getSeoMeta` call in content routes passes `siteUrl: Astro.site?.origin`: patterns `pattern-emdash-{home,entry,offer,offer-variant}-route.astro` and fixture copies `site/src/pages/{index,about,locations/[slug],blog/[slug],[offer_slug],[offer_slug]/v/[variant]}.astro` (grep to confirm the full set; the 404 route keeps `canonical: null` and is untouched).
- U8R.3: `bun run test:e2e:emdash-kit` passes all tests including the noindex leg (north-town `noIndex: true` via REST drops `/locations/north-town` from the next `/sitemap.xml`) and a baseline canonical assertion (`/about` emits `<link rel="canonical">` naming the run's local origin). Trace left under `.e2e-evidence/`.
- U8R.4: `bun test ./test/emdash-kit/` stays green, both checkers exit 0 on `site/`, and `git status` after the e2e run shows only owned files (no `.emdash/`, `node_modules/`, `.wrangler/`, `test-results/`, evidence, or `emdash-env.d.ts`).

## 3. Read-first list

- `plan.md` notes R5a, R5b (leaf folder, read-only reference)
- Landed: `kit/emdash/pattern-emdash-sitemap-route.ts`, `site/src/pages/sitemap.xml.ts`, the four route patterns, the fixture routes, the starting `test/emdash-kit/e2e.spec.ts`
- Verified facts: `_emdash_seo(content_id, seo_no_index)` with `noIndex === (seo_no_index === 1)`; walked entry ULID at `data.id`; `getSeoMeta` canonical = explicit `seo.canonical` else `siteUrl + path` else null; `Astro.site` is set from `SITE` (local origin in e2e).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: the sitemap pattern + fixture copy (R5a filter only), the four route patterns + six fixture routes (`siteUrl` line only), `test/emdash-kit/e2e.spec.ts` (noindex/canonical legs), `test/emdash-kit/.gitignore`. Prerequisite landed: everything through U9.

No builder, checker, adapter, or seed changes. If the noindex SQL returns no rows while the REST re-GET shows `noIndex: true`, match on `entry.id` as well and report which key matched.

## 5. Do-not, reasons and exceptions

- Do not mutate loader entries to attach fake `seo` objects: the filter is an explicit ID-set drop in the route. Exception: none.
- Do not change `sitemap-builder.ts`: its contract and tests stand. Exception: none.
- Do not weaken any e2e assertion to green: each pins a probe-recorded failure. Exception: a mismatch with the failing output and trace path.
- Do not commit runtime artifacts. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: filter by ID set, no builder edits, no weakened assertions, no artifacts committed; mismatches come back to A.

## 6. Ordered steps

1. Apply the R5a filter to the pattern and fixture copy; add the cause comment. (~10 files, under 32 turns.)
2. Add the `siteUrl` line to the four patterns and six fixture routes; grep-confirm the set and that 404 is untouched.
3. Adjust the spec's noindex leg if needed and add the baseline canonical assertion; run the e2e command to full green (U8R.3).
4. Run the unit suite, both checkers, and the git-status proof (U8R.4), then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun run test:e2e:emdash-kit` and `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U8R.1-U8R.4 hold with pasted results (e2e totals, sitemap excerpts before/after the noindex write, canonical link value, suite totals, checker exits, git status). Record the trace path, e2e wall time, and which ID key matched the noindex set.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

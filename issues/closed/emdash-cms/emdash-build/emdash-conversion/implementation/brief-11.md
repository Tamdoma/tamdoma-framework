# Brief U11: render-parity remainder (emdash-conversion)

## 1. Goal

Close the last 50 compare issues so the happy path is clean on both fixtures: layout SEO/nav/footer parity, gallery media resolution, and product/category routes rendering through the EmDash layout. This is the first real proof of brief C5-clean, C6 (`run-gates` exit 0 on the real crawl), and unblocks the spine.

## 2. Numbered acceptance criteria

1. Main fixture real chain (scratch copy, real `write-profile` → `build-seed` → `fill-local` → `crawl-compare`): `crawl-compare` exits 0 with zero issues.
2. Landing fixture real chain with `--offer-slug spring-sale`: `crawl-compare` exits 0 with zero issues.
3. `/categories/*` and `/products/*` render their content (no empty pages, no `title`-vs-`seo` prop mismatch). Fix minimally in `write-profile` (rewrite kept static routes to the new layout's props) or the kit layout pattern (accept legacy props); record why the chosen side is correct. These routes still render from `src/data`, never EmDash.
4. Gallery/media images resolve on the EmDash side: the entry route (or kit adapter it calls) resolves media `{id}` values to servable URLs for the shared `comp-*` components. The original-digest comparison passes on real bytes.
5. Layout parity per route: title, meta description, canonical, JSON-LD (framework graph, no EmDash generic script, never null), links, navigation, section text, scripts. Seed values where the diff is data (`build-seed` SEO values only, no shape/CLI change); kit pattern where the diff is template (layout/entry-route/media, minimal, with kit tests green). No normalizer change (not owned; if a dev-only node is genuinely missing, mismatch with evidence).
6. `run-gates.ts` exits 0 on the scratch crawl of criterion 1 (first real C6 proof). `bun run test:e2e:emdash-conversion` still passes (no admin regression). Full skill `bun test` + kit `emdash-kit` suite (if kit touched) + section 7 green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/u6r-evidence/` (MUST read first: `main-compare-report.json` issue list, `main-emdash-index.html` vs `main-static-index.html` pair, `commands.txt` wall times)
- `implementation/u10-report.md` (fixture/components/dist notes), `u6r-report.md`, `u4-report.md`
- Kit `pattern-emdash-layout.astro`, `pattern-emdash-entry-route.astro`, `pattern-emdash-home-route.astro`, `adapters.ts`, `EmDashImage` pattern vs static fixture layout/pages
- `scripts/build-seed.ts` SEO block, `scripts/write-profile.ts` page handling

## 4. Change list and needed interfaces

Owned paths: `test/fixture/**` (layout/pages/data tweaks only, dist regen if markup changes), `scripts/build-seed.ts` (SEO values only) + its test assertions, kit `pattern-emdash-{layout,entry-route,home-route}.astro` + `adapters.ts` (minimal parity fixes), kit e2e site copies ONLY if a parity test requires, `scripts/write-profile.ts` (product/category compat only), `test/build-seed.test.ts` + `test/fixture-structure.test.ts` (assertion updates).
Landed prerequisites: U1-U8, U10, U6r-U8r. Consumed output: U6r evidence + reports.
Explicitly NOT owned: normalizer, crawl/fill/compare libs, export/import, e2e spec (run it, do not edit), labels catalogs.

## 5. Do-not, reasons and exceptions

- Do not weaken the compare (no normalizer edits, no stripping assertions, no fixture-gaming like deleting differing sections). The parity must be genuine. Exception: none.
- Do not change any CLI or seed/slug shape. Exception: none.
- Do not put product/category data in EmDash; kept routes render from `src/data`. Exception: none.
- Do not mirror kit fixes into the kit e2e site unless a parity test demands it. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: genuine parity only, stable contracts, products stay static, minimal kit touch; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; reproduce the 50 issues on scratch; diff the HTML pair aspect by aspect (all criteria).
2. Product/category compat fix (C3). Media resolution fix (C4).
3. Layout parity fixes, data first then template (C5).
4. Both chains to zero issues (C1, C2). Real `run-gates` + e2e + suites + section 7 (C6).
Advisory size: about 12 files, under 40 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted results (wall time), both zero-issue crawl outputs, `run-gates` exit 0, e2e pass, suites + section 7. Commit only owned paths; return the commit ID. Explain each fix as product bug vs fixture gap with one line of evidence each.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

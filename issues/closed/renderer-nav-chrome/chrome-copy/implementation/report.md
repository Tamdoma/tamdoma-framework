# Implementation report: chrome-copy

Base: `ccf6365578f73af526dbc905b5276e1b6a78663b`
Head: `4065ec3213927a31dca8e3927f5120a0f46dd0ef`
Lane: 12 commits (9 worker units + 3 B fixes), worktree clean, no
`issues/` files on the branch, all worker worktrees removed.

## Changed files and reasons

Shared + schema (U1 `39413fe17`):
- `_shared/libraries/chrome-copy.ts` (new): `ChromeJson`,
  `parseChromeJson`, `normalizeChromeString`, `SECTION_KINDS`,
  `sectionRoots`, `chromeStrings`, `ChromeCopyHalt`. Type-only
  vocabulary import; frozen-bundle safe.
- `_shared/libraries/chrome-copy.test.ts` (new): 13 cases.
- `write-satellite-content/data/chrome.schema.json` (new): artifact
  contract.

Content docs (U2 `d59f4e652`): `prep.md` chrome step, new
`shared/chrome-copy-instruction.md`, new
`targeted/repair-chrome.md`, SKILL rows in write-satellite-content
and write-satellite-batch (`batch.repairs.chrome`).

Build freshness (U5 `f646b30bc`): `build-record.ts` (+`chrome` key,
tolerant parse), schema, test.

Verify + emit (U3 `74de317ed`): `verify-network.ts` chrome gate
(`VERIFY_CHROME_MISSING` halt only when missing;
`chrome_copy_invalid`/`chrome` otherwise, `site/chrome` bucket,
chrome repair brief), `gate-repairs.ts` kinds, test (26 pass).

Review lane (U6 `3e083094f`): `satellite-review-records.ts` chrome
finding + widened envelope kind, `verify-rendered-review.ts` chrome
merge, `apply-review-repair.ts` lookup, two subroutine doc rows.

Renderer (U4 `29519877a`): `context.ts` (`PageContext.chrome`),
`site-dist.ts` (chrome load, section-root nav, noindex filters),
`render-page.ts` (strapline, footer_line, chrome 404, robots meta),
`sitemap.schema.json` (`noindex`), `PageContext` constructors,
`render-page.test.ts` (+8).

B fix (`4779b2509`): chrome repair entries use unit id `site/chrome`
so mixed assignment+chrome envelopes stay dispatchable (batch-lane
rejects one unit id in two batches). Deviates from plan's
`unit_id:site`; recorded for review.

Audit (U7 `97f4cc358`): new `chrome-repeat.ts`
(`CHROME_COPY_REPEAT` / `CHROME_COPY_UNREADABLE`), `audit-core.ts`
call site, unit test, fixture chrome writes in `run-fixtures.ts`.

B fix (`31b0fa73f`): `apply-review-repair.ts` finds by unit id then
rejects non-assignment kinds (preserves `REVIEW_REPAIR_INVALID`
semantics for the existing test); inventory registers
`chrome-copy.ts` as a closed-set surface; discovery excludes
`/renderers/` (frozen byte-copies, pinned by closure.json) and drops
the two stale frozen-asset manifest entries.

Freeze (U8 `cc5497604`): `RENDERER_VERSION` 1.1.0→1.2.0,
`modules.json` bump (precedent 2de8a2125), `fixture-ctx.ts`
chrome canning + mechanical sitemap↔pages reconciliation (missing
routes get minimal pages, orphaned markdown pruned; weave-manifest
untouched), `renderers/1.2.0/`, `renderer-expectations/1.2.0.json`.

E2E (U9 `a13078cc4`): `chrome-copy-e2e.test.ts`,
`chrome-copy-e2e-run.ts`, fixtures dir. Independent 5-site network
(4 types + read-only peer) through real init/providers/pools/plan,
programmatic content, real verify, frozen 1.2.0 render, real audit,
real `batch-lane repair` + `inject-context.ts` repair loop.

B fix (`4065ec321`): variant-assignment fixtures pinned 1.1.0→1.2.0.

## Commands run with results and artifact paths

From the lane worktree (B runs; workers ran the same gates in theirs):

- `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts`
  → 1 pass, 45 expects. Output: `/tmp/chrome-copy-e2e-ASaPbm`
  (exit 0; run output saved under OS temp per criterion 8).
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing
  test-audit-backlink-portfolio warnings only).
- `bun run hooks:selftest` → 1885 pass, 0 fail, 123 files.
- Leaf suites: chrome-copy 13/0, build-record 8/0,
  satellite-review-records 16/0, verify-network 26/0, render-page
  16/0, variant-assignment 11/0, chrome-repeat 5/0, e2e 1/0.
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
  → 122 PASS, 0 FAIL.
- `bun run skills:typecheck` → exit 0.
- Freeze: `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
  (in U8 tree) → `froze renderer 1.2.0 (11 closure files)`;
  1.2.0 expectations verified reproducing (out-of-band verify logic,
  runner aborts at pre-existing 1.0.0 mismatch — see below).

## Known limitations

- L1: fixture-network sitemap/markdown mismatch (page-records
  generator rewrite f92040ce9 vs recorded 04-content) is live at
  base and on main with no owning leaf. Clean-base proof (scratch
  worktree at AKROGON_BASE, since removed): fixture render fails
  `NETWORK_BUILD_FAILED | site site-1 render: sitemap route
  /plumbing-fixtures-and-appliances-repair/mitman has no markdown
  page`; `run-render-sites -t "rerender is deterministic"` and the
  tight-list test fail at base. Consequence: `test:render-satellite`
  (8 e2e cases) and old-version renderer-expectations stay red;
  full fixture re-record is out of scope. Our leaf improved the
  render path (reconciliation: renders pass; 9/11→8/10 red in the
  render dir after the variant-pin fix) and added no new redness.
- L2: `run-render-sites.test.ts:195` asserts hardcoded 404 copy
  (`toContain("Page not found")`); unreachable while L1 is red, but
  must be updated to canned chrome copy when fixtures are
  re-recorded upstream.
- L3: `parseChromeJson` throws on the first violation, so one
  `chrome_copy_invalid` item per verify run; the repair loop
  converges on rerun.
- L4: rendered-review `chrome` repair entries have no automated
  applier (plan open limitation); remediation is the content chrome
  lane plus re-render and re-review.
- L5: schema `maxLength: 22` applies to the raw label while parse
  checks the trimmed value (U1 note); parse is authoritative.
- L6: U9's return lacked an explicit "Unverified criteria" line;
  B's own green runs above close the gap (nothing unverified).

## Repair round 1 (check.fix)

Reviewed head `4065ec321` → repair head `c763ed89c`.

- `875cfff10` (worker R1): canned `chrome.json` in
  `readable-outbound-links-e2e` (10/10), `content-batch-negative`
  (5/5, `UNMAPPABLE_FINDING` path restored),
  `editorial-identity-e2e` fixtures (2/2); `canChrome` now embeds
  the site id in every string with pairwise `compareChromeStrings`
  proof of zero hits across the four fixture sites (worst label 22
  chars); N1 comment reworded. E2E still green.
- `c763ed89c` (B): re-recorded `renderer-expectations/1.2.0.json`
  for the new canned strings (4 hash lines), then verified with the
  unmodified suite logic (old pre-existing-red versions temporarily
  hidden): `[PASS] expectations 1.2.0 reproduce on Bun 1.4.2` and
  `[PASS] current source reproduces frozen 1.2.0`.
- Accepted without change: nits A-F2 (404 lede duplication,
  within spec), A-F3 (verify root-check skip on unreadable sitemap;
  render halts later), A-F4 (reconcile covers render, not audit;
  upstream L1).

## Unverified criteria

None. All 9 brief criteria hold: per-site file + schema (1), shared
section roots (2), prep writing step (3), verify gate + both repair
lanes (4), renderer source + 404 + freshness incl. shared noindex
with contact-page still unmerged (5), audit repeat check with
read-only peers (6), frozen 1.2.0 with released versions untouched
(7), e2e per the pass contract incl. repair-injector loop and three
named negatives (8), configured checks green (9).

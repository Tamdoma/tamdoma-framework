# Plan: meta-summary-table

Contract: `design.md` (debate off, direct synthesis). Repo `framework`, worktree `/home/ivan/.akrogon/worktrees/framework/meta-summary-table`, branch `meta-summary-table`. Serial-solo: one unit, A implements.

## Done-criteria
1. A summary-table title containing `\|` parses as one cell holding a literal `|`.
2. A mapping with a summary table and per-page detail blocks yields exactly one plan row per summary row, and detail blocks add fields only to rows the table holds.
3. A detail block for a route the summary table lacks adds no plan row.
4. A backticked route in the table or a detail block matches the same row as the plain route.
5. Removing one page's summary row removes that page from the plan.

## Defects (issue #243, confirmed against live code)

- `meta-mapping.js:9` `splitMarkdownRow` splits on every `|`, so a title like `Drain Cleaning \| Repair` becomes two cells and shifts description and keyword fields.
- `parsePageMappingTables` commits a plan row for any detail block carrying a `url` field, so a detail block under a route absent from the summary table invents a row the plan never authorized, and the "one row per summary row" contract breaks.
- `normalizeRouteKey` never strips backticks, so a `` ` /route/ ` `` URL keys to a different record than the plain `/route/` and summary/detail halves split into two rows.

## Decisions

- **D1**: `splitMarkdownRow` splits only on unescaped `|`. Mechanism: scan cells; on `\` append the following char literally and skip it (`\|` yields `|`, `\\` yields `\`, so `\\|` correctly ends the cell at the unescaped pipe). Applies to every row the parser reads: summary table cells keep literal pipes in titles and descriptions; detail `Field | Value | Notes` rows split the same way.
- **D2**: `normalizeRouteKey` strips one pair of surrounding backticks before fragment/leading-slash/lowercase/trailing-slash handling. Route keys come only through this function (summary `cells[0]`, detail `url` values, consumer lookups), so one change covers backticked routes in both surfaces.
- **D3**: `parsePageMappingTables` commits only when `records.get(routeKey)` already holds a summary row. A detail block for a held route merges `primary_keyword` plus fallback title/description exactly as today; a detail block for a missing route is dropped. The summary table alone owns page membership; detail blocks only enrich.
- **D4**: `Open for the plan:` — importers of `meta-mapping.js` are `meta-plan-summary.js`, `test/meta-content-coverage.test.ts`, and `scripts/test-meta-content-coverage-cases.ts` only. Every caller builds mappings where each page has a summary row; none reads a detail-only row. The membership rule changes no consumer behavior. No doc names a different contract.
- **D5**: Doc change is one line in `meta-slice.md` stating the summary table owns membership, detail blocks only enrich, `\|` stays literal, and backticked routes normalize to the plain key. Record `route`/`title`/`description` values stay as-written (display values), only the map key normalizes.
- **D6**: No new registry and no second shape copy. The parser edits stay inside `meta-mapping.js`; `meta-plan-summary.js` needs no code change (system rule 4).

## Read-first

- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` — the only edited code surface.
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` — the real consumer and proof entry.
- `.claude/skills/test-verify/test/meta-content-coverage.test.ts` — the test file being extended.
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md` (and `producer-national`, `producer-ecommerce`) — recorded producer outputs; summary table plus detail blocks.
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` — the parser contract doc.
- `learnings/LESSONS.md` — reviewed; no lesson bears on this change.

## Waves

**Wave 1 (sole unit, serial-solo — A implements)**

- Owns: `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js`, `.claude/skills/_shared/libraries/meta-slice/meta-slice.md`, `.claude/skills/test-verify/test/meta-content-coverage.test.ts`.
- Shared test resources: none (read-only fixture recordings).
- Must land first: nothing.
- Tasks: D1, D2, D3 in `meta-mapping.js`; D5 line in `meta-slice.md`; keep the committed tests green.

## Criterion proofs

Each new test lands in `.claude/skills/test-verify/test/meta-content-coverage.test.ts` and runs through `bun test`; the fixture test exercises the real `meta-plan-summary.js` CLI (design: "proof calls the real parser through `meta-plan-summary.js`").

### C1 — escaped pipe is one cell (synthetic, labelled)

- Test: `meta-mapping parser keeps escaped pipes as literal pipes in summary cells (synthetic)`. Producer-local recording with title `Drain Cleaning Services - Harrison - Spine Plumbing Co` rewritten to `Drain Cleaning \| Repair Services - Harrison` in the summary row and its detail `Title Tag`.
- Observation: parsed `Map` — before: `/services/drain-cleaning` title truncates at `Drain Cleaning \`, description becomes `Repair Services - Harrison`, `primary_keyword` empties; after: one row, title `Drain Cleaning | Repair Services - Harrison`, correct description and keyword.
- Failure caught: pipe-bearing titles silently corrupting every downstream plan field.
- Command: `bun test --test-name-pattern "escaped pipes" .claude/skills/test-verify/test/meta-content-coverage.test.ts`. Size: seconds. Rerun: on any `splitMarkdownRow` edit.

### C2 — recorded mappings, one row per summary row (real good case)

- Test: `meta-plan-summary emits one enriched plan row per summary row on recorded mappings`. Runs `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <fixture>` for all three recordings.
- Observation: CLI JSON — before and after: `plan` length 4 per fixture, plan routes matching the summary set, non-empty title, description and `primary_keyword` per row, no `*_MISSING` or `*_DUPLICATE` violations. This is the green good-case gate, not a red defect test.
- Failure caught: a fix that breaks the producer's real output shape (regression).
- Command: `bun test --test-name-pattern "recorded mappings" .claude/skills/test-verify/test/meta-content-coverage.test.ts`. Size: seconds. Rerun: on parser or fixture changes.

### C3 — unlisted detail block adds no row (planted defect)

- Test: `meta-mapping parser ignores detail blocks for routes the summary table lacks (synthetic)`. Recording plus one extra `### Orphan` block with `url` `/orphan/` and fields.
- Observation: parsed `Map` — before: 5 rows, `/orphan` present with detail title/description; after: 4 rows, `/orphan` absent.
- Failure caught: plan contradicting the summary membership it declares.
- Command: `bun test --test-name-pattern "summary table lacks" .claude/skills/test-verify/test/meta-content-coverage.test.ts`. Size: seconds. Rerun: on `parsePageMappingTables` edits.

### C4 — backticked route matches plain row (planted defect)

- Test: `meta-mapping parser matches backticked and plain routes to the same row (synthetic)`. Summary row rewritten to `` | `/contact/` | `` while its detail block keeps plain `/contact/`.
- Observation: parsed `Map` — before: 5 rows (`/contact` and a backticked key coexist, `/contact` keyword lost); after: 4 rows, `/contact` enriched with `plumber contact harrison`.
- Failure caught: cosmetic markdown formatting splitting one page into two plan rows.
- Command: `bun test --test-name-pattern "backticked" .claude/skills/test-verify/test/meta-content-coverage.test.ts`. Size: seconds. Rerun: on `normalizeRouteKey` edits.

### C5 — removed summary row removes the page (planted defect)

- Test: `meta-mapping parser drops a page whose summary row is removed (synthetic)`. Recording with the `/contact/` summary row deleted but its detail block left in place.
- Observation: parsed `Map` — before: 4 rows, `/contact` resurrected from its detail block; after: 3 rows, `/contact` absent.
- Failure caught: a page surviving removal because a detail block recreates it.
- Command: `bun test --test-name-pattern "summary row is removed" .claude/skills/test-verify/test/meta-content-coverage.test.ts`. Size: seconds. Rerun: on `parsePageMappingTables` edits.

## Check log

Tests committed first (red before product code, per plan.synthesis):

- `check c1-escaped-pipes: 1` — title parses as `Drain Cleaning \`, description shifts to `Repair Services - Harrison`, keyword lost. `check-c1-escaped-pipes-1792269346289-3838613.log`
- `check c2-recorded-mappings: 0` — green good case: 4 plan rows per recording, all enriched, no MISSING/DUPLICATE violations. `check-c2-recorded-mappings-1792269353123-3843608.log`
- `check c3-unlisted-detail: 1` — map size 5, `/orphan` row invented from a detail block. `check-c3-unlisted-detail-1792269346628-3838903.log`
- `check c4-backticked: 1` — map size 5, `` ` /contact/ ` `` and `/contact/` split into two rows, keyword lost. `check-c4-backticked-1792269346766-3839092.log`
- `check c5-row-removed: 1` — map size 4, `/contact` resurrected from its detail block. `check-c5-row-removed-1792269346890-3839285.log`

(One earlier `c2` run failed on route-string expectations missing trailing slashes; corrected to the as-written summary routes `/contact/` etc.)

## Docs

Affected doc: `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` (D5). No agent doc or other human doc describes the parser contract — `dev-build-astro`, `test-audit-technical-seo`, `write-review-copy` and `_template` SKILL.md references are path/ownership mentions only.

## Env

`akrogon status meta-summary-table` lists no `Missing:` env names; design declares no credentials. No operator blockers.

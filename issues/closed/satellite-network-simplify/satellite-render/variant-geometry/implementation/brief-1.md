# Brief U1: distinct header/hero geometry + Playwright proof

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-geometry-u1`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-render/variant-geometry/plan.md`

## 1. Goal

Implement plan D2 (header geometry), D3 (hero geometry), D5 (Playwright geometry test), D8 (keep base `.hero` string), and the D9 typecheck entry for the new test file. Delivers AC1 and AC2.

## 2. Numbered acceptance criteria

- G1: `headerModule` emits three structurally distinct markups: brand-left is one flex row with brand left and nav right; brand-center is a column stack with brand centered row 1 and nav centered row 2; nav-minimal is a compact single row, brand only, no nav list. Matching rules live in `styles.ts`.
- G2: `heroModule` emits three structurally distinct markups: hero-lede is left-aligned h1 + lede paragraph carrying a `lede` class; hero-split is a two-column grid (text column + `.hero-side` card built from `ctx.nav` with a heading and up to 3 links, no new assets) collapsing to one column under `48rem`; hero-plain is a centered h1 only with no lede. The emitted stylesheet keeps the exact string `.hero { padding: 2rem 0; }` as the base rule; per-variant padding goes on variant classes.
- G3: New `test/variant-geometry.test.ts` under `bun:test` renders all 9 header x hero combos via `renderPage` with a fixed fixture ctx (3+ nav entries, fixed title/lede, stylesheet from `tokensToStylesheet` inlined into `page.setContent`), at 1440x900 and 360x800, headless Chromium, trace on retained to `.temp/variant-geometry/trace.zip`, no video. At 1440 every header_nav pair differs by 24px or more on brand x, nav top, or header height; every hero pair differs by 24px or more on h1 x, hero height, or lede presence/width; hero-split text and side columns have disjoint x-ranges. At 360 every combo renders with no horizontal overflow. Hierarchy/columns/footer variants render in the matrix with structural assertions (breadcrumbs nav, content aside, footer cols) instead of box diffs.
- G4: Red then green: the new test fails against the pre-change markup and passes after. Paste both runs.
- G5: Columns/footer markup and all existing `render-page` tests are unchanged in behavior; `render-page.test.ts` passes unmodified.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (headerModule, heroModule)
- `.claude/skills/dev-render-satellite/templates/styles.ts` (variant rules)
- `.claude/skills/dev-render-satellite/templates/context.ts` (PageContext)
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` (ctxA fixture pattern to copy)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`tokensToStylesheet` call pattern)
- Plan D2, D3, D5, D8 and N1; this skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these): `scripts/render-page.ts` (headerModule + heroModule only), `templates/styles.ts` (variant rules only), `test/variant-geometry.test.ts` (new), `package.json` (one `skills:typecheck` entry for the new test file). Chunks that must land first: none. Shared resources: Playwright browsers (read-only). Consumed output: none.

Needed interfaces: `renderPage(ctx, source, titleByPath)`; `tokensToStylesheet(tokens)` — build the fixed `ParsedTokens` via `generateSatelliteTokens` with a canned persona if a test helper exists, else hardcode the minimal object the parser accepts; `chromium` imported from `@playwright/test` per N1. Markup contracts: `header.site-header > .container > a` (brand), `header.site-header nav`, `section.hero h1`, `section.hero p.lede`, `section.hero .hero-side`. Variant ids and `modules.json` unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch `variant-assignment.ts`, `render-sites.ts`, `modules.json`, `renderers/`, or expectation fixtures: owned by U2/U3; concurrent edits conflict at pick time. Exception: none, return a mismatch instead.
- Do not add, rename, or remove variant ids: the design forbids it. Exception: none.
- Do not add dependencies or use video: standing design fixes headless + trace + no video. Exception: none.
- Do not assert on class names: geometry is proven by box measurement only. Exception: classes as selectors.
- Do not weaken existing tests. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: picks stay conflict-free, the design's id freeze holds, and the proof stays measurement-based; the only way past any exclusion is a revised brief from B.

## 6. Ordered steps

1. Write `test/variant-geometry.test.ts` first (G3); run it against unchanged markup and paste the red run (G4).
2. Rewrite `headerModule` + header rules in `styles.ts` (G1); rerun the header assertions to green.
3. Rewrite `heroModule` + hero rules in `styles.ts` (G2, D8); rerun the full new test to green.
4. Add the hierarchy/columns/footer matrix rows with structural assertions (G3); verify 360 smoke.
5. Append the new test file to `skills:typecheck` in `package.json` (D9); run section 7 commands.
6. Commit only this unit's four paths.

Advisory size: 4 files, under 16 turns (4 per file for read, edit, test).

## 7. Commands

Run in the worktree. First `bun install`. Then with the base exported:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts ./.claude/skills/dev-render-satellite/test/render-page.test.ts
bun run skills:typecheck
```

## 8. Done-when, evidence and report

Done when G1-G5 hold with pasted red and green runs, the trace artifact exists at `.temp/variant-geometry/trace.zip`, and section 7 commands pass. Report the measured boxes per combo (min/max per metric is enough) so B can fold them into the leaf report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

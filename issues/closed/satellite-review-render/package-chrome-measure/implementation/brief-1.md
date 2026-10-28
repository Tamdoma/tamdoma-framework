# Sub-brief U1 — package chrome measurement lookup (page-measure.mjs)

Worktree: `/home/ivan/.akrogon/worktrees/framework/package-chrome-measure-u1` (detached at the leaf HEAD; run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Make the shipped `capture*`/`measure*` exports measure renderer package chrome through renderer-owned elements instead of `.site-*` classes. Implements plan decisions D1, D5, D6 (code side), D7 (`.d.mts` + rubric clause). Brief criteria 1-4.

Design lock (verbatim, binding): chrome is found only through renderer-owned elements — menu links `details.site-menu a[href]` (no `nav`), toggle `details.site-menu > summary`; header root `.site-topbar`, then `.site-header`, else `menu.closest('header')`; package brand = `img.site-logo` rect plus every rendered text node in the header root outside the menu (script/style/template excluded); pinned = that header with computed `position: sticky|fixed`; unidentified chrome is a reported failure, never zero or clean.

## 2. Numbered acceptance criteria

1. Package page (`.masthead` header, utility link before brand, menu exactly as `packageMenuHtml` emits): `menu_open` `{open:true, controls:4, last_link_visible:true, closes.tap:{closed:true,focus_on_toggle:true}, js_off:{opens:true,closes:true}}`; phone header at 360 and 390 `{toggle_visible:true, brand_clipped:false, brand_text` contains `Mesa Verde`, contains no `var menu`/`menu.addEventListener`}`; desktop `{rows:1, overflow_px:0}`; `scrolled.pinned_visible:true`; `anchor.covered_by_pinned:false`.
2. Defect pages report their defect field only: covered toggle → `toggle_visible:false` with real `brand_text`; clipped text-only brand and clipped logo+text → `brand_clipped:true`, `clip_ancestors` non-empty; `tabindex="-1"` last link → `last_link_visible:false` while `open:true`; sticky header over anchor → `covered_by_pinned:true`; covered-summary page → `{open:false, closes.tap.closed:false}`.
3. Menu in a plain `div`, no `.site-*` anywhere, no `<header>` ancestor: `measureHeaderFit` → `{rows:null, overflow_px:null}`; `measurePhoneHeader` → `{toggle_visible:false}` with real `overflow_x_px`; `captureMenuOpen` → failure shape `{open:false, controls:<measured>, last_link_visible:false, closes:{tap:{closed:false,focus_on_toggle:false}}, js_off:{opens:false,closes:false}}`, no throw; `captureAnchor`/`captureScrolled` → `covered:false`/`pinned_visible:false`.
4. Every pre-existing pooled case stays unchanged-green; `.site-header` anchor+strapline page keeps `brand_text` = brand only; `.site-topbar` wins over `.site-header`; static `.site-topbar` → `pinned_visible:false`; package menu-mode (hidden `ul`) → `{rows:0, overflow_px:0}` not null.

The committed tests in `page-measure.test.ts` (describe `package chrome measurement`) encode all of this verbatim. They are already red-first committed; you write no test and edit no test. A test that stays red once your code is correct is a mismatch, return it.

## 3. Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_LAST_LINK_FOCUSED`/`EXPR_LAST_LINK_VISIBLE` (:251-264), `EXPR_PHONE_HEADER` (:268-315), `EXPR_MENU_CLOSED_FOCUS`/`EXPR_SUMMARY_CENTER` (:317-328), `JS_PINNED_COVER` (:229), `EXPR_HEADER_FIT` (:358-379), `captureMenuOpen` (:1212-1252).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `packageMenuHtml` (:145-176) for the emitted menu shape.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — the `package chrome measurement` describe block: literal fixtures and every expected field.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `HeaderFitMeasure` (:91).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — `header` bullet (:74).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/_shared/libraries/page-measure.mjs`
- `.claude/skills/_shared/libraries/page-measure.d.mts`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`

Changes:

1. New shared in-page lookup `JS_CHROME_ROOT` (one const, reused by the expressions that need the header root):
   `document.querySelector('.site-topbar') ?? document.querySelector('.site-header') ?? document.querySelector('details.site-menu')?.closest('header') ?? null`
2. `EXPR_LAST_LINK_FOCUSED` / `EXPR_LAST_LINK_VISIBLE`: selector `details.site-menu nav a[href]` → `details.site-menu a[href]`.
3. `EXPR_PHONE_HEADER`: use `JS_CHROME_ROOT` for chrome. Pooled brand rule (first `a`, its text nodes) applies only when the root matched `.site-topbar`/`.site-header`. Package rule (root came from `closest('header')`): brand geometry = `img.site-logo` rect union every rendered text node in the root outside `details.site-menu`; rendered = `n.parentElement.checkVisibility({checkVisibilityCSS:true})`, non-empty trim, ancestors `SCRIPT|STYLE|TEMPLATE|NOSCRIPT` excluded. `brand_text` = those texts joined with spaces. `clip_ancestors`/`brand_clipped` walk each measured node's ancestor chain up to the root's parent (union crosses a non-visible-overflow ancestor box by >1px). `toggle_visible` same paint check, only when chrome identified. No chrome → `{brand_clipped:false, brand_text:'', clip_ancestors:[], overflow_x_px:<measured>, toggle_visible:false}`.
4. `JS_PINNED_COVER`: `pinned` = the `JS_CHROME_ROOT` element when `getComputedStyle(root).position` matches `/^(sticky|fixed)$/` — replaces `header[data-behaviour="pinned"], .site-topbar`. A static `.site-topbar` is no longer pinned (the pooled stylesheet always makes it sticky).
5. `EXPR_HEADER_FIT`: header root via `JS_CHROME_ROOT`; null → `{rows:null, overflow_px:null}`. On `.site-*` roots the row set is `header nav ul` first match with a rendered `li`, then `details.site-menu ul` (unchanged pooled values). On package roots: `details.site-menu ul` only. Menu mode (chrome identified, `ul` hidden/no rendered `li`) → `{rows:0, overflow_px:0}`. Overflow bound stays `ul.closest('.container') || headerRoot` rect.
6. `captureMenuOpen`: probe `EXPR_SUMMARY_CENTER` first; `null` → skip click/walk/tap/js_off, return the failure shape `{open:false, controls:<measured>, last_link_visible:false, closes:{tap:{closed:false,focus_on_toggle:false}}, js_off:{opens:false,closes:false}}` — same early return when the menu exists but stays closed or renders zero controls (measured `open`/`controls` in the return). `closes.tap.closed` gains `menuOpen.open === true`.
7. `page-measure.d.mts`: `HeaderFitMeasure = { rows: number | null; overflow_px: number | null }`.
8. Rubric `header` bullet: append one clause to the existing desktop half — null `rows`/`overflow_px` means unidentified chrome and fails the entry (keeps the one-rule alignment with `measuredStateFailures`).

Interfaces: `HeaderFitMeasure` nullable fields; `MenuOpenMeasure`/`PhoneHeaderMeasure` shapes unchanged. No new exports.

Prerequisites: none (wave 1, independent of U2). Shared test resource: none; `page-measure.test.ts` is already committed — do not touch it.

## 5. Do-not, reasons and exceptions

- Do NOT add `.site-*` fallback selectors on package pages — the design lock forbids it; no exception.
- Do NOT apply the package brand rule to `.site-topbar`/`.site-header` roots — it would fold `p.brand-strapline` and menu text into pooled `brand_text` (criterion 4 violation); no exception.
- Do NOT edit `page-measure.test.ts` or any other test — tests are frozen and red-first committed; a wrong or still-red test is a mismatch with evidence, exception is a revised brief from A.
- Do NOT change `MenuOpenMeasure`/`PhoneHeaderMeasure` shapes or add fields — consumers stay byte-identical (D4); no exception.
- Do NOT touch `satellite-site-capture.ts`, `prepare-rendered-review.ts`, `run-fixtures.ts`, or `page-measure.mjs`'s unrelated ops — other unit's scope or out of scope; mismatch instead.
- A stray `.site-header` that does not contain the menu still counts as the header root per the lock; that edge is a recorded open limitation, not yours to fix.
- Stop no process by command-line pattern; a run needing a stop uses `akrogon stop-run <run-id>`.

Each exclusion above stands: scope or interface pressure returns a mismatch with evidence; the only exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the test describe block (`page-measure.test.ts`, `package chrome measurement`) to pin exact expected values, then edit `page-measure.mjs` per change list (criteria 1-4).
3. Edit `page-measure.d.mts` (criterion 3 interface).
4. Edit the rubric bullet (criterion 4 alignment).
5. Run the section-7 commands; greens on the new describe block and the whole file.
6. Commit only `page-measure.mjs`, `page-measure.d.mts`, and the rubric file in one commit (`feat(package-chrome-measure): ...`), no test files.

Advisory size: about 3 files, under ~30 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from the worktree root (your worktree name resolves to the leaf's `implementation/` holder automatically):

- `akrogon run-check --name u1-pkg-cases -- env PM_ARTIFACT_DIR=/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/package-chrome-measure/implementation/artifacts bun test --timeout 240000 -t 'package chrome|menu outside any header|pooled header keeps' ./.claude/skills/_shared/libraries/page-measure.test.ts` (criteria 1-4 new cases)
- `akrogon run-check --name u1-whole-file -- env PM_ARTIFACT_DIR=/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/package-chrome-measure/implementation/artifacts bun test --timeout 240000 ./.claude/skills/_shared/libraries/page-measure.test.ts` (criterion 4 umbrella, whole file green)
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck` (the `.d.mts` change)

## 8. Done-when, evidence and report

All section-2 outcomes observed green on your head via the section-7 commands; one commit holding only your three owned files; PNG/JSON artifacts land under `implementation/artifacts/` in the leaf folder via the `PM_ARTIFACT_DIR` env the commands set (name the path in the report). Report the commit id, each `check <label>: <exit> <path>` line, and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

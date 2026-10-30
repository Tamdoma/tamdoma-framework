# Sub-brief 2 — W1-U2: `measureHeaderFit` form contract

## 1. Goal

Rewrite the desktop `measureHeaderFit` in `.claude/skills/_shared/libraries/page-measure.mjs` to return `{form, wrapped, broken_labels, overflow_px, links, rows}` per P-D5. `page-measure.d.mts` already declares the new shape.

## 2. Numbered acceptance criteria

1. Every committed `measureHeaderFit` case in `page-measure.test.ts` green: uniform keys `form/wrapped/broken_labels/overflow_px/links/rows`; inline rows-1 → `form:'inline'`; no visible nav → `form:'none'`; `display:none` list + visible `details.site-menu > summary` → `form:'collapsed'`; visible list AND visible toggle → `form:'both'`.
2. `links` counts visible `<li><a>` across all deduped hooked lists (`ul` hooks: `nav.site-nav ul`, `details.site-menu ul`, and pre-existing pooled selectors at document scope, deduped by element so one `<ul>` never counts twice).
3. `rows` ≥1 per P-D5 bucket; `wrapped` = rows>1 AND some row ≥2 links; `broken_labels` counts text-node buffers whose mid-word horizontal Range exceeds the viewport (per the committed test expectations); `overflow_px` = clipped pixels of the nav bound (`ul.closest('nav.site-nav') ?? ul.closest('.container') ?? (pooled ? ul : (headerRoot ?? ul))`).

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` — current `measureHeaderFit` :1224-1296 (`JS_CHROME_ROOT`, `JS_LISTS`, `JS_MENU_TOGGLE`, `visible`, `rectFor` helpers), `measurePhoneHeader` :1352-1398 (untouched).
- `.claude/skills/_shared/libraries/page-measure.d.mts` — the declared return type (already updated).
- `.claude/skills/_shared/libraries/page-measure.test.ts` — the reshaped + new cases: `fit1440` (uniform keys exact-equality), `fit1024`/`pristine`, `rail`, `wrapped`, `broken labels`, `both`, `dedup`, `collapsed`. Read them; they are the contract.
- `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` — the browser-flow cases that consume `measureHeaderFit(browser, origin, 1440, 800, null)` (read to know the hook selectors must exist at document scope, not just inside `<header>`).
- `/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/_shared/libraries/page-measure.mjs` only.

Interfaces: `measureHeaderFit(browser, origin, width, height, runRoot)` signature unchanged; returns the new object. `measurePhoneHeader`, `measureMenuOpen`, and every other export untouched. The old `{rows, overflow_px}`-only shape is gone — `.d.mts` already agrees.

Semantics detail (P-D5):
- Collect hooked `ul`s at document scope: existing `JS_LISTS` selectors plus `nav.site-nav ul`; plus `details.site-menu` toggles (`JS_MENU_TOGGLE` selectors). Dedupe elements.
- `form`: any visible list → `inline` unless a `summary`/toggle is also visible → `both`; no visible list + visible toggle → `collapsed`; neither → `none`.
- `rows`: reuse the existing row-bucketing (4px tolerance) on each visible list's link rects; keep `rows` = max row count (diagnostic only).
- `wrapped`: rows>1 AND at least one row holds ≥2 links (a rail stacking one link per row is not wrapped).
- `broken_labels`: for each visible link, merge its text-node buffers; a label breaks when a mid-word horizontal `Range` exceeds the right viewport edge (use `Range.getBoundingClientRect` on each text node; count links where the overflowed segment splits a word — follow the committed test's `clipped`/`midWord` fixtures exactly).
- `overflow_px`: pixels of `navBound` clipped by the right viewport edge; `navBound` resolution order in §2.3. Keep the existing overflow computation where it fits.
- `links`: count of visible `<a>` inside the deduped hooked lists.

## 5. Do-not, reasons and exceptions

- Do not touch `measurePhoneHeader` or its selectors — the phone contract is unchanged and separately tested.
- Do not edit `page-measure.d.mts` (already updated) or any test file.
- Do not key `links`/`form` only on `nav.site-nav` — the 1.13.2 collapsed fixture and pooled-ul fixtures have no `site-nav` element; the hooks must cover all three nav surfaces.
- Do not silently drop `rows` — it stays as an unjudged diagnostic key.
- A committed test that cannot be satisfied by correct implementation is a mismatch — return it, never edit the test. Exception to any do-not: a revised brief from A.

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. Read the committed tests (§3) end to end; note exact expected values (`links`, `broken_labels` counts, `overflow_px` on the 1440 pristine case = 0).
3. Rewrite `measureHeaderFit` internals per §4, reusing the existing `visible`/`rectFor`/row-bucket helpers.
4. Run §7 until green.

Advisory: 1 file, under 25 turns. Chromium is present (Playwright browsers installed); these are real browser tests and take ~2 min.

## 7. Commands

- `akrogon run-check --name u2-measure -- bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/page-measure.test.ts`

## 8. Done-when, evidence and report

`u2-measure` exits 0. Commit only `page-measure.mjs`: `feat(package-desktop-nav): measureHeaderFit form contract`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

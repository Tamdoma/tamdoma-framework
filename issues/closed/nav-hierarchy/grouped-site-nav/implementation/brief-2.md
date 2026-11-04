# W1-U2 — Header measure top-level-only + nav-groups capture

Worktree: `/home/ivan/.akrogon/worktrees/framework/grouped-site-nav-u2`
Lane: leaf `grouped-site-nav` of repo `framework`; sibling workers u1/u3 run in parallel on disjoint paths.

## 1. Goal

Implement plan decisions D4–D5: the desktop header measure counts top-level items only (a group counted once by its summary, nested lists never a second list), and a new `nav-groups` capture state opens each `details.site-nav-group` at desktop widths and reports panel overflow and hidden links.

## 2. Acceptance criteria

- `EXPR_HEADER_FIT` in `.claude/skills/_shared/libraries/page-measure.mjs`: candidate lists drop any `ul` with a `ul` ancestor (`u.parentElement?.closest('ul')`); links become top-level items — for each visible top-level list, `:scope > li` contributes `li.querySelector(':scope > details.site-nav-group > summary') ?? li.querySelector(':scope > a')` counted once each in `links`, its rect feeding rows/overflow, its text nodes feeding `broken_labels`; `both`, `form`, `navBound`, phone shape unchanged. Field name `links` stays.
- New op `captureNavGroupsOpen(browser, url, width, height, pngPath)` in `page-measure.mjs` (same plumbing as `measureHeaderFit`: `openPage` → `setViewport` → optional `screenshot` → eval → `closePage`): opens every `details.site-nav-group` sequentially, returns `{ groups, overflow_px, hidden_links }` — `overflow_px` = max panel (`ul` inside the details) overflow past the viewport on all four edges, `hidden_links` = panel `a[href]` elements failing `checkVisibility({checkVisibilityCSS:true})` or with a zero-size rect. Zero-shape `{groups:0, overflow_px:0, hidden_links:0}` when no groups.
- `page-measure.d.mts`: `NavGroupsMeasure` interface + op signature.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts`: `CaptureState` gains `"nav-groups"`; `STATE_FIELD["nav-groups"] = "nav_groups"`; `STUB_STATE_MEASURE["nav-groups"] = { groups: 2, overflow_px: 0, hidden_links: 0 }`; `stateCaptureJobs` pushes home `{ state: "nav-groups", width, height: 800 }` at 1024 and 1440 (after the header jobs); the live dispatch adds a `nav-groups` branch calling `captureNavGroupsOpen` (the state checks happen before the `job.width < 1024` fallback chain — wire it in the `job.state === "nav-groups"` slot of the existing ternary).

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_HEADER_FIT` :429-496 (scan from `const EXPR_HEADER_FIT`), `measureHeaderFit` :1437-1446, `captureMenuOpen` :1337, `openPage`/`setViewport`/`evalOnPage`/`closePage`/`bcOk` signatures.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `HeaderFitMeasure` :73-80, op list :85-90.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `CaptureState` :51-57, `STUB_STATE_MEASURE` :308-331, `STATE_FIELD` :294-299, `stateCaptureJobs` :345-390, live dispatch :500-525.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: `page-measure.mjs`, `page-measure.d.mts`, `satellite-site-capture.ts` only. No test edits.

Committed tests call `pageMeasure.captureNavGroupsOpen(browser, url, 1024, 800, null)` returning exactly `{ groups: 2, overflow_px: 0, hidden_links: 0 }` on a fitting page, `overflow_px > 0` on a 2000px-wide panel, `hidden_links: 1` on a `display:none` panel link; `measureHeaderFit` on a 5-top-level-item grouped page returns `form:'inline', links:5, rows:1` closed AND open; stub `captureSite` emits `home-1024-nav-groups.{png,json}` and `home-1440-nav-groups.*` with `nav_groups` measured field.

## 5. Do-not, reasons, exceptions

- No test edits: planned tests are locked; a red or wrong planned test is a mismatch return, never a test fix.
- Do not rename or reshape `HeaderFitMeasure` fields (deployed capture schema); do not change `EXPR_MENU_STATE`, `EXPR_PHONE_HEADER`, `EXPR_LAST_LINK_*` — the phone menu contract counts nested links on purpose.
- `nav-groups` runs at 1024 and 1440 only — never a phone width; exceptions: none.

## 6. Ordered steps (~3 files, under 15 turns)

1. `EXPR_HEADER_FIT` rewrite per §2 item 1.
2. `captureNavGroupsOpen` + `NavGroupsMeasure` in `.d.mts`.
3. `satellite-site-capture.ts` union/stub/STATE_FIELD/jobs/dispatch.
4. Install deps (section 7) then run targeted tests; iterate until both files green.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```
Targeted tests via `akrogon run-check --name <label> -- <cmd>` (cite `check <label>` lines):
```
bun test --isolate --timeout=240000 -t 'nav-group' ./.claude/skills/_shared/libraries/page-measure.test.ts
bun test --isolate ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts
bun run skills:typecheck
```
All three must pass. The `nav-group` header-fit test asserts on served markup — a real browser launch is required; if no Playwright Chromium resolves, record the exact `launchIsolatedBrowser` error in your report instead of editing tests.

## 8. Done-when, evidence and report

Commit only your chunk (`feat(nav-groups): top-level header measure and nav-groups capture`); return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Plan: label-lines

Slot A, plan.synthesis, 2026-11-13. Worktree `/home/ivan/.akrogon/worktrees/framework/label-lines`, base `b0af639281`.

## Read first

- `.claude/skills/_shared/libraries/page-measure.mjs`: `JS_CHROME_ROOT` (line 249), `EXPR_PHONE_HEADER` (299), `EXPR_HEADER_FIT` (454), `measureHeaderFit`/`measurePhoneHeader` (1542, 1559; both already `settlePage` first, so capture-settle's font wait is in place).
- `.claude/skills/_shared/libraries/page-measure.d.mts` (`HeaderFitMeasure`, `PhoneHeaderMeasure`).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`PHONE_HEADER_STUB` 305, `STUB_STATE_MEASURE.header` 322).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (Step 2 `header` bullet line 74, "one rule" line 77, Step 3 `design` finding row).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (desktop nav paragraph line 42).
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` (`build-review-cases.ts`, `case-nav-labels.ts`, `stub/`, `distinct-15/`, each `recording/README.md`).
- `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `.claude/workflow/scripts/lib/rendered-review-case.ts`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (case set 385, rubric pin 405, stub byte-identity test).
- Prototype of D1 to D5, proven on the planned tests: `plan-prototype/page-measure.mjs.diff` in this leaf folder.
- Docs: `docs/reference-index.md` -> `.claude/skills/AREA.md`; `learnings/LESSONS.md` lines 19 (plant must be verifiable from declared inputs), 136 (rendered-review checks in the renderer's tests), 200 (re-recorded files change hashes). Precedent for an in-place re-derivation: commit `3f6e2e05cd` and `stub/recording/README.md` "Re-derivation note".
- Gap: no `grounding.index` key in `akrogon.yaml`; `docs/reference-index.md` used as the index.

## Decisions

- D1 Shared list discovery. One snippet `JS_HEADER_LISTS` holds the list discovery `EXPR_HEADER_FIT` already does (pooled `.site-header/.site-topbar nav ul`, `nav.site-nav ul`, `details.site-menu ul`, deduped, top-level only, shown = `checkVisibility({ checkVisibilityCSS: true })` and non-empty rect) and yields `visibleUls` plus `listItems: {ul, item}[]` (group summary or li anchor, visible, each element once). `EXPR_HEADER_FIT` and `EXPR_PHONE_HEADER` both interpolate it. `rows`, `wrapped`, `overflow_px`, `links`, `form` keep their exact semantics.
- D2 Label walk `JS_LABEL_LINES`. Per control one TreeWalker over text and element nodes. A text node counts when it is non-blank, outside `script/style/template/noscript`, its parent passes `checkVisibility({ checkVisibilityCSS: true })` and the parent's rect is wider and taller than 1px (drops the visually-hidden label pattern). Fragments are the node's client rects with width and height above 0. `text` = counted node text in document order, a `<br>` or blank text node adds a space, soft hyphens (U+00AD) removed, whitespace collapsed, trimmed.
- D3 Line tolerance. Two fragments share a line when their vertical centres differ by less than half the smaller fragment's height. Proven on fixtures: mixed 28px/11px on one baseline stays one line, a 36px inline icon beside text stays one line (icons are not text), `<br>` and a soft-hyphen split count 2. A fixed "top within 4px" rule lists the mixed-size label (violation V5 red).
- D4 Control set and brand. `label_lines` = every shown `a[href]`, `button`, `summary` inside the chrome root (`JS_CHROME_ROOT`; null root contributes nothing) plus `listItems`, deduped by element (`Set`), minus the brand, keeping controls with non-empty `text` and `lines > 1`, in document-then-list order. Brand = an `a` containing `img.site-logo`, or `a.origin === location.origin && a.pathname === '/' && a.search === '' && a.hash === ''` and not a list item. This is separate from `EXPR_PHONE_HEADER`'s brand rule, which is unchanged.
- D5 `broken_labels`. Same meaning and scope (top-level list items only). It reuses the D2 walk: for each list item, each word's fragments (Range per whitespace-split word over every counted text node, nested included) are broken when a fragment straddles the right viewport edge or the word's fragments form more than one D3 line.
- D6 Shapes. `HeaderFitMeasure` and `PhoneHeaderMeasure` gain `label_lines: { text: string; lines: number }[]`. The phone null-root early return carries `label_lines` (empty when no visible list). `PHONE_HEADER_STUB` and `STUB_STATE_MEASURE.header` gain `label_lines: []`. Key order: after `clip_ancestors` (phone) and after `broken_labels` (desktop).
- D7 Rubric (`rendered-satellite-review.md`, Step 2 `header` bullet and line 77):
  - `broken_labels` described by its code meaning: a top-level nav item with a word split across lines or straddling the viewport edge.
  - `label_lines` described: each measured control (nav item, header CTA, toggle) whose label takes more than one line, with its text and line count, at all four widths.
  - New P1 fail condition at header captures: an inline-bar or CTA label listed in `label_lines` fails the entry when the PNG shows it broken against the site's design direction, with a `design` finding whose `failure` names each such label; a side-rail label wrapping between words passes.
  - Line 77 keeps the missing-field and verify-gate halt sentences and is reworded so the measured fields are the checker's floor, not the whole rule: the `label_lines` condition is judged from the PNG. The reword names only that condition, so a capture with `label_lines: []` gives the reviewer no new fail path (this is what D10 relies on).
- D8 Site-design unit. One sentence appended to the desktop nav paragraph (line 42): inline bar labels and the header CTA stay on one line at 1024 and wider. No change to `site-design-repair.md`.
- D9 New case `nav-wrap`. Built by a new `--case nav-wrap` branch of `build-review-cases.ts`. Pooled renders cannot carry it: every distinct-15 site measures `form: none` at 1024. The branch copies `stub/case` to `nav-wrap/case`, sets `name: nav-wrap`, `network_id: u7-navwrap-net` (network-config rewritten to match), `expected.result: fail`, and replaces `u7-judge`'s `07-build/dist/index.html` with a synthetic package-like home. That home has a `.site-header` with a logo-linked brand, `nav.site-nav ul` with three multi-word labels (one inside a `<span>`) and a `#contact` CTA. Below 1100px the labels and CTA are capped so they wrap between words at 1024. They fit at 1440, and at 360/390 a one-line CTA and the menu toggle show. The page uses local fonts only, no external requests and readable contrast. Labels come from `case-nav-labels.ts` (new export `NAV_WRAP_LABELS`, synthetic). The branch then runs the real `captureSite` (stub env unset) on a scratch copy of `u7-judge`, then `normalizeCaptures`, copies `08-review/capture` into the case and writes the all-pass `priorReview`. `u7-peer` stays the stub peer. Pre-launch gate before any paid run: the case's `home-1024-header.json` lists every bar label and the CTA in `label_lines`. `home-1440-header.json` has `label_lines: []`. Every other measured field in the judge's captures is in its pass state, so the wrap is the only planted defect (LESSONS line 19).
- D10 Existing recordings are re-derived, not re-recorded. Both cases' header captures carry `label_lines: []`: stub by D6, and distinct-15 site-1 measured `[]` at 360/390/1024/1440 with the prototype (check `probe-distinct15`). With an empty list the D7 condition cannot fire, the `broken_labels` description change reads the same 0 values, and the line-77 reword opens no other fail path. So the changed rubric lines cannot change either recorded judgment. Steps per case:
  1. Add `label_lines` to every `*-header.json` under `case/sites/*/08-review/capture/`. Stub gets `[]`. Distinct-15 gets the value measured by the new code on that site's committed dist at the capture's width and height, every site, not only site-1.
  2. Mirror the same bytes into `recording/files/` and update `seeded-files.json` sha256 and bytes.
  3. Set `evidence.json` `re_derived` to `{ at, revision: <commit holding the D7 rubric>, reason }`, keeping the prior binding in `reason`.
  4. Append a dated re-derivation note to `recording/README.md`.
  - If any distinct-15 site measures a non-empty list, that case is re-recorded instead (one grant invocation).
- D11 Order and grant. `nav-wrap` is recorded first, after D7/D8 and the case are committed (the recorder rebuilds the consumer from committed HEAD and refuses a dirty tree). Re-derivation follows on a later commit. Invocations run one at a time through `akrogon run-check`, with a count line in `implementation/report.md` before each. Budget: 1 planned invocation, plus at most 3 for a re-run or a D10 fallback (grant bound 4, USD 15 N1 cap, pins sonnet-5-5 low dispatch and opus-5-5 medium worker). No recording is hand-patched (stop_line).
- D12 Open for the plan, `rendered-satellite-variety.md`: it does not name `label_lines`. That phase compares PNGs and says so ("compare what the PNGs show, not the numbers"), and naming the field adds nothing it judges.
- D13 After rebase at merge, `re_derived.revision` and the new recording's `source_revision` must still resolve in `git show`. The precedent fix (`3f6e2e05cd`) is an evidence-refresh commit after rebase. That belongs to the merge seat if SHAs move.

Design versus brief: no conflict. Observed, out of scope: distinct-15 measures `form: none` at 1024 on every site, which the current rubric fails, yet the recording passes those entries. It is not touched here.

## Credentials

The design names no variable. `akrogon status label-lines` prints no `Missing:` line. The recorder uses the operator's local Claude Code login under grant 1.

## Waves

Implement mode: subagents. Not serial-solo.

Wave 1:
- U1 measure. Owns `page-measure.mjs`, `page-measure.d.mts`. D1 to D6 (measure side). Shared resource: managed Chromium (per-test isolated launch, not a live fixture). Prereq: none. The prototype diff is the starting point.
- U2 stubs. Owns `satellite-site-capture.ts`. D6 stubs. Prereq: none.
- U3 text. Owns `rendered-satellite-review.md`, `site-design.md`. D7, D8. Prereq: none.

Wave 2:
- U4 nav-wrap case. Owns `build-review-cases.ts`, `case-nav-labels.ts`, `rendered-review/nav-wrap/case/`. D9. Prereq: U1, U2. Ends with the pre-launch gate output in the report.
- U5 re-derive. Owns `rendered-review/stub/` and `rendered-review/distinct-15/` (case header JSONs, `recording/files`, `seeded-files.json`, `evidence.json`, README). D10. Prereq: U1 (measured values), U3 committed (revision).

Wave 3:
- U6 record. A runs it, not a worker. Writes `rendered-review/nav-wrap/recording/` (driver output plus a README copied from the stub pattern). D11. Prereq: U3, U4 committed, clean tree.

Docs: the rubric and site-design unit are the affected agent docs (U3). No human doc or AREA index names `header_fit` fields, so no other doc changes. `rendered-satellite-variety.md` is unchanged (D12).

## Criteria, observations and tests

Commands run from the worktree root. "PM" = `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t "label-lines"`. Base red logs are under `implementation/`.

### C1 inline labels and CTA wrapped at 1024 listed, none at 1440

- Boundary: `measureHeaderFit` on a served page in managed Chromium.
- Before: no `label_lines`, and the #612 shape read clean. After: four entries with `lines > 1`, including the `<span>` label, and `[]` at 1440.
- Catches: #612, a wrapped bar reporting nothing.
- Test: `label-lines header measure > criterion 1, 5` (fixture `bar.html`). Command: PM. Size: seconds. Rerun on any change to page-measure.mjs.
- Red at base: `check c1-5-red-base: 1 implementation/check-c1-5-red-base-1794523957473-2530225.log` (all five label-lines tests fail, `label_lines` undefined).
- Condition, each control listed once (D4 dedup), checked in the same eval. V4 replaced the `Set` with an array and turned this test and C3 red: `check v4-dedup: 1 implementation/check-v4-dedup-1794523995598-2535141.log`.

### C2 phone CTA listed at 360 and 390 when it wraps, not when it is one line

- Boundary: `measurePhoneHeader`.
- After: `["Call for a Free Quote Today"]` with `lines > 1` on `phone-wrap.html`, `[]` on `phone-short.html`, at both widths.
- Catches: the phone CTA was never measured.
- Test: `criterion 2, 3`. Command: PM. Size: seconds.
- Red at base: same log as C1.

### C3 brand, closed panels, menu-inline nav and null root

- Tests: `criterion 2, 3` (phone wordmark brand, closed phone-menu panel links that would wrap if measured, one-line toggle) and `criterion 3` (fixtures `brand-mix.html`, `brand-logo.html`, `menu-inline.html`, `no-root.html` at 1440 and 390). Command: PM. Size: seconds.
- After: `brand-mix` lists exactly `Book a Same Day Visit` (#contact), `Home Sweet Home` (Home item to `/`) and `Visit Our Partner Site` (external root). The logo mark, the text wordmark and the closed `site-nav-group` panel links are not listed. `brand-logo` gives `[]`. The `details.site-menu ul` desktop nav lists both wrapped labels. The rootless page gives `[]` in both shapes. The existing `nomenu.html` and `noheader.html` expectations also carry `label_lines: []`.
- Conditions:
  - Brand never listed (D4). V2 disabled the brand rule: `check v2-brand: 1 implementation/check-v2-brand-1794523983199-2533202.log`.
  - Home item stays measured (D4 list-item clause). V3 dropped `!items.includes(a)`: `check v3-home-item: 1 implementation/check-v3-home-item-1794523989743-2534017.log`.
  - Closed panels never listed (D1/D2 visibility). The control filter and the text-parent filter each hold it alone. V1 removed only the control filter and stayed green (`check v1-visibility: 0 ...-1794523978569-2532076.log`): the text walk still drops hidden text, which is the traced reason one filter cannot break it. V1b removed both and went red: `check v1b-visibility: 1 implementation/check-v1b-visibility-1794524060914-2562687.log`.
  - Null root measures nothing outside lists (D4). V9 used `document` as the fallback root: `check v9-null-root: 1 implementation/check-v9-null-root-1794524030673-2541235.log`.

### C4 icon-only, `<br>`, hyphenation, inline icon, mixed sizes

- Test: `criterion 4, 5` on `shapes.html` at 1440. Command: PM. Size: seconds.
- After: exactly `[{Drain Cleaning, 2}, {Waterproofing, 2}]`. The icon-only button, the icon link with a visually-hidden label, the 36px-icon "Call Now" and the 28px/11px label are not listed.
- Conditions:
  - Tolerance (D3). V5, top-within-4px grouping: `check v5-top-tolerance: 1 implementation/check-v5-top-tolerance-1794524004764-2536093.log`.
  - Visually-hidden label dropped (D2 1px rule). V6 with a `nowrap` sr-only stayed green, since that label cannot wrap. The fixture now uses a wrapping clip pattern, and V6b removing the rule went red: `check v6b-sr-only: 1 implementation/check-v6b-sr-only-1794524070318-2565893.log`.
  - `<br>` adds a space in `text` (D2). V10: `check v10-br: 1 implementation/check-v10-br-1794524039886-2542788.log`.

### C5 broken_labels meaning and scope

- Tests:
  - Mid-word and edge cases: the existing `broken-label.html` (page-measure.test.ts) and package-desktop-nav `broken.broken_labels > 0` keep passing.
  - Between-word wrap: `criterion 1, 5` asserts `broken_labels: 0` on `bar.html` at 1024.
  - CTA outside the lists split mid-word by a soft hyphen: `criterion 4, 5` asserts 0.
  - Nested span mid-word: `criterion 5` on `nested-broken.html` asserts 1.
- Command: PM, plus the full files below. Size: seconds.
- Red at base: the nested-span case reads 0 (`check c1-5-red-base`).
- Condition, scope stays on list items (D5). V7 widened it to every header anchor and turned three tests red: `check v7-broken-scope: 1 implementation/check-v7-broken-scope-1794524022197-2540028.log`.
- Full regression: `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts`. On the prototype the only failures before the expectation update were the old `toEqual` shapes missing `label_lines: []` (`check proto-existing: 1 implementation/check-proto-existing-1794524263741-2572609.log`, 55 pass, 9 fail). Those expectations now carry `label_lines: []`, each matching the prototype's observed value.

### C6 stub captures carry `label_lines: []`

- Boundary: `captureSite` under `SATELLITE_REVIEW_CAPTURE_STUB` writing the phone and desktop header JSONs.
- Test: `stub capture adds state entries: filenames, heights, page placement` (expectations gained `label_lines: []`). Command: `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`. Size: seconds.
- Red at base: `check c6-red: 1 implementation/check-c6-red-1794524513180-2925121.log`.

### C7 recorded reviewer fails the wrapped bar; existing recordings keep their results

- Model stage. Model-facing inputs: the rubric bytes, the `nav-wrap` case (PNGs and measured JSONs), the batch worker skill.
- Recording: `rendered-review/nav-wrap/recording/` made by `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case` (one paid invocation, grant 1, D11).
- Real consumer that replays it: `check-unit-outcome-proof.test.ts`, which re-derives facts and dispositions, checks `assertCaseResult` against `expected.result: fail`, and pins every recording to the current rubric bytes.
- Tests:
  - `rendered-review case set` now expects `['distinct-15', 'nav-wrap', 'stub']`.
  - `a second case whose expected result contradicts its recording is refused` now expects the copied set with `nav-wrap`.
  - New `nav-wrap recording fails the 1024 home header with a design finding naming the wrapped labels`: the case capture's 1024 `label_lines` is non-empty, the recorded `site-review.json` p1 entry `/`, 1024, `header` is `fail`, and each listed label's text appears (case- and whitespace-insensitive) in a `design` finding's `failure`.
- Existing results: the replay and pin tests for `stub` and `distinct-15` pass after D10 with `expected.result: pass`.
- Command: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`. Size: minutes. Rerun on any change to the rubric, the case, or the batch worker skill.
- Red at base: `check c7-red: 1 implementation/check-c7-red-1794524242197-2705562.log` (case set mismatch, `nav-wrap case committed` undefined).
- Stays unproven: a side-rail wrap passing in a live session (no case carries a rail).
- Restart boundary: the recorder invocation. A failed or non-judged session stops at that invocation and counts against the grant. A session that does not produce a judged review leaves C7 failed for the operator (stop_line).

### C8 site-design unit names the one-line rule

- Boundary: the unit instruction text the design session reads.
- Test: `the site-design unit keeps inline bar labels and the header CTA on one line at 1024 and wider`. It finds one sentence outside fences naming inline, CTA, one line and 1024.
- Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`. Size: seconds.
- Red at base: `check c8-red: 1 implementation/check-c8-red-1794524218802-2687406.log`. With a temporary sentence added the test went green, and the edit was reverted.

## Verification at implement end

1. PM and the full page-measure, package-desktop-nav and satellite-site-capture files green.
2. `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` green.
3. `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` green after U6 and U5.
4. `bun run hooks:typecheck` and the configured `cheap` check green.

## Grant count lines

No paid launch at planning. Prior use by leaf seats: 0 (attempts A=1, B=0, no earlier artifacts).

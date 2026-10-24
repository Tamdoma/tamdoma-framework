# Plan: phone-chrome-fit

Serial-solo leaf: every wave holds one unit (U2 depends on U1's renderer, U3 on U2's field names, U4 on all three), so A implements the plan itself with no workers.

**Rebase note.** The leaf branch sits on `review-case-recorder`'s tip, before `header-mark` merged to main as renderer **1.9.2** (favicon `.site-mark` replaces `assets.logo`/`.site-logo` in the brand anchor) and before `body-h1`. implement-issue rebases first; the freeze then becomes **1.9.3 or the next free version** (parallel renderer leaves refreeze at rebase, commit f4c0e6ac5). Planned tests address the header brand image with the behaviour-generic selector `(.site-header a > img, .site-topbar a > img)` and give `assets` both `logo` and `favicon` keys so the fixture renders on both bases.

## Decisions

- **D1 Menu.** `siteMenu` keeps native `<details>`: `<summary>` becomes an `inline-flex` toggle of min 44x44px carrying an inline icon span plus the label. The icon span has no markup change while open; `details[open] > summary` shows a close affordance through CSS only, so a JS-off page shows it too. The one sanctioned inline script gains a `focusout` listener on the details: when `menu.open` and `relatedTarget` is outside the menu, `menu.open = false`; it never redirects focus. Escape still closes and refocuses the summary; `summary:focus-visible` is added to the focus-ring rule.
- **D2 Paint above the panel.** In the `< 70rem` block: `.site-menu > nav` gets `z-index: 1` and `.site-menu > summary` gets `position: relative; z-index: 2`. Both live in `.site-menu`'s stacking context (its `position: relative`), so the summary paints above the open panel in drawer, overlay and sheet. On a pinned header or pinned-bar topbar the panel is inside the sticky element's stacking context, so the overlay still covers page content. `toggle_visible` in the measured JSON is the runtime proof; a failing elementFromPoint read at the summary centre is the failure signal.
- **D3 Brand wraps.** Drop `white-space: nowrap; overflow: hidden; text-overflow: ellipsis` from `.site-header > .container > a` and `.site-topbar > .container > a`; add `overflow-wrap: break-word`. Wrap the brand text node in `<span class="brand-text">` so the mark image (`img.site-mark` on main) aligns to the first line via `vertical-align: top`. Brand links already have `flex-shrink: 1; min-width: 0`.
- **D4 Phone header measure.** New `measurePhoneHeader` in `page-measure.mjs` measures the visible chrome — `.site-topbar` when present, else `.site-header` — and returns `{ brand_clipped: boolean, brand_text: string, clip_ancestors: string[], overflow_x_px: number, toggle_visible: boolean }`. `brand_clipped` means the text-node line rects exceed the content box of an ancestor (up to the chrome root) whose computed overflow clips, or the anchor's own `text-overflow: ellipsis` clips; `clip_ancestors` lists those ancestor selectors. `toggle_visible` means the summary checkVisibility-renders and the element at its rect centre hit-tests to the summary (it is the topmost paint there — the close-reachability check).
- **D5 Pinned offsets.** `--pinned-offset` per behaviour x variant is re-measured as max sticky-chrome height + 16px across viewports {320, 360, 390, 1440} x strapline on/off, with the longest fixture business name. The variant-geometry offset test asserts the bound at phone widths too.
- **D6 Menu-open capture.** `captureMenuOpen` returns `{ open, controls, last_link_visible, closes, js_off }` and stays the same op count plus two sub-checks: `closes` records the toggle tap (via `click_xy` at the summary centre — a real input tap, which also proves D2's hit-test) giving `{ tap: { closed: boolean, focus_on_toggle: boolean } }`; `js_off` sets `set_script_enabled false`, then taps open and taps closed through the same toggle, recording `{ opens: boolean, closes: boolean }`.
- **D7 State jobs and stub.** `stateCaptureJobs` adds `header` at 360x800 and 390x800 on home (heights match the 1024/1440 entries). `STATE_FIELD` stays; `header`'s `header_fit` value is width-polymorphic — the `{rows, overflow_px}` shape at 1024/1440, the D4 shape at 360/390. `STUB_STATE_MEASURE` gains the new `menu_open` fields and the width-dependent `header` stub shapes.
- **D8 Contract version + recapture route.** `requirementsFingerprint` in `prepare-rendered-review.ts` gains the capture-contract version (constant `"2"` beside `CAPTURE_SCHEMA_VERSION` in `satellite-site-capture.ts`). The first prep run on the new contract recaptures every affected site instead of resuming. `apply-review-repair` calls `captureSite` directly and already emits the new fields; it is the repair-path recapture.
- **D9 Rubric.** `rendered-satellite-review.md` Step 2: the `menu-open` rule gains `closes.tap.closed` false, `closes.tap.focus_on_toggle` false, `js_off.opens` false or `js_off.closes` false. The `header` rule splits by width: 1024/1440 keep `rows`/`overflow_px`; 360/390 fail on `brand_clipped` true, `overflow_x_px` over 0, or `toggle_visible` false. The text states that a missing required measured field fails the entry with the field named, and that verify refuses unjudged measured failures and missing fields, so reviewer and checker run one rule.
- **D10 Verify cross-check.** `verify-rendered-review.ts` exports `measuredStateFailures(state, measured): string[]` (the D9 rule set as code) and a gate over **affected** sites only: for each `menu-open` and each `header` capture at 360/390, it reads the manifest-named measured JSON and halts `REVIEW_CAPTURE_RECAPTURE` naming the site and file when the file or a required field is missing, and halts `REVIEW_MEASURED_UNJUDGED` naming the `(url_path, width, state)` tuple plus the measured failure when `measuredStateFailures` is non-empty and `review.p1` has no `fail` at that tuple. Missing tuples are a `REVIEW_CAPTURE_RECAPTURE` too. Runs after review parsing and before the P2 coverage scan so a stale peer loop is untouched. Peers are exempt: out-of-cycle peer captures are comparison inputs verified by hash, and their recapture route is their own cycle — same shape as `REVIEW_MENU_EVIDENCE_MISSING`'s peer exemption. One direction only.
- **D11 Agreement test.** `verify-rendered-review.test.ts` holds the shared case table (one entry per D9 field plus passing cases), asserts `measuredStateFailures` verdicts, asserts every covered field and state name appears in the rubric file, and asserts a schema-valid review whose P1 passes a failing measured tuple is refused by the gate while a review failing it is accepted (also in `run-fixtures.ts` at the real gate boundary).
- **D12 Freeze.** `RENDERER_VERSION` bumps to the next free version on the rebased base (expected `1.9.3`), `modules.json` `renderer_version` follows, and `freeze-renderer.ts` writes `renderers/<v>/` plus `test/fixtures/renderer-expectations/<v>.json`. Prior versions keep their recorded expectations; the expectations runner proves byte-identical replay.

## Open questions from design (answered)

- **Consumers parsing measured JSON fields:** the rubric (model) and the new verify cross-check only. `satellite-review-records.ts` hashes capture files, never parses measured fields; `P1Result` already covers width 390 and all five states, so no schema change. `prepare-rendered-review.ts` writes captures and never reads measured fields. No other reader exists (repo-wide grep for `menu_open`/`header_fit`).
- **Pinned-renderer review paths reaching verify and their recapture route:** all verify-bound reviews go through `prepare-rendered-review` (fingerprint forces recapture for affected sites, D8) or `apply-review-repair` recapturing a repaired site (already writes new fields). Out-of-cycle peer captures stay hash-verified inputs and are exempted in D10.

## Read-first

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (`siteMenu` :198, `headerModule` :219; on main `.site-mark` brand image)
- `.claude/skills/dev-render-satellite/templates/styles.ts` (brand ellipsis :90, `.site-menu` rules :102-105, pinned offsets :114-118, menu media blocks :124-136)
- `.claude/skills/_shared/libraries/page-measure.mjs` (EXPR_MENU_STATE :190, EXPR_HEADER_FIT :244, `captureMenuOpen` :1050, `measureHeaderFit` :1107, `set_script_enabled` op)
- `.claude/skills/_shared/libraries/page-measure.d.mts` (:73-80)
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`STATE_FIELD` :260, `STUB_STATE_MEASURE` :268, `stateCaptureJobs` :289, state dispatch :453)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (Step 2 state rules :73-80)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (`requireMenuOpenEvidence` :187, per-site loop :315)
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`requirementsFingerprint` :201)
- `.claude/workflow/scripts/lib/rendered-review-case.ts` (case contract)
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (`STUB_CASE_DIR` :471, G1 command)
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/` (case + recording)
- Tests to extend: `dev-render-satellite/test/{render-page.test.ts,variant-geometry.test.ts}`, `_shared/libraries/{page-measure.test.ts,satellite-site-capture.test.ts}`, `test-audit-satellite-network/test/{verify-rendered-review.test.ts,run-fixtures.ts}`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, `dev-render-satellite/test/site-nav-e2e-run.ts`

## Interfaces

- `captureMenuOpen(...) -> { open, controls, last_link_visible, closes: { tap: { closed, focus_on_toggle } }, js_off: { opens, closes } }`
- `measurePhoneHeader(browser, url, width, height, pngPath) -> { brand_clipped, brand_text, clip_ancestors, overflow_x_px, toggle_visible }` (new export + `.d.mts`)
- `header_fit` measured value: `{rows, overflow_px}` at 1024/1440; `{brand_clipped, brand_text, clip_ancestors, overflow_x_px, toggle_visible}` at 360/390
- `measuredStateFailures(state: "menu-open" | "header", measured: object): string[]` — D9 rule as code; missing-field strings name the field
- Verify halts: `REVIEW_CAPTURE_RECAPTURE` (site + file/field), `REVIEW_MEASURED_UNJUDGED` (site + `(url_path, width, state)` + failure)
- `RENDERER_VERSION` next version; `test/fixtures/renderer-expectations/<v>.json`

## Waves

| wave | unit | owned paths | needs |
|---|---|---|---|
| 1 | U1 renderer | `dev-render-satellite/scripts/render-page.ts` (`siteMenu` + brand span), `templates/styles.ts` (toggle, layering, brand wrap, offsets), `test/render-page.test.ts` (script + summary assertions) | — |
| 1 | U2 capture | `page-measure.mjs`, `page-measure.d.mts`, `satellite-site-capture.ts` (jobs, stub), `prepare-rendered-review.ts` (fingerprint), `site-nav-e2e-run.ts` + `site-nav-e2e.test.ts` (capture assertions) | — |
| 2 | U3 review rules | `rendered-satellite-review.md`, `verify-rendered-review.ts`, `rendered-review-prep.md`, `rendered-review-verify.md` | U2 field names |
| 3 | U4 freeze + case + record | `render-sites.ts` RENDERER_VERSION, `modules.json`, `renderers/<v>/`, `test/fixtures/renderer-expectations/<v>.json`, stub `case/` update, re-record under G1, `dev-render-satellite/SKILL.md` (script wording) | U1, U2, U3 |

U4's G1 operation: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` over the committed stub case with child launches and cleanup — at most 2 attempts, ceiling 5 top-level sessions, stop on attempts used up, pin or tier mismatch, any wish to hand-patch or weaken, or cleanup residue; recording lands at `rendered-review/stub/recording/`.

## Done-criteria → proof

| # | boundary | before → after | failure it catches | command | size | rerun trigger |
|---|---|---|---|---|---|---|
| 1 | Playwright headless Chromium on `renderPage` + generated stylesheet (real inline script) | overlay panel covers summary; no close path except Escape → toggle tap closes w/ focus; Escape refocuses; focus leaving closes w/o redirect; JS-off open+close | an unreachable close control or a menu that never releases | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` | minutes | `siteMenu`, sanctioned script, menu CSS |
| 2 | same | summary is a bare label hidden by the open panel → 44px icon+label toggle painted above the panel in all 3 kinds | a sub-44px or covered touch target | same file | minutes | same |
| 3 | same + `--pinned-offset` assertions | `text-overflow: ellipsis` clips the brand at 360; offsets measured at 1440 only → wrap, no clip, no overflow, toggle on screen at 320/360/390 across variants x behaviours x straplines; offsets ≥ measured + 16 | clipped business name, page overflow, covered anchor targets | same file | minutes | brand/menu CSS, offset values, brand markup |
| 4 | blepsis CDP ops on served dist (product) vs stub writer | `captureMenuOpen` never closes and no phone header exists → `closes`/`js_off` recorded; `header` state at 360+390 on home in manifest + JSON | an unproven close path, a review blind to phone headers | `bun test --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts` and `bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` | minutes | capture ops, job list, stub shape |
| 5 | `verifyRenderedReview` over staged networks | measured failures invisible to the gate → `REVIEW_MEASURED_UNJUDGED` names the tuple, `REVIEW_CAPTURE_RECAPTURE` names missing fields, false-pass refused, judged fail accepted | a schema-valid pass over failing measured evidence | `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | minutes | cross-check, required fields |
| 6 | shared rule + rubric text | rubric and checker could disagree → shared case table proves verdict agreement; rubric names every covered field | rubric/checker drift | `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` | seconds | rule set, rubric text |
| 7 | frozen `renderers/<v>/` vs fixture expectations | 1.9.1 source unfrozen → new frozen version; ≤1.9.1 (≤1.9.2 post-rebase) expectations replay byte-identical | unfrozen chrome change reaching old sites | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` (freeze assertion) + `bun ./.claude/skills/dev-render-satellite/test/record-expectations.ts` | hours (expectations runner) | renderer source or expectation files |
| 8 | `run-unit-outcome-proof.ts --kind rendered-review` under G1; replay consumers `check-unit-outcome-proof.test.ts` + `unit-outcome-spine.test.ts` | stub case lacks the new contract and the recording predates the new rubric → case updated (phone headers + new `menu_open` fields on judge and peer), fresh recording committed | a stale recording certifying the old rubric | `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (new case-contract assertion red until the case updates; replay asserts recorded review vs `expected`) | minutes (record attempt bounded by G1) | model-facing inputs: rubric file, pin (claude-opus-5-5/medium), case bytes, output contract — re-record under the same G1 bound at rebase |

`merge_checks.verify` runs at merge; the plan adds nothing beyond these commands.

## Planned tests (written red in this pass)

- `dev-render-satellite/test/phone-chrome.test.ts` — C1, C2, C3, C7-freeze-assertion (new file).
- `page-measure.test.ts` — new-field assertions on the served fixture (C4).
- `satellite-site-capture.test.ts` — new state jobs + stub shapes (C4).
- `verify-rendered-review.test.ts` — `measuredStateFailures` table + rubric-text coverage (C5, C6).
- `run-fixtures.ts` — gate cases: unjudged measured fail, missing tuple, missing field, judged-fail accepted (C5).
- `check-unit-outcome-proof.test.ts` — committed-case measured contract assertion (C8).
- `site-nav-e2e.test.ts` — emits `cap.menu_close`, `cap.header_360`, `cap.header_390` (C1/C4 e2e boundary).

### Verified failing evidence (implementation/check-*.log)

| check log | result | failure at the measured point |
|---|---|---|
| phone-chrome | 13 pass / 40 fail | `hitIsToggle` false while open (panel over toggle), brand clipped, pinned offsets short, RENDERER_VERSION 1.9.1 |
| page-measure-contract | 20 pass / 1 fail | `captureMenuOpen` returns no `closes`/`js_off`; `measurePhoneHeader` absent |
| stub-capture-contract | 3 pass / 1 fail | stub manifest lacks `header` at 360/390 |
| site-nav-e2e | fail | `cap.menu_close`/`cap.header_360`/`cap.header_390` absent from artifact ids |
| gate-crosscheck (`--only measured`) | 5 new cases all fail | `verifyRenderedReview` did not halt on unjudged/missing measured evidence; judged-fail review rejected only by coverage, not accepted |
| verify-crosscheck-tests | module error | `measuredStateFailures` not exported |
| case-contract | 24 pass / 1 fail | stub case measured JSONs lack the new contract |

## Implementation notes

2026-10-21, A at implement, after the rebase onto `origin/main` (a1cad6b63):

1. U1 and U2 land in separate serial waves (U1 renderer, then U2 capture). U2's `site-nav-e2e-run.ts` capture assertions read U1's markup, so U2 lists U1 as its prerequisite; the wave table's shared row for them was a listing artifact, the run stays serial-solo one unit per wave.
2. On the rebased base the header mark is `<img class="site-mark">` (renderer 1.9.2, header-mark leaf). "The logo aligns to the first brand line" applies to that image: `.brand-text` wraps the text node and `vertical-align: top` aligns the img to the first line.
3. The freeze lands as `RENDERER_VERSION = "1.9.3"`.
4. `--pinned-offset` is re-measured per width band: the brand can wrap at phone widths, so the 1440-measured value (7rem topbar / 5rem header) does not clear the sticky chrome at 320-390. Values are scoped under `@media (width < 70rem)` so desktop scroll margins stay unchanged.

## Docs

- `.claude/skills/dev-render-satellite/SKILL.md` — menu script sentence gains the focus-leave close.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — capture set lists the phone header states and the extended menu-open fields.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — names the two new halt codes and their conditions.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — the D9 rubric rules (product change).
- No `docs/` or other human doc is affected.

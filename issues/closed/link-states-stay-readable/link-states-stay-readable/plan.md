# Plan: link-states-stay-readable

Slot A, plan.synthesis, 2026-11-25. Worktree `/home/ivan/.akrogon/worktrees/framework/link-states-stay-readable`, base `32ce6d03d3`.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (homepage-chain seed, packages, `audit-evidence/` and `bun run chain-evidence:capture`).
- `.claude/skills/dev-render-satellite/templates/styles.ts` (`schemeDecls`, `packageStylesheetLines`, lines 60-147).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:92` (`RENDERER_VERSION`), `versionDirFor` (245), `runFrozenPrepare` (366), `versionLt` (107).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (freeze + expectations record), `test/record-expectations.ts` (package mode, `seed-pins` overlay at 169).
- Last bump as a template: commits `53202bd564` (freeze 1.18.1: `render-sites.ts`, `renderers/1.18.1/`, `renderer-expectations/1.18.1.json`, `SKILL.md` "New sites use" line) and `0682bf3dab` (chain evidence recapture).
- `.claude/skills/_shared/libraries/pinned-renderer-check.ts` (the header-fit browser pass, 122-176), `.claude/skills/_shared/scripts/check-site-design.ts:262` (measure only on an otherwise clean package).
- `.claude/skills/_shared/libraries/page-measure.mjs`: `cdpBrowserSession` (1284, attach-send-detach), `openBlankTab` (1362, focus emulation), `openCaseBrowser`, `evalOnPage`, `JS_SETTLE_BODY` (182), `EXPR_NAV_GROUP_STATE` (1680).
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:39-290` (`TextStyleEvidence`, `evaluateTextStyleEvidence`, `isLargeText`).
- `/home/ivan/Work/infra/blepsis/scripts/render.mjs:855-940` (`TEXT_STYLE_EXPRESSION`, the reader to copy).
- `.claude/skills/_shared/libraries/site-design.ts:167-203` (`sitePackageRules`), `.claude/skills/_shared/scripts/context-build.ts:392` (prints the rules into design contexts).
- `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` (staging and CLI pattern the new tests copy).
- Lessons: `learnings/LESSONS.md` lines 47 (frozen bundles and expectations), 113 (fail-fast expectation sweep masks later versions), 124 (share one function between writer and checker), 225 (`RENDERER_RUNTIME_UNTESTED` after Bun upgrades), 248 (capture fixtures need the real menu behavior).

Gaps: none. Every resource above exists.

## Decisions

- **D1 Renderer change.** `packageStylesheetLines` drops the `.text-role-link:hover` line. `.text-role-link { text-decoration: underline; }` stays. `schemeDecls` adds `--focus-ring: var(--focus-<scheme>-ring);` to each scheme's declarations, so the light `:root` block and the dark block (inside `@media (prefers-color-scheme: dark)` for `theme_mode: both`) each set it. The `a/button/summary:focus-visible` and `.skip-link:focus` rules read `var(--focus-ring)`. The now-unused `primary` parameter of `packageStylesheetLines` goes.
- **D2 New frozen version 1.19.0.** `RENDERER_VERSION = "1.19.0"`, then `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` writes `renderers/1.19.0/` and records `test/fixtures/renderer-expectations/1.19.0.json`. The freeze runs only after D1 is final. No other renderer source changes in this leaf. `dev-render-satellite/SKILL.md` "New sites use 1.18.1" becomes 1.19.0 with one clause that 1.19.0 drops the renderer link hover color and focus rings follow the scheme in force.
- **D3 Fixed version constant.** `pinned-renderer-check.ts` exports `STATE_CONTRAST_FIXED_RENDERER = "1.19.0"`, a literal, not `RENDERER_VERSION` (which moves on later bumps).
- **D4 Held CDP session.** `page-measure.mjs` adds a held session helper: attach flat to a target once, send any number of commands, detach on close. The measure opens one case tab per scheme with `openBlankTab` and holds one session for that tab's whole life. It sends `Emulation.setEmulatedMedia { features: [{ name: 'prefers-color-scheme', value: scheme }] }` in that session and, before every width's reads, checks in-page that `matchMedia('(prefers-color-scheme: <scheme>)').matches` is true, throwing otherwise. A throw becomes a refusal through `haltToViolation`, never a pass.
- **D5 Widths and load.** Widths are `HEADER_MEASURE_WIDTHS` (360, 390, 1024, 1440), height 800. Per width the measure sets the viewport (same metrics `setViewport` applies), loads the home preview URL, waits for load, and runs the settle body (`JS_SETTLE_BODY`). Navigation and viewport may go through blepsis or the held session, as long as the scheme check of D4 passes before reads.
- **D6 Menu states.** Per width: state `closed` (every details closed), then one state per `details.site-menu` and per `details.site-nav-group` in document order. Opening a state closes every details, then sets `open = true` on the target details and on every ancestor details, then settles. In `closed` the targets are every visible target on the page. In an open state the targets are only those inside the opened details. Limitation kept: a package rule that restyles targets outside an opened details (`header:has([open]) a`) is not measured.
- **D7 Hover.** Targets are visible `a[href]`, `button` and `summary` (visible per the blepsis rule: non-zero rect, no `display: none`, `visibility: hidden` or opacity 0 on the element or an ancestor). Per target: instant `scrollIntoView({ block: 'center', inline: 'center' })`, take the rect centre, `document.elementFromPoint`. If the hit is neither the target nor inside it, the target is unmeasured with reason `hover target does not hit-test (topmost <selector>)`. Otherwise `Input.dispatchMouseEvent { type: 'mouseMoved', x, y }` in the held session, settle (finishes running transitions and animations), then read records (D9) for the target subtree.
- **D8 Focus.** Before the focus pass the pointer moves to a point outside the viewport (`mouseMoved` at x = -1, y = -1) so no hover is left on the page. Per state: blur the active element, then press Tab with `Input.dispatchKeyEvent` (`keyDown` then `keyUp`, key `Tab`, code `Tab`, `windowsVirtualKeyCode: 9`) until focus returns to an element already seen, lands on body, or 200 presses pass. Each newly focused element inside the state's scope (D6) is settled, then its subtree records are read.
- **D9 Reader.** `page-measure.mjs` exports `textStyleEvidenceExpression(rootExpr)`, a JS expression string that evaluates to a JSON string of `TextStyleEvidence[]` for every visible element inside `rootExpr` (inclusive) that owns a non-blank direct text node. It is a kept copy of blepsis `TEXT_STYLE_EXPRESSION` (`selectorFor`, `visible`, `backgroundChain`, `unresolvedCompositing`, the same fields and fallbacks). The measure and the agreement test both use this one expression. No other copy exists in the framework.
- **D10 Evaluation and refusal.** `pinned-renderer-check.ts` reads `theme_mode` from the prepared copy's package manifest (`light` → [light], `dark` → [dark], `both` → [light, dark]) and runs the measure per scheme inside the existing browser launch, after the header widths loop, on the same case browser. Each record set goes through `evaluateTextStyleEvidence` unchanged. A finding with `measuredRatio` becomes `SitePackageViolation('SITE_PACKAGE_STATE_CONTRAST', '<width> <scheme> <state> <selector>: ratio <measured> below <required> (<foreground> on <background>)')`, identical details printed once. When the resolved renderer is older than `STATE_CONTRAST_FIXED_RENDERER` and the state is `hover`, the detail adds `; renderer <resolved> applies the renderer .text-role-link:hover color rule, which renderer 1.19.0 removes`. A finding with `unresolvedReason` and every hit-test miss is one stderr line `check-site-design: state contrast unmeasured: <width> <scheme> <state> <selector>: <reason>`, identical lines printed once, never a violation.
- **D11 Stub line.** Under `SATELLITE_REVIEW_CAPTURE_STUB=1` the existing branch prints exactly one line for both measures: `check-site-design: header fit and state contrast not measured (SATELLITE_REVIEW_CAPTURE_STUB=1)`.
- **D12 Rules text.** `sitePackageRules` gains one line after `SITE_PACKAGE_HEADER_FIT`: `SITE_PACKAGE_STATE_CONTRAST:` the save check hovers (real pointer) and keyboard-focuses (real Tab) every link, button and summary of the prepared home preview at 360, 390, 1024 and 1440, in every scheme the package emits, with menus closed and each menu and nav group open, after transitions finish, and refuses text below WCAG AA (4.5:1, 3:1 for large text) naming width, scheme, state, selector and ratio; backgrounds with an image or gradient, opacity below 1 and targets that do not hit-test are listed unmeasured and never refuse; renderers older than 1.19.0 carry a link hover color rule; `SATELLITE_REVIEW_CAPTURE_STUB=1` skips it.
- **D13 Open for the plan, answered.** `SITE_PACKAGE_RULES` reaches no committed recorded model stage. Evidence: `grep -rl "Rule: site package"` and `grep -rl "SITE_PACKAGE_HEADER_FIT"` over the worktree (node_modules and .git excluded) list only `context-build.ts`, `site-design.ts`, `pinned-renderer-check.ts` and tests. The only homepage-chain recording, `recordings/s1-display-copy/`, is write-satellite-content display copy and carries no site-package rules. No re-record runs, and the standing grant goes unused.
- **D14 Committed packages.** `site-1`, `site-2`, `site-2-repair` under `homepage-chain/site-packages/` are edited only where the unstubbed check refuses them, with the smallest `site.css` state-color change that passes. Frozen expectations stay stable because `seed-pins` overlays the recorded `site.css` and `manifest.json` for every package-mode version.
- **D15 Chain evidence.** After D2 and D14, `bun run chain-evidence:capture` re-captures `audit-evidence/` (`manifest.json`, `lighthouse.json`, `contrast.json`, `exiftool.json`) live and local (Lighthouse, blepsis, Playwright Chromium), unpaid. The capture runs last because package edits change the build input hashes.
- **D16 Option name.** `pinnedRendererViolations`' `measureHeaderFit` option keeps its name and now gates both measures. No caller changes.
- **D17 Test registration.** `check-site-design-state-contrast.test.ts` joins the explicit list in `package.json` `test:homepage-design`. `page-measure-text-style.test.ts` joins `test:audit-satellite-network:unit` next to `page-measure.test.ts`. `link-states-stylesheet.test.ts` sits under `dev-render-satellite/test/`, which `test:render-satellite` runs by directory. The test commit makes these registrations.

Brief and design agree. No conflict note.

## Interfaces

- `page-measure.mjs`: `textStyleEvidenceExpression(rootExpr: string): string` (D9). `measureStateContrast(caseBrowser, url, { widths, height, scheme })` returning `{ measured: Array<{ width, scheme, state: 'hover' | 'focus', menu: string, records: TextStyleEvidence[] }>, unmeasured: Array<{ width, scheme, state, selector, reason }> }`. The held session helper stays module-private.
- `pinned-renderer-check.ts`: `STATE_CONTRAST_FIXED_RENDERER`, rule code `SITE_PACKAGE_STATE_CONTRAST`, refusal detail and stderr lines of D10, stub line of D11.
- `site-design.ts`: one rules line (D12).

## Waves

Not serial-solo: waves 1 and 2 each hold two units.

### Wave 1

- **U1 Renderer stylesheet.** Owns `.claude/skills/dev-render-satellite/templates/styles.ts`. D1. No shared test resource. Prerequisites: none.
- **U2 Page measure.** Owns `.claude/skills/_shared/libraries/page-measure.mjs` and its declarations `.claude/skills/_shared/libraries/page-measure.d.mts`. D4-D9. Shared test resource: none (isolated browser runtimes per launch). Prerequisites: none.

### Wave 2

- **U3 Save check.** Owns `.claude/skills/_shared/libraries/pinned-renderer-check.ts`, `.claude/skills/_shared/libraries/site-design.ts`. D3, D10, D11, D12, D16. Prerequisites: U2.
- **U4 Freeze 1.19.0.** Owns `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `.claude/skills/dev-render-satellite/renderers/1.19.0/`, `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.19.0.json`, `.claude/skills/dev-render-satellite/SKILL.md`. D2. Shared test resource: the expectations sweep's temp run root (own temp dir). Prerequisites: U1.

### Wave 3

- **U5 Committed packages.** Owns `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/`. D14. Runs criterion 6. Prerequisites: U3, U4.

### Wave 4

- **U6 Chain evidence.** Owns `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/`. D15. Shared test resource: live Lighthouse and blepsis on this host. Prerequisites: U4, U5.

### Docs

- `.claude/skills/dev-render-satellite/SKILL.md`: the "New sites use" line (U4).
- `SITE_PACKAGE_RULES` in `site-design.ts` is the writer-facing doc for the new rule, printed by `context-build.ts` (U3).
- No other agent or human doc is affected.

## Criteria, observations and tests

Commands run from the worktree root. Sizes are per run on this host.

### C1 Renderer stylesheet

- Boundary: the frozen bundle of `RENDERER_VERSION` preparing a `theme_mode: both` package, then the emitted page in Chromium per scheme.
- Before: on 1.18.1 hovering a menu link changes its color to `accentHover`, and in the dark scheme focus outlines use the light accent. After: hover keeps the rest color and underline, and every focus outline uses the scheme's own accent.
- Catches: #867's hover color override and the dark scheme reading the light ring.
- Test: `.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts` (new). It stages site-1 with `theme_mode: both` and a dark palette (light accent `#635712`, dark accent `#ecd96a`, see the staging note under `## Red runs`), runs `runFrozenPrepare` on `versionDirFor(RENDERER_VERSION)`, serves the preview, and per scheme opens the menu, hovers a menu link (color and `text-decoration-line` unchanged, underline present), Tabs to the skip link (`.skip-link:focus` outline = scheme accent) and the next link (`:focus-visible` outline = scheme accent).
- Plus: `bun run test:renderer-expectations` reproduces `renderers/1.19.0` against `1.19.0.json` (closure and dist hashes).
- Command: `akrogon run-check --name c1-stylesheet -- bun test --timeout=180000 ./.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts`. Size: minutes. Rerun trigger: any change to `styles.ts`, `render-sites.ts` or `renderers/`.
- Conditions: hover must not change color in any scheme, and the ring must follow the scheme in force. D1 keeps no per-scheme state outside the token blocks, so both conditions are observed directly per scheme in the same page load.
- Red at planning: see `## Red runs`.

### C2 State contrast refusal

- Boundary: `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` spawned unstubbed, real prepare and Chromium.
- Before: exit 0 on a package whose dark-scheme menu link hover color equals its panel. After: exit 1 with `SITE_PACKAGE_STATE_CONTRAST: 360 dark hover <selector>: ratio ...`.
- Catches: package-written state colors that hide text, only visible under hover, in a closed menu, in one scheme.
- Test: `.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts` (new), case "a dark-scheme menu hover matching its panel is refused at 360". The break: site-1 staged as `theme_mode: both` (gold dark brand, see `## Red runs`), plus `@media (prefers-color-scheme: dark) and (max-width: 370px) { details.site-menu > ul { background: var(--bg-dark-base); } details.site-menu li:hover a { color: var(--bg-dark-base); transition: color 2s linear; } }`.
- The committed-package pass is C6's case in the same file.
- Command: `akrogon run-check --name c2-c6-state-contrast -- bun test --timeout=600000 ./.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts`. Size: minutes. Rerun trigger: any change to `page-measure.mjs`, `pinned-renderer-check.ts`, `site-design.ts`, the renderer, or the committed packages.
- Conditions, each traced from its decision to the last read:
  - Real pointer, ancestor `:hover` counts (D7). The break's rule is `li:hover a`, an ancestor hover. A forced pseudo-state or a class toggle on the link would not apply it, so the case fails.
  - Menus opened (D6). The break's link sits in a closed `details.site-menu`. Skipping open states leaves it unrendered, so the case fails.
  - Every emitted scheme (D4). The rule exists only under dark. Measuring only the primary scheme, or setting media through attach-send-detach (`cdpBrowserSession`, which the chart probe showed does not hold), misses it. The D4 in-page `matchMedia` check makes a lost emulation throw instead of passing.
  - Transitions finished (D7). The break carries `transition: color 2s`. A read before settle sees a color near the readable rest color and passes, so the case fails.
  - Width named (D5, D10). The rule applies at 360 only (max-width 370px). The case asserts `360` in the line.
  - Kept state across loop iterations: each scheme gets a fresh tab and session (D4), so no emulation leaks between schemes. Each width reloads the page (D5), so no hover, focus or open details leaks between widths. Each state closes all details first (D6). The next `mouseMoved` replaces the previous hover (D7). The focus pass first moves the pointer off the page (D8), so a leftover hover cannot add colors to focus reads.
  - Focus by Tab (D8). Case "a dark-scheme focus-visible color matching its band is refused" puts `a:focus-visible { color: var(--bg-dark-base) }` under dark only. Skipping the focus pass makes it fail. Traced reason why Tab versus `el.focus()` is not separately observable: Chromium matches `:focus-visible` on script focus when no pointer press preceded it, so both give the same colors. D8 still uses real Tab key events, as the design requires.
- Red at planning: each case is red because no measure exists. The per-condition reds (a temporary edit that removes the open states, the dark scheme, the settle, or the focus pass from the implemented measure) can only exist once D4-D8 exist. Implement owes those four reds, each recorded in `implementation/report.md` beside this criterion, edit discarded before commit.

### C3 Unmeasured never fails

- Boundary: the same CLI.
- Before: no unmeasured listing. After: exit 0, empty stdout, stderr lists `state contrast unmeasured` lines with `does not hit-test` and `background image or gradient`.
- Catches: false refusals on backgrounds the evaluator cannot resolve and on covered targets.
- Test: same file, case "unresolved backgrounds and covered targets are listed unmeasured and pass". Staging: site-1 plus `header { background-image: linear-gradient(var(--bg-light-base), var(--bg-light-base)); } header a { pointer-events: none; } header a:hover, header a:focus-visible { color: var(--bg-light-base); }`. Hover misses the hit-test (D7). Focus records hit the header gradient and are unresolved (D9, `evaluateTextStyleEvidence`).
- Conditions: unresolved must never refuse (D10 sends every `unresolvedReason` finding to stderr). A hit-test miss must not be hovered (D7). Hovering anyway sends the pointer to the header, the link keeps its rest color, and the case fails on the missing `does not hit-test` line.
- Command: as C2. Size: minutes.

### C4 Old renderer names the fix

- Boundary: the same CLI on a site pinned through `00-network/renderer-upgrade.json` to frozen 1.18.1.
- Before: exit 0. After: exit 1 with a `SITE_PACKAGE_STATE_CONTRAST ... hover ...` line naming `1.19.0` and `.text-role-link:hover`. The same package unpinned (resolving `RENDERER_VERSION`) passes.
- Catches: #867 itself (navy-band shape) on bundles built before the fix, and a silent pass on old bundles.
- Test: same file, case "a site pinned to 1.18.1 is refused naming 1.19.0 and the renderer hover rule". Staging: site-1 plus `header { background: var(--brand-light-accent-hover); } header a { color: var(--brand-light-on-accent); }`. The package rule `header a` (0,0,2) loses to the renderer's `.text-role-link:hover` (0,2,0) on 1.18.1, so the hovered link turns `accentHover` on an `accentHover` band. Second case "the same package on the current renderer passes".
- Conditions: the note must appear only for resolved versions below the fixed one (D10 compares the resolved pin with `STATE_CONTRAST_FIXED_RENDERER` via `versionLt`). The unpinned case shows no note can stand in for a pass.
- Command: as C2. Size: minutes.

### C5 Rules text and stub skip

- Boundary: `SITE_PACKAGE_RULES` as the design contexts print it, and the CLI under `SATELLITE_REVIEW_CAPTURE_STUB=1`.
- Before: no `SITE_PACKAGE_STATE_CONTRAST:` rule, stub line names header fit only. After: the rule line exists, and a stubbed run prints exactly one stderr line naming state contrast, exit 0.
- Test: same file, cases "SITE_PACKAGE_RULES states the state contrast rule" and "SATELLITE_REVIEW_CAPTURE_STUB skips both measures with one stderr line" (on C2's break). That the writers read `SITE_PACKAGE_RULES` is already proven by `.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` (printed once in the default and repair contexts).
- Condition: one line, not two (D11 merges the existing branch). The existing header-fit stub case keeps passing because it asserts one line containing `SATELLITE_REVIEW_CAPTURE_STUB`.
- Command: as C2. Size: seconds for the rules case.

### C6 Committed packages pass

- Boundary: the unstubbed CLI over `site-1`, `site-2`, `site-2-repair` (site-2-repair staged on the site-2 seed).
- Before and after: exit 0, empty stdout. Catches a measure that refuses real model-written packages, or packages that hide state text.
- Test: same file, case "each committed homepage-chain package passes the unstubbed save check".
- Red: this case is green before the measure exists, since a pass is its result. C2's break test in the same file proves the measure runs on this path. Implement records one red after the measure lands: a temporary `a:hover { color: <panel background> }` in one committed package's `site.css` turns this case red, edit discarded.
- Command: as C2.

### C7 Chain evidence accepts the new version

- Boundary: `assertChainEvidence` in `run-fixture-network.ts`, which throws `CHAIN_EVIDENCE_STALE` when `manifest.versions.renderer` differs from `RENDERER_VERSION`.
- Before (after U4, before U6): red with `CHAIN_EVIDENCE_STALE`. After U6: green.
- Command: `akrogon run-check --name c7-chain-replay -- bun run test:satellite-fixture-network` (existing runner, inside `cheap`). Size: about a minute (75 s kill bound). Rerun trigger: any change to `RENDERER_VERSION`, the committed packages, or `audit-evidence/`.
- Recording: the capture is a live outside stage (Lighthouse, blepsis, Chromium 158). Model-facing inputs: none (no model). Its recording is `audit-evidence/`, replayed by the chain's recorded audit in this same runner. Implement records the red after U4 and the green after U6.

### C8 Reader agrees with blepsis

- Boundary: one static page served on loopback, read at rest by `blepsis extract_text_style_evidence <url> --color-scheme light` and by `textStyleEvidenceExpression('document.body')` through `openPage` and `evalOnPage` on an isolated case browser.
- Before: no reader export. After: the same selector set, and for each selector equal `excerpt`, `foreground`, `fontSizePx`, `fontWeight`, `opacity`, `backgrounds` and `unresolvedReason`.
- Page elements: plain text, bold, a 24px bold heading, a link, a translucent rgba panel, a gradient panel, an opacity 0.6 paragraph, a `mix-blend-mode: multiply` paragraph, and a `display: none` paragraph that both must skip.
- Test: `.claude/skills/_shared/libraries/page-measure-text-style.test.ts` (new). Needs `blepsis` on PATH, as `page-measure.test.ts` does.
- Condition: the kept copy must not drift from blepsis (the test compares every field on every element).
- Command: `akrogon run-check --name c8-reader-agreement -- bun test --timeout=120000 ./.claude/skills/_shared/libraries/page-measure-text-style.test.ts`. Size: seconds. Rerun trigger: any change to `textStyleEvidenceExpression` or a blepsis update.

### Model-choice readings

No criterion decides a model's choice. The WCAG ratio is an outside standard with one right answer.

## Paid runs and grants

None planned. The standing grant covers only re-recording a model stage that `SITE_PACKAGE_RULES` reaches, and D13 found none. All browser, Lighthouse and blepsis runs are local and unpaid.

## Restart boundaries

Each wave's units commit separately. U4's freeze refuses to overwrite a complete `renderers/1.19.0/`, so a crashed freeze is cleaned by deleting the incomplete directory before rerunning. U6's capture rewrites `audit-evidence/` whole and is safe to rerun.

## Red runs

All on base `32ce6d03d3` with the tests later committed as `401e720cd4`, Bun 1.4.5, Chromium 158, blepsis 0.1.0. Logs are under `implementation/` of this leaf folder.

- **C1** `check c1-stylesheet: 1 .../implementation/check-c1-stylesheet-1795567067417-2814448.log`. Both schemes red on the hover half (frozen 1.18.1): light rest `rgb(99, 87, 18)` turns `rgb(72, 63, 13)` on hover; dark rest `rgb(236, 217, 106)` turns `rgb(72, 63, 13)`, the light scheme's accentHover, which is #867's dark-mode defect. Focus half, shown with the hover assertion temporarily replaced (edit discarded, file restored): `check c1-focus-half-temp: 1 .../implementation/check-c1-focus-half-temp-1795566974683-2801452.log`, light passes, dark fails with outline `rgb(99, 87, 18)` (light accent) where the dark accent is expected. That run used the earlier site-2 green dark accent. The committed test uses gold `#ecd96a` and the mechanism is the same.
- **C2-C6** `check c2-c6-state-contrast: 1 .../implementation/check-c2-c6-state-contrast-1795567059443-2809701.log`, 2 pass, 6 fail:
  - dark menu hover break: exit 0, expected 1 (no measure).
  - dark focus-visible break: exit 0, expected 1.
  - unmeasured listing: stderr holds only the page-measure runtime lines, no `state contrast unmeasured`.
  - pinned 1.18.1: exit 0, expected 1.
  - rules text: no `SITE_PACKAGE_STATE_CONTRAST:`.
  - stub: one line `check-site-design: header fit not measured (SATELLITE_REVIEW_CAPTURE_STUB=1)`, no `state contrast`.
  - green as planned: "the same package on the current renderer passes" (C4's pass half) and "each committed homepage-chain package passes" (C6, red owed after the measure lands).
  - Each break exits 0 with empty stdout, so every staged package is valid under the existing rules and the red is the missing measure alone.
- **C8** `check c8-reader-agreement: 1 .../implementation/check-c8-reader-agreement-1795566934447-2796909.log`: `pageMeasure.textStyleEvidenceExpression is not a function`, after blepsis returned its records. Blepsis on the same page (scratch run, deleted) gave 8 records, `display: none` skipped, the blend paragraph marked `unsupported compositing mix-blend-mode: multiply`.
- **C7** existing runner, no new test. Red owed after U4 and before U6.

Staging note: site-1's drawn accent constraint (`SITE_PACKAGE_ACCENT_CONSTRAINT`, hue 36-66°) refused site-2's green dark brand. The `theme_mode: both` staging uses site-2's dark surfaces and text with a gold brand (`#ecd96a`, `#f5e9a8`, `#2b2606`, hue 51°). Its declared pairs measured 9.25-14.27 against the dark surfaces and 10.63-12.37 for onAccent.

## Implementation notes

### 2026-11-25 (implement, A)

- D4, D9 refined: `page-measure.d.mts` carries the declarations of `textStyleEvidenceExpression` and `measureStateContrast`, owned by U2 with `page-measure.mjs`. `TextStyleEvidence` is declared there structurally (same fields as `contrast-core.ts`), since the `.d.mts` imports no `.ts`.
- D6-D8 refined: per width and state, the hover pass runs over every in-scope target first, then the focus pass. `measureStateContrast`'s `unmeasured` list holds only hit-test misses. Unresolved records stay in `measured[].records`, and U3 turns them into stderr lines from `evaluateTextStyleEvidence`'s `unresolvedReason` findings.
- D7 refined: "inside it" means the hit-tested element is the target or a descendant of it (`target.contains(hit)`).
- D10 refined: the scheme list is read from the prepared scratch copy's `05-design-system/site-design/manifest.json` `theme_mode`, the same file the pinned prepare consumed.
- D6, D7 refined: a hover target must also pass `checkVisibility({ checkVisibilityCSS: true })` (the pattern `page-measure.mjs` already uses for menu visibility). Targets inside a closed `details` keep a non-zero rect in Chromium and would otherwise print one `does not hit-test` line per menu link in every closed state. They are hovered in their menu's open state. The reader's own `visible` rule stays the blepsis copy (D9).

- 2026-11-25 (check.repair, B): Prove brief criterion 2's requirement to open each `details.site-nav-group` by adding an unstubbed save-check case with an unreadable hover link inside a renderer-emitted desktop nav group.

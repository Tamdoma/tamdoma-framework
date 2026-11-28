# Design: link-states-stay-readable

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-fit-checks/`. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Signposts (issues/chart/satellite-fit-checks/forks/signposts.md, Taken)

Operator reply, door t1xr, 2026-11-24, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip"

Question 1 of the printed round was the session mode (1a full autopilot), recorded in each chart's Mode record. Question 2 (2a) keeps the carried answers 1a, 3a, 4a, 5a (hook timeouts included) and 8a. Reading of the seventh answer, A's under full autopilot: the reply's seventh field "6a" sits in question 7's place, whose options are 7a and 7b, so A reads it as 7a (the page is the content lane's unit), the pattern of every other answer; other reading: a repeat of 6a leaving question 7 unanswered, which full autopilot would fill with A's pick 7a. Either reading gives 7a.

Session account: the session prioritizes fixing at the producer, fit over variety, verdicts bound to the text they read, page-level content state and reopening earlier rejections on new evidence; it gives up some visual variety between sites and pays research time on four reopened decisions.

Correction 2026-11-24 (A, after C, lost-stop-hook/slots/map-rebuttal-C.md 3): the Question list was numbered 2-7 while the printed round the operator answered numbered the same questions 3-8 with mode as 1 and the carried answers as 2. The list is renumbered to the printed round, so each reply field matches its question number; no answer changes.

### hover-contrast (issues/chart/satellite-fit-checks/forks/hover-contrast.md, Taken)

A's pick under full autopilot, 2026-11-24, not operator words.

Q1 1a: delete the `.text-role-link:hover` color rule (the underline stays); every focus rule in `packageStylesheetLines` (the `a/button/summary:focus-visible` rule and `.skip-link:focus`) reads the current scheme's ring variable [corrected X5, C 2.1]. Ships in a new frozen renderer version.
Q2 2a: the design save check (`pinned-renderer-check.ts`, same browser pass as the header measure) holds one raw CDP session from `page-measure.mjs` per scheme the package emits (`Emulation.setEmulatedMedia` `prefers-color-scheme`), and on the prepared home preview, with menus closed and then with each `details.site-menu` and `details.site-nav-group` open, hovers each `a[href]`, `button` and `summary` with `Input.dispatchMouseEvent` after scrolling it into view when the point hit-tests to it, and walks the page's tab order with real Tab key events for focus [corrected X2, X3, X4, C 2.2, C 3.3], finishes running animations and transitions, reads the computed text color and resolved background, and evaluates them through `contrast-core.ts` `evaluateTextStyleEvidence` (WCAG AA, large-text aware). A resolved pair below AA refuses the save naming width, scheme, state, selector and ratio; a record `evaluateTextStyleEvidence` marks unresolved (background image or gradient, opacity below 1) and a hover target that does not hit-test are listed unmeasured and never fail; translucent backgrounds composite and are measured [corrected C 3.3]. It runs on whatever bundle the save check resolves; a failure on a bundle older than the fixed renderer version names that version and says the renderer hover rule causes it [corrected X6].

Reason: 4a. The renderer rule is the reported producer and one deleted line removes it and the dark-mode defect. The package stylesheet is a second, model-written producer of state colors that no instruction can guarantee, so 4a allows a check there; the WCAG ratio is an outside standard with one right answer; the browser pass already exists. Q3's false-halt reason concerned declared token pairs and does not apply to a rendered measure.

Binding avoidance: real pointer and focus (ancestor `:hover`), transitions finished before reading, unresolved backgrounds never fail, `accentHover` pair rows kept.

Rejected: Q1 1b `:where(.text-role-link):hover` (keeps a renderer hover color that can still clash), 1c zero weight on rest and hover (B R4); Q2 2b no check (leaves package state colors unmeasured, #867's "or a check reports it" unmet), blepsis forced pseudo-state (another repo, misses ancestor hover), review-capture measure (late, re-records review cases), static ban on state colors (#389).

Standing dissent: B on Q2 (no check; no report names a package-written state color).

### Final-shape check 2026-11-24 (slots/final-check-B.md, slots/final-check-C.md), A's pick

- X2, X3 (B), C 2.2 accepted with a different fix than proposed: no blepsis change. Charting probe, Tier better-than-training, framework main 5351fc6f3f, 2026-11-24. Chromium 158.0.8127.88, blepsis 75f1c16: a scratch page served locally, `launchIsolatedBrowser` + `openCaseBrowser` from `page-measure.mjs`, raw CDP over the browser websocket. Results: `Input.dispatchMouseEvent mouseMoved` applied an ancestor `nav li:hover a` rule (red) and the state held after detach; real Tab `keyDown/keyUp` focused the link and matched `:focus-visible` (green); `Emulation.setEmulatedMedia prefers-color-scheme: dark` did not survive the attach-send-detach pattern (`cdpBrowserSession`) but did apply inside one held session (body background rgb(0,0,0)). Limits: one synthetic page, not a package. Cleanup: browser runtime removed, scratch files in the session scratchpad. So the measure holds one session per scheme.
- X4 accepted (menus opened). X5, C 2.1 accepted (both focus rules). X6 accepted (refusal names the renderer version). C 3.3 accepted (Tab modality, hit-test, translucent wording).
- C 4 accepted: the refusal gets its own `SITE_PACKAGE_*` code stated in `SITE_PACKAGE_RULES` (`site-design.ts` `sitePackageRules`) so writer and checker share one rule, and it skips with one stderr line under `SATELLITE_REVIEW_CAPTURE_STUB=1` like the header measure. The renderer version bump updates the renderer pins in `test/fixture-network/homepage-chain/audit-evidence/manifest.json`, and the committed `homepage-chain/site-packages/` must pass the new measure.
- Tier better-than-training, framework main 5351fc6f3f, 2026-11-24. Charting observation: `bun test check-site-design-header-fit.test.ts package-scriptless-menu.test.ts` 8 pass, 0 fail, including the unstubbed browser save check.

Exclusions: the chart's other forks (of contact-profiles, hover-contrast, photo-plausibility and motif-fit, every one but this leaf's) bind their own leaves only; this leaf takes none of their mechanisms.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the renderer change and the contrast ratio have one right answer (WCAG AA is the outside standard) and are proven by the leaf's own tests. The measure is browser behavior no smaller check can show, so its proof is an unstubbed browser test on the existing save-check browser pass, like `check-site-design-header-fit.test.ts`; that pass and its launch helpers are the product's own code, not machinery. Writer and checker share one rule through `SITE_PACKAGE_RULES`. No model stage is re-recorded.

## Held disagreements

- not a decision, the decision stands. Against forks/hover-contrast.md Taken Q2 2a. B: no check, because no report names a package-written state color and 4a adds a check only where the producer cannot prevent the miss. State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-render-satellite/templates/styles.ts` (`packageStylesheetLines`, `tokenBlocks` if a scheme-switched ring variable is emitted), `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`RENDERER_VERSION`), the frozen bundle `renderers/<new version>/` made by `freeze-renderer.ts` and its `test/fixtures/renderer-expectations/<new version>.json`, `.claude/skills/_shared/libraries/page-measure.mjs` (a held raw CDP session for `Emulation.setEmulatedMedia`, `Input.dispatchMouseEvent` and Tab key events, using the existing `launchIsolatedBrowser`/`openCaseBrowser`, plus an in-page reader that returns `TextStyleEvidence` records for the hovered or focused element; blepsis keeps its private `TEXT_STYLE_EXPRESSION` in `scripts/render.mjs` for one-shot rest reads, so the framework reader is a kept second copy with an agreement test), `.claude/skills/_shared/libraries/pinned-renderer-check.ts` (the measure inside the existing header-fit browser pass, scheme loop from the package's `theme_mode`), `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (consumed unchanged, `evaluateTextStyleEvidence`), `.claude/skills/_shared/libraries/site-design.ts` (`sitePackageRules`), tests beside them, the committed homepage-chain packages `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/` (edited only where the measure refuses them), and the re-captured `homepage-chain/audit-evidence/` set (`manifest.json`, `lighthouse.json`, `contrast.json`, `exiftool.json`): `assertChainEvidence` in `run-fixture-network.ts` throws `CHAIN_EVIDENCE_STALE` when `manifest.versions.renderer` differs from `RENDERER_VERSION`, and its fix is `bun run chain-evidence:capture` (live Lighthouse and blepsis, local, unpaid).

Interfaces: a new `SitePackageViolation` code for state contrast; refusal text carries width, scheme, state (`hover` or `focus`), selector and ratio.

Exclusions: blepsis is unchanged (the chart's probe ran the needed CDP calls from `page-measure.mjs`). Rest-state contrast in `audit-core.ts` `checkRenderedContrast` is unchanged. The `accentHover` rows in `SATELLITE_COLOUR_PAIRS` and the emitted `--brand-<scheme>-accent-hover` variable stay. Frozen older renderer versions are never overwritten (`freeze-renderer.ts` refuses).

Live re-capture: a new `RENDERER_VERSION` sends all three chain states live (Playwright Chromium font check, Lighthouse, blepsis). The committed manifest was captured with blepsis 0.1.0 and Chrome 153; this host now runs Chromium 158, so the re-captured manifest records the new tool versions. Each tool was observed present on this host on 2026-11-24; the live path itself is the leaf's own run. The agreement test needs the `blepsis` CLI on PATH where the checks run, as `page-measure.test.ts` already does.

State changes and consumers: the chain's own design check (`execChainDesignCheck`) runs with `SATELLITE_REVIEW_CAPTURE_STUB=1`, so the chain never runs the measure; criterion 6 runs it unstubbed. The new renderer version is resolved by new builds; built sites stay on their pinned bundle. `pinned-renderer-check.ts` runs for every resolved bundle, so a redesign on an old bundle meets the measure (criterion 4). Committed rendered-review cases pin renderer versions 1.10.2 and earlier, so their recordings are unaffected (chart observation 2026-11-24). Open for the plan: whether `SITE_PACKAGE_RULES` text reaches any committed recorded model stage; `homepage-chain-spine.test.ts` runs site-design in fixture mode, so the chart expects none, and any such recording is re-recorded under the leaf's standing grant, never hand-patched.

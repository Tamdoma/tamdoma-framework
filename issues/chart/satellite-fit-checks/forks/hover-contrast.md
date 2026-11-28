# Hover and focus text stays readable (#867)

## Question

Q1. How does the renderer stop overriding link color on hover?
Q2. Does a check measure text contrast in hover and focus states?

### Carries

- Signposts 3a (re-decide `issues/chart/satellite-check-latitude/forks/declared-contrast.md` Q3 "accept the gap" on its reason), 4a, 2a.
- Operator #389: "only fail when something real breaks ... Do not constrain the LLM so tightly it cannot breathe." Operator 9a (`issues/chart/satellite-network-simplify/forks/design-tokens.md`): "Rendered checks on final bytes stay."

## Findings

- Merged notes: slots/map-merged.md (M6, M7, M8, fork 2). Rebuttals: slots/map-rebuttal-B.md R2, R4, R5, slots/map-rebuttal-C.md 3.
- Tier better-than-training, main 5351fc6f3f, 2026-11-24: `dev-render-satellite/templates/styles.ts` `packageStylesheetLines` emits `.text-role-link:hover { color: var(--brand-<primary>-accent-hover) }` (0,2,0) and `a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--focus-<primary>-ring) }` with `primary = schemes[0]`, so dark mode reads light variables (B,C); `site-package-render.ts` `navLinkHtml` stamps `text-role-link` on every nav link; rendered contrast (`audit-core.ts` `checkRenderedContrast` via `blepsis extract_text_style_evidence`, `page-measure.mjs` `EXPR_CONTRAST`) is rest-only; `pinned-renderer-check.ts` already launches a browser on the prepared home preview at 360/390/1024/1440 for `SITE_PACKAGE_HEADER_FIT` and runs for every resolved bundle version (B R5, `site-package-check/forks/pinned-acceptance.md` 2c).
- Consumer site-6 (B): header `--navy: var(--brand-light-accent-hover)`, nav link `color: var(--on-navy)`; on hover the renderer rule sets the band's own color (1.0).
- Earlier decision Q3 reason: a declared token check halts on pairs no page renders; a rendered measure reads only rendered states, so that reason does not apply to Q2 2a.
- C R3: `--brand-<scheme>-accent-hover` stays emitted and packages may use it; the `accentHover` pair rows in `SATELLITE_COLOUR_PAIRS` stay.
- B R4: zero weight on the rest rule lets package `a { color }` replace role colors everywhere.
- Pitfalls: forced pseudo-state misses ancestor `:hover` rules, so use a real pointer move; finish transitions before reading (B R5, C).

## Taken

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

- Leaf review (slots/leaf-review-B.md V4-V8, slots/leaf-review-C.md 2) accepted, A's picks. V7: no framework code produces `TextStyleEvidence` for a held hover or focus state (blepsis keeps `TEXT_STYLE_EXPRESSION` private in `scripts/render.mjs`, and its command is one-shot). Pick: `page-measure.mjs` gains an in-page reader returning `TextStyleEvidence` records, and `contrast-core.ts` stays the one home for the ratio and unresolved rules. The framework reader is a kept second copy of blepsis's reader, so it gets an agreement test at rest (standing design writer-checker line). Rejected: exporting blepsis's expression (another repo, host-path import); a framework ratio computed in-page like `EXPR_CONTRAST` (a second home for the contrast math). V6: the renderer bump re-captures `homepage-chain/audit-evidence/` with `bun run chain-evidence:capture` (local, unpaid; driver observed 2026-11-24, skip path). V4, V5: the three committed chain packages get an unstubbed save check and are owned for edits.
- Leaf review 2 (slots/leaf-review-2-B.md W2, W3) accepted: blepsis `extract_text_style_evidence` and the Playwright browsers observed on this host 2026-11-24; the live chain re-capture stays the leaf's own run, stated in the design.

# Implementation report: link-states-stay-readable

Slot A, implement, 2026-11-25. Delegated mode (`implement: subagents`), waves per `plan.md`.

## Base and head

- Base `90087820c2` (AKROGON_BASE `90087820c209e1be4c71da0570e43479d7dc120a`), committed head `c1243e6df7`.
- Refresh at pass start: base `32ce6d03d3`, head `401e720cd4`, no move.
- Refresh after the last unit: prior base `32ce6d03d3` → new base `90087820c2`. Prior head `c4ba0b6187` → new head `c1243e6df7`. Clean rebase of 8 commits. Main's 20 commits touched contact draws, sitemap generation, network plan and copy-review. Every criterion proof was rerun on the new head (below).

## Commits

| Commit | Unit | What |
|---|---|---|
| `6a9b8b7d9e` | plan | planned tests C1, C2-C6, C8 and runner registration |
| `a719c1b928` | U1 | `styles.ts`: no `.text-role-link:hover` color. `--focus-ring` set per scheme block, both focus rules read it. Unused `primary` removed (D1) |
| `34b0f0456c` | U2 | `page-measure.mjs`/`.d.mts`: `textStyleEvidenceExpression` (kept blepsis copy), held CDP session, `measureStateContrast` (D4-D9) |
| `67080e02fb` | A | hover targets must pass `checkVisibility`, so links in closed menus wait for their open state (D6/D7 refinement, plan notes) |
| `a35269e751` | U3 | `pinned-renderer-check.ts`: `STATE_CONTRAST_FIXED_RENDERER`, scheme loop, `SITE_PACKAGE_STATE_CONTRAST`, unmeasured stderr lines, combined stub line. `site-design.ts`: rules line (D3, D10-D12, D16) |
| `7627d43c4b` | U4 | `RENDERER_VERSION` 1.19.0, frozen `renderers/1.19.0/`, `renderer-expectations/1.19.0.json`, SKILL.md new-sites line (D2) |
| `7c15b7f351` | A | planned test staging correction (below), `Test-Change:` trailer |
| `c1243e6df7` | U6 | `audit-evidence/manifest.json` re-captured under 1.19.0 (D15) |

U5 (committed packages) made no commit. All three committed packages pass the unstubbed measure unedited (C6 green), so D14 has nothing to edit.

## Criteria and proof, on head `c1243e6df7`

| Criterion | Command | Result | Log |
|---|---|---|---|
| C1 | `bun test --timeout=180000 ./.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts` | 2 pass | `check-c1-stylesheet-1795569715035-433514.log` |
| C1 | `bun run test:renderer-expectations` | all versions PASS, incl. "current source reproduces frozen 1.19.0", 26 s | `check-c1-renderer-expectations-1795569741403-434501.log` |
| C2-C6 | `bun test --timeout=600000 ./.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts` | 8 pass, 34 s | `check-c2-c6-state-contrast-1795569777180-444582.log` |
| C7 | `bun run test:satellite-fixture-network` | exit 0, 17 s | `check-c7-chain-replay-1795569794200-452458.log` |
| C8 | `bun test --timeout=120000 ./.claude/skills/_shared/libraries/page-measure-text-style.test.ts` | 1 pass | `check-c8-reader-agreement-1795569743300-443736.log` |
| checks | `akrogon verify` | `verify leaf c1243e6df7…: green`, 23 s | verify receipt |

Logs are under this `implementation/` folder.

## Reds the plan owed, shown at implement

Each red came from a temporary product edit run against its case on head `d029da54ba` (pre-refresh, same product code). Every edit was reverted with `git checkout`, and `git status` was empty after each one.

| Condition (decision) | Temporary edit | Case | Red | Log |
|---|---|---|---|---|
| menus opened (D6) | state loop `index < 0` | dark menu hover at 360 | exit 0, expected 1 | `check-break-no-open-states-1795568267439-3418931.log` |
| every emitted scheme (D10) | `both` → `['light']` | dark menu hover at 360 | exit 0, expected 1 | `check-break-primary-scheme-only-1795568271854-3422408.log` |
| held session (D4) | media via `cdpBrowserSession` (attach-send-detach) | dark menu hover at 360 | refused `RENDER_CHECK_FAILED: page does not match prefers-color-scheme: dark at width 360`: the guard refuses, never passes | `check-break-media-detach-1795568308179-3434060.log` |
| transitions finished (D7) | no settle before the hover read | dark menu hover at 360 (2 s transition) | exit 0, expected 1 | `check-break-no-hover-settle-1795568277923-3424293.log` |
| focus by Tab (D8) | Tab loop `press < 0` | dark focus-visible | exit 0, expected 1 | `check-break-no-focus-pass-1795568284108-3427417.log` |
| hit-test skip (D7, C3) | hover regardless of hit-test | unresolved/covered | no `does not hit-test` line | `check-break-hover-no-hittest-1795568312910-3438432.log` |
| C6 measure on committed packages | `.site-menu a.text-role-link:hover { color: var(--bg-light-base) }` in committed site-1 | committed packages | site-1 exit 1, `SITE_PACKAGE_STATE_CONTRAST: 360 light hover … ratio 1.00 below 4.50` | `check-break-c6-package-1795568317519-3440092.log` |
| C7 before capture | none (after U4) | chain replay | `CHAIN_EVIDENCE_STALE: versions.renderer_version manifest 1.18.1 != installed 1.19.0` | `check-c7-chain-replay-1795568368524-3465020.log` |

## Planned test correction

`check-site-design-state-contrast.test.ts` `stageBandHover`, commit `7c15b7f351`, with a `Test-Change:` trailer citing real output. U3 returned a mismatch: "the same package on the current renderer passes" stayed red with focus refusals `ratio 1.46 below 4.50 (#635712 on #483f0d)` and the summary at 1.00 (`check-u3-state-contrast-1795567757659-2962954.log`). The staging's `header a` (0,0,2) lost to the renderer's rest `.text-role-link { color: var(--fg-link) }` (0,1,0), so the staged link failed at rest on every renderer. The new staging is `header a.text-role-link, header summary` (0,1,1), #867's shape: it beats the rest rule and loses only to 1.18.1's `.text-role-link:hover` (0,2,0). The expectations did not change. The guard holds: the 1.18.1 case still refuses with the 1.19.0 note, and the current-renderer case passes, which shows no rest or focus failure remains (`check-c4-band-corrected-1795568185918-3152534.log`).

## Worker returns

- U1: 2 checks green (`check-u1-typecheck-…`, `check-u1-package-render-…`). Also removed the dead `const primary` in `tokensToStylesheet`.
- U2: 3 checks green (reader agreement 1/1, `page-measure.test.ts` 49/49, typecheck). In its scratch page, the dark-only ancestor `li:hover a` turned yellow on hover in dark and stayed unchanged in light. The transition end color was read, the covered link was listed unmeasured, and the open-state Tab walk recorded summary then menu links. It flagged closed-details links as hit-test noise, which A resolved in `67080e02fb`.
- U3: typecheck, rules (74), header fit (4) green. State contrast 7/8, and the mismatch above was resolved by A.
- U4: freeze (under about 10 s), C1 2/2, expectations sweep (26 s), typecheck green. `render.js` has 0 `text-role-link:hover` and 3 `--focus-ring`.
- U6: capture exit 0 in 837 s, including a queue behind another leaf's land. Only `manifest.json` changed: renderer version, three `evidence_key`s, the renderer-upgrade hash and `captured_at`. Every lighthouse, contrast and exiftool file was byte-identical. C7 green.

## Slow run (U6)

- Live stage: `bun run chain-evidence:capture` (Lighthouse, blepsis, Chromium), unpaid, no model. Model-facing inputs: none. Its recording is `audit-evidence/`, replayed by C7.
- Reused stages: none. Blocked checks: none. In-branch fixes during the run: none.

## Docs

- `.claude/skills/dev-render-satellite/SKILL.md` new-sites line names 1.19.0 and its link-state change (U4).
- `SITE_PACKAGE_RULES` states `SITE_PACKAGE_STATE_CONTRAST:` (U3), printed into design contexts by `context-build.ts`.
- A grep for the changed surfaces in `.md` found only a dated history file, which stays as written.

## Paid runs and grants

None. No model stage was re-recorded (D13). The standing grant went unused.

## Known limitations

- D6: a package rule that restyles targets outside an opened details (`header:has([open]) a`) is not measured.
- Hover targets that do not hit-test, such as the off-screen skip link, are listed unmeasured on every run. The skip link is measured in the focus pass.
- The focus walk stops if focus enters an iframe.

## Unverified criteria

None.

## check.fix 2026-11-25 (A)

Input: `review-B.md` check.repair entry, `Handed to A`: review-A F1 (hover aim misses wrapped links). B repaired its own Fix in `8ca30a71fd` (desktop nav-group case).

### Refresh

- Prior reviewed base `90087820c2`, prior reviewed head `c1243e6df7`.
- B's repaired head `8ca30a71fd` on base `90087820c2`. Refresh at pass start: new base `2ad6ddbc5e`, head `5de68a16fb`, a clean rebase of 9 commits. Main touched spine recordings and SEO docs, none of the leaf's files.
- Refresh after the repair: no move. Handed-off base `2ad6ddbc5e`, handed-off head `6c7fa4b3bf`.

### Repair commits

| Commit | What |
|---|---|
| `2c4f4abde7` | Reproduction case "unreadable hover text on a wrapped link is refused" in `check-site-design-state-contrast.test.ts`, with a `Test-Change:` trailer citing the site-2 output. site-2's body link "lead in drinking water" is wrapped one word per line under tall line boxes, so its bounding-box centre falls in the leading. Its hover color matches the dark background. |
| `6c7fa4b3bf` | U7 (worker, brief-7): `EXPR_STATE_CONTRAST_AIM` tries the centre of each non-empty line box in order and aims at the first that hits the target. With no hit, `topmost` names the first line box's hit. Return shape unchanged. |

The first reproduction staging used `::before { content: "x\A" }`. The save check refused it as `SITE_PACKAGE_CSS_CONTENT` (`check-fix-f1-repro-red-1795570792016-965150.log`), so the staging moved to `word-spacing: 100vw`.

### Evidence

| Run | Head | Result | Log |
|---|---|---|---|
| reproduction, red before the fix | `2c4f4abde7` | fail: status 0, expected 1 | `check-fix-f1-repro-red-1795570811011-968715.log` |
| U7 state contrast | `99778e6179` (worker) | 10 pass | `check-u7-state-contrast-1795570918350-991143.log` |
| U7 page-measure + C8 | `99778e6179` | 50 pass | `check-u7-page-measure-1795571021267-1001696.log` |
| U7 typecheck | `99778e6179` | exit 0 | `check-u7-typecheck-1795571029196-1122288.log` |
| C1 stylesheet | `6c7fa4b3bf` | 2 pass | `check-fix-c1-stylesheet-1795571086916-1303049.log` |
| C1 renderer expectations | `6c7fa4b3bf` | exit 0, 26 s | `check-fix-c1-renderer-expectations-1795571112679-1305861.log` |
| C2-C6 | `6c7fa4b3bf` | 10 pass, incl. the reproduction and B's nav-group case, 43 s | `check-fix-c2-c6-state-contrast-1795571155748-1337761.log` |
| C7 chain replay | `6c7fa4b3bf` | exit 0, 17 s | `check-fix-c7-chain-replay-1795571172564-1363393.log` |
| C8 reader agreement | `6c7fa4b3bf` | 1 pass | `check-fix-c8-reader-agreement-1795571174473-1366526.log` |
| `akrogon verify` | `6c7fa4b3bf` | `verify leaf 6c7fa4b3bf…: green`, 23 s | verify receipt |

Every proof was rerun because page-measure changed and the base moved.

### Known limitation

A target whose bounding box is non-empty but has no client rect with both width and height above zero would throw inside the aim. The existing catch turns that into a refusal, never a pass. No real markup produces it.

No docs changed: the documented behavior (SKILL.md, `SITE_PACKAGE_RULES`) already says targets are hovered and that non-hit-testing ones are listed. No paid runs. No removals.

# Brief 3: state contrast refusal in the design save check (U3)

## 1. Goal

Plan decisions D3, D10, D11, D12, D16 of leaf link-states-stay-readable (Tamdoma/tamdoma-framework#867). The design save check (`check-site-design.ts` → `pinnedRendererViolations`) runs the new page-measure state contrast measure on the prepared home preview in every scheme the package emits and refuses text below WCAG AA under the new code `SITE_PACKAGE_STATE_CONTRAST`. Writers read the rule through `SITE_PACKAGE_RULES`.

## 2. Numbered acceptance criteria

1. **D3.** `pinned-renderer-check.ts` exports `STATE_CONTRAST_FIXED_RENDERER = '1.19.0'`, a literal (not `RENDERER_VERSION`, which moves on later bumps).
2. **D16, D10 placement.** Inside the existing `measureHeaderFit === true` unstubbed branch, on the same `launchIsolatedBrowser` + `openCaseBrowser` and the same preview `url`, after the header widths loop: read `theme_mode` from `join(copy, '05-design-system', 'site-design', 'manifest.json')` (`light` → [light], `dark` → [dark], `both` → [light, dark]), and per scheme call `measureStateContrast(caseBrowser, url, { widths: HEADER_MEASURE_WIDTHS, height: 800, scheme })` from `./page-measure.mjs`. The option keeps its name `measureHeaderFit`; no caller changes.
3. **D10 refusal.** Each measured entry's `records` go through `evaluateTextStyleEvidence` from `../../test-audit-satellite-network/scripts/contrast-core` unchanged. A finding with `measuredRatio` becomes `new SitePackageViolation('SITE_PACKAGE_STATE_CONTRAST', '<width> <scheme> <state> <selector>: ratio <measured> below <required> (<foreground> on <background>)')`. Format ratios with two decimals. Identical details are pushed once. When `versionLt(resolved.version, STATE_CONTRAST_FIXED_RENDERER)` and the state is `hover`, the detail ends with `; renderer <resolved.version> applies the renderer .text-role-link:hover color rule, which renderer 1.19.0 removes`.
4. **D10 unmeasured.** Every finding with `unresolvedReason` and every entry of the measure's `unmeasured` list becomes one stderr line `check-site-design: state contrast unmeasured: <width> <scheme> <state> <selector>: <reason>\n`, identical lines written once. These never become violations and never change the exit status.
5. **D11 stub.** The existing stub branch writes exactly one line: `check-site-design: header fit and state contrast not measured (SATELLITE_REVIEW_CAPTURE_STUB=1)\n`.
6. **D12 rules text.** In `.claude/skills/_shared/libraries/site-design.ts` `sitePackageRules`, inside the marked `// --- site-package-rules begin/end ---` region, add one line right after the `SITE_PACKAGE_HEADER_FIT:` line, with this content (wording may be tightened, substance kept): `SITE_PACKAGE_STATE_CONTRAST: the save check hovers (real pointer) and keyboard-focuses (real Tab) every link, button and summary of the prepared home preview at 360, 390, 1024 and 1440, in every scheme the package emits, with menus closed and each menu and nav group open, after transitions finish, and refuses text below WCAG AA (4.5:1, 3:1 for large text) naming width, scheme, state, selector and ratio; backgrounds with an image or gradient, opacity below 1 and targets that do not hit-test are listed unmeasured and never refuse; renderers older than 1.19.0 carry a link hover color rule; SATELLITE_REVIEW_CAPTURE_STUB=1 skips it.`
7. A measure throw (including the measure's in-page `prefers-color-scheme` mismatch) falls into the existing `catch` → `haltToViolation` and so refuses; never a pass.

Planned proof (A runs it, you run it as your targeted test): `.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts`. On this branch the renderer is still 1.18.1 until U4 freezes 1.19.0 in parallel, so expected results on your worktree are:
- pass: "a dark-scheme menu hover ... refused at 360", "a dark-scheme focus-visible ... refused", "unresolved backgrounds ... pass", "a site pinned to 1.18.1 is refused naming 1.19.0 ...", "SITE_PACKAGE_RULES states ...", "SATELLITE_REVIEW_CAPTURE_STUB skips ...".
- may fail until 1.19.0 lands: "the same package on the current renderer passes" (current renderer is still 1.18.1, which has the hover rule) and possibly "each committed homepage-chain package passes" (the committed packages are fixed in a later unit, U5). Report their output; do not chase them.
Also `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` (header fit regression, stub case asserts one stderr line) and `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` plus `site-package-rules-context.test.ts` (rules agreement) must pass.

## 3. Read-first list

- `.claude/skills/_shared/libraries/pinned-renderer-check.ts` (whole file, 179 lines; the header-fit branch is 134-171).
- `.claude/skills/_shared/scripts/check-site-design.ts` around 262 (the pinned pass runs only on an otherwise clean package).
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:39-66` (`TextStyleEvidence`, `ContrastFinding`) and `246-290` (`evaluateTextStyleEvidence`).
- `.claude/skills/_shared/libraries/page-measure.d.mts` (the `measureStateContrast` declaration landed by U2).
- `.claude/skills/_shared/libraries/site-design.ts:167-203`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Files: `.claude/skills/_shared/libraries/pinned-renderer-check.ts`, `.claude/skills/_shared/libraries/site-design.ts`.
- Owned paths: those two. Prerequisite landed: U2 (`measureStateContrast`). Shared test resource: none.
- Interface consumed: `measureStateContrast(caseBrowser, url, { widths, height, scheme }): Promise<{ measured: Array<{ width, scheme, state: 'hover' | 'focus', menu, records: TextStyleEvidence[] }>, unmeasured: Array<{ width, scheme, state, selector, reason }> }>`.
- Worktree created by A at commit: `4ca42b1b24`.

## 5. Do-not, reasons and exceptions

- Do not change `page-measure.mjs`, `contrast-core.ts`, the renderer, `render-sites.ts` or the committed site packages: U2 owns the measure, contrast-core is consumed unchanged by design, U4 owns the version bump, U5 owns the packages. A measure bug you find is a mismatch returned with evidence.
- Do not rename `measureHeaderFit` or change `check-site-design.ts` call sites (D16).
- Do not edit any test. A planned test that looks wrong is a mismatch you return to A with evidence.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash, and a pop can lift a sibling worker's edit. To see base behavior use a second worktree of the base. To set work aside, commit a WIP commit and, before returning, `git reset --soft 4ca42b1b24` and make the unit's single returned commit.
- No process kill by pattern (`pkill -f`, `killall`). Stop a run with `akrogon stop-run <run-id>`.

Reasons and exceptions restated: other units own the measure, renderer and packages; the option name stays so no caller changes; tests are A's; the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps

1. `pinned-renderer-check.ts`: criteria 1-5, 7.
2. `site-design.ts`: criterion 6.
3. Run the section 7 commands.
4. Commit once: `feat(link-states): save check refuses SITE_PACKAGE_STATE_CONTRAST (D3, D10-D12, D16)`. No co-author line.

Advisory size: 2 files, under 15 turns.

## 7. Commands

From the worktree root, after `bun install --frozen-lockfile --backend=copyfile`:

- `akrogon run-check --name u3-state-contrast -- bun test --timeout=600000 ./.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts` (minutes)
- `akrogon run-check --name u3-header-fit -- bun test --timeout=300000 ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts`
- `akrogon run-check --name u3-rules -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts ./.claude/skills/_shared/libraries/site-design.test.ts`
- `akrogon run-check --name u3-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, and the commands pass except the two state-contrast cases section 2 names as allowed to fail before 1.19.0, whose output you paste. Cite each `check <label>: <exit> <path>` line. Keep output only through `akrogon run-check`; read logs back with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

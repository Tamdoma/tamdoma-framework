# Brief 2: state contrast measure in page-measure (U2)

## 1. Goal

Plan decisions D4-D9 of leaf link-states-stay-readable (Tamdoma/tamdoma-framework#867). `page-measure.mjs` gains a measure that hovers with a real pointer and focuses with real Tab keys on a page, in one emulated color scheme, with menus closed and each menu open, and returns text style records for every hovered or focused target. A later unit (U3) evaluates the records in the design save check.

## 2. Numbered acceptance criteria

1. **Reader (D9).** Export `textStyleEvidenceExpression(rootExpr: string): string`. It returns a JS expression that evaluates to `JSON.stringify(records)`, where records are `TextStyleEvidence` for every visible element inside `rootExpr` (the root included) that owns a non-blank direct text node. It is a kept copy of blepsis `TEXT_STYLE_EXPRESSION` in `/home/ivan/Work/infra/blepsis/scripts/render.mjs` (around lines 855-940): the same `selectorFor`, `visible`, `backgroundChain`, `unresolvedCompositing`, fields, excerpt length and font-weight fallback, limited to the root's subtree. Record shape: `{ selector, excerpt, foreground, fontSizePx, fontWeight, opacity, backgrounds: [{ selector, color, image, opacity }], unresolvedReason? }`, the `TextStyleEvidence` of `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:39`. This is the one reader. No other copy in the framework.
   - Planned proof (C8): `.claude/skills/_shared/libraries/page-measure-text-style.test.ts`, run as in section 7, must pass. It compares your records with the blepsis CLI's, field by field per selector, on a static page.
2. **Held session (D4).** A module-private helper attaches to a target once over the browser websocket (`Target.attachToTarget`, `flatten: true`), sends any number of commands with that `sessionId`, and detaches on close. The existing `cdpBrowserSession` (attach-send-detach per call) stays as is for its callers. The design's probe showed `Emulation.setEmulatedMedia` does not survive attach-send-detach but holds inside one held session.
3. **Measure (D4-D8).** Export `measureStateContrast(caseBrowser, url, { widths, height, scheme })`, returning `Promise<{ measured: Array<{ width, scheme, state: 'hover' | 'focus', menu: string, records: TextStyleEvidence[] }>, unmeasured: Array<{ width, scheme, state, selector, reason }> }>`. Per call:
   - Open one case tab with `openBlankTab(caseBrowser)` and hold one session on it for the whole call. Send `Emulation.setEmulatedMedia { features: [{ name: 'prefers-color-scheme', value: scheme }] }` in that session. Close the tab at the end (also on error).
   - Per width (D5): set the viewport with the same metrics `setViewport` applies (height default 800), load `url`, wait for load, run the settle body (`JS_SETTLE_BODY`: fonts ready, finite running animations finished). Then check in-page that `matchMedia('(prefers-color-scheme: <scheme>)').matches` is true and throw an Error naming width and scheme if not. A throw must propagate; the caller turns it into a refusal, never a pass. Navigation and viewport may run through blepsis (`navigateTab`, `setViewport`) or the held session, provided the media check passes before reads.
   - Menu states (D6): state `closed` (every `details` closed), then one state per `details.site-menu` and per `details.site-nav-group` in document order. Opening a state closes every `details`, sets `open = true` on the target and on every ancestor `details`, then settles. `menu` is `closed` or the opened details' selector (use the reader's `selectorFor` logic). In `closed`, the scope is the whole page. In an open state, only targets inside the opened details are in scope.
   - Hover (D7), per state, over every in-scope visible `a[href]`, `button`, `summary` (visible by the blepsis rule): instant `scrollIntoView({ block: 'center', inline: 'center' })`, take the rect centre, `document.elementFromPoint(x, y)`. If `!target.contains(hit)`, push `{ width, scheme, state: 'hover', selector, reason: 'hover target does not hit-test (topmost <hit selector>)' }` to `unmeasured`. Otherwise send `Input.dispatchMouseEvent { type: 'mouseMoved', x, y }` in the held session, settle (finishes running transitions too, since they are animations in `document.getAnimations()`), and push the reader's records for the target subtree.
   - Focus (D8), per state, after the hover pass: move the pointer off the page (`mouseMoved` at x -1, y -1), blur the active element, then press Tab with `Input.dispatchKeyEvent` (`keyDown` then `keyUp`, `key: 'Tab'`, `code: 'Tab'`, `windowsVirtualKeyCode: 9`) until focus returns to an element already seen, lands on `body`, or 200 presses pass. Each newly focused element in scope is settled and its subtree records pushed with `state: 'focus'`. Sequential focus start: Chromium starts Tab from the last focused or clicked point, so reset it (for example by focusing and blurring `document.body`, or reloading) so the walk starts at the document start; verify on a real page.
   - The `records` of one entry are the reader's output on the target element as root.
4. `page-measure.d.mts` declares both exports and a structural `TextStyleEvidence` interface (the `.d.mts` imports no `.ts`).
5. Existing behavior unchanged: `.claude/skills/_shared/libraries/page-measure.test.ts` still passes.

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs`: `cdpBrowser` (~1243), `cdpBrowserSession` (1284), `enableFocusEmulation` (1318), `openCaseBrowser`, `openBlankTab` (1362), `navigateTab`, `closePage` (1393), `setViewport` (1405), `evalOnPage` (1416), `JS_SETTLE_BODY` (182), `measureFocusOrder` (1427, the existing Tab walk to copy for focus detection), `EXPR_NAV_GROUP_STATE` (1680) and `captureNavGroupsOpen` (1708) for how groups are opened.
- `.claude/skills/_shared/libraries/page-measure.d.mts` (declaration style).
- `/home/ivan/Work/infra/blepsis/scripts/render.mjs` around 855-940 (`TEXT_STYLE_EXPRESSION`) and the `set_viewport` command there for viewport metrics.
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:39-110` (`TextStyleEvidence`).
- `.claude/skills/_shared/libraries/page-measure-text-style.test.ts` (the planned C8 test).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Files: `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure.d.mts`.
- Owned paths: those two files only. Prerequisites: none. Shared test resource: none (each launch has its own isolated runtime).
- Consumer: U3 calls `measureStateContrast(caseBrowser, previewUrl, { widths: [360, 390, 1024, 1440], height: 800, scheme })` once per scheme inside its existing `launchIsolatedBrowser` + `openCaseBrowser`, then runs `evaluateTextStyleEvidence` on each entry's records.
- Worktree created by A at commit: `401e720cd4` (filled at wave start).

## 5. Do-not, reasons and exceptions

- Do not change blepsis: the design keeps blepsis unchanged, and the framework reader is a kept second copy proven by the agreement test.
- Do not change `cdpBrowserSession` or any existing export's behavior: header fit, review capture and focus walks depend on them.
- Do not touch `pinned-renderer-check.ts`, `site-design.ts` or the renderer: they belong to U3 and U1/U4.
- Do not edit any test. A planned test that is wrong or stays red once your code is correct is a mismatch you return to A with evidence. You may try the measure on a scratch page under `$TMPDIR` but commit no scratch file.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash, and a pop can lift a sibling worker's edit. To see base behavior use a second worktree of the base. To set work aside, commit a WIP commit and, before returning, `git reset --soft 401e720cd4` and make the unit's single returned commit.
- No process kill by pattern (`pkill -f`, `killall`). Stop a run with `akrogon stop-run <run-id>`.

Reasons and exceptions restated: blepsis and existing exports stay unchanged by design and for their callers; other units own the save check and renderer; tests are A's; the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps

1. `page-measure.mjs`: reader (criterion 1). Run the C8 command until green.
2. `page-measure.mjs`: held session helper and `measureStateContrast` (criteria 2, 3). Try it on a scratch page with a closed `details` menu, an ancestor `li:hover a` color rule under `@media (prefers-color-scheme: dark)`, and a transition, and confirm the hovered record shows the changed color only in dark.
3. `page-measure.d.mts` (criterion 4).
4. Run every section 7 command.
5. Commit once with message `feat(link-states): page-measure state contrast measure and text style reader (D4-D9)`. No co-author line.

Advisory size: 2 files, under 25 turns.

## 7. Commands

From the worktree root, after `bun install --frozen-lockfile --backend=copyfile`:

- `akrogon run-check --name u2-reader-agreement -- bun test --timeout=120000 ./.claude/skills/_shared/libraries/page-measure-text-style.test.ts`
- `akrogon run-check --name u2-page-measure -- bun test --timeout=120000 ./.claude/skills/_shared/libraries/page-measure.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck`

All must exit 0.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and every section 7 command passes. Report what the scratch-page try in step 2 showed (rest and hovered color per scheme). Cite each `check <label>: <exit> <path>` line. Keep output only through `akrogon run-check`; read logs back with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

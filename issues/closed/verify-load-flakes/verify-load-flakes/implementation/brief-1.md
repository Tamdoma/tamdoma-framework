# Worker brief 1 — viewport-first open in page-measure.mjs (W1-U1, D1)

## 1. Goal

The six capture functions in `.claude/skills/_shared/libraries/page-measure.mjs` that navigate then resize load every page at its capture viewport, through one shared helper, exactly as `captureAnchor` already does. Plan decision D1.

## 2. Acceptance criteria

1. One private helper `openViewport(browser, target, width, height, url)` calls `setViewport(browser, target, width, height)` then `navigateTab(browser, target, url)`, and nothing else. It is not exported.
2. `measureOnce`, `captureMenuOpen` (main tab only), `captureNavGroupsOpen`, `captureScrolled`, `measureHeaderFit` and `measurePhoneHeader` each keep `const target = await openBlankTab(browser); try { ... } finally { await closePage(browser, target); }` and call `openViewport` as the first statement inside `try`.
3. `measureOnce` passes `height` 800 explicitly (the current `setViewport` default).
4. No function sets the viewport after navigating without a reload in between, except `captureMenuOpen`'s JavaScript-off tab (`openPage` + `setViewport` + `set_script_enabled false` + `reload`) which stays exactly as it is.
5. `capturePage(browser, url, 0)` still rejects with `set_viewport failed` and its tab closes.
6. `openPage` itself is unchanged (still used by `teardown-core.ts`, `review-variants.mjs`, tests).

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` — the six functions at :1346, :1451, :1543, :1566, :1614, :1631; the correct order in `captureAnchor` :1593-1596; helpers `openBlankTab` :1259, `navigateTab` :1279, `openPage` :1284, `closePage` :1290, `setViewport` :1302.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/page-measure.mjs` only.
Prerequisites: none. No shared test resource. Worker worktree created at commit `a1413273c21979e5f9c8818ca84d3d912d46b651`.
Each call site currently reads `const target = await openPage(browser, url); try { await setViewport(browser, target, width[, height]);`. Replace the `openPage` with `openBlankTab`, and the `setViewport` line with `await openViewport(browser, target, url, width, height)` — check the actual signature order and pick the argument order used in criterion 2 above (openViewport(browser, target, width, height, url)). Do not touch `captureAnchor`, `openPage`, `openBlankTab`, `navigateTab`, `setViewport`, or anything outside the six functions plus the new helper.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, `product.html`, or `package.json` — other units own them; a test that looks wrong or red returns as a mismatch with the failing output.
- Do not add an image wait to `settlePage`, change `toLocal`, touch `review-variants.mjs`, `satellite-site-capture.ts`, `teardown-core.ts`, or blepsis — locked exclusions.
- Do not export the helper — the design keeps it file-private like `settlePage`.
- Do not move the helper call outside `try` — a `set_viewport` failure must still close the tab (that is the bug shape this order fixes the second half of).
- Never run `git stash` in any form; to set work aside, commit it as WIP, then `git reset --soft a1413273c21979e5f9c8818ca84d3d912d46b651` and recommit once before returning, so the returned commit is a single commit.
- Return a mismatch instead of changing scope; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree.
2. Add the `openViewport` helper near `navigateTab`/`setViewport` with a one-line comment matching the file's comment style.
3. Rewrite the six call sites per section 4 (criterion 2, 4).
4. Run the section-7 commands (criterion 5 covered by the failure case).
5. Commit once; return the commit ID and results.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts`
- `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t "nav-chrome ops|smooth scroll|package chrome measures"`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All six functions open through `openViewport` inside `try`; both commands exit 0; one commit on the detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

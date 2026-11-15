# Brief 2 — U2: focus-guard stylesheet rule

## 1. Goal

Add the one CSS focus-guard rule to the renderer stylesheet per plan decision D2 (design binding decision 3): an open menu or nav-group list panel is `visibility: hidden` while keyboard focus (`:focus-visible`) sits outside that panel's own `details`. Worktree: `/home/ivan/.akrogon/worktrees/framework/scriptless-menu-u2`.

## 2. Numbered acceptance criteria

1. `templates/styles.ts` exports `PANEL_FOCUS_GUARD_RULE` as a const string with exactly this value:
   `html:has(:focus-visible) :is(details.site-menu, details.site-nav-group)[open]:not(:focus-within) > ul { visibility: hidden; }`
2. `packageStylesheetLines` emits that rule once, placed beside the existing `.site-menu > summary` lines.
3. Planned tests (already committed, do NOT edit) turn green on this file's legs: `package-scriptless-menu.test.ts` conditions that exercise the rule (c3 Tab-out hide/Shift+Tab restore, c4 sibling-group hide, c5 closed-menu in-flow list stays visible). Note c2's `NAV_GROUP_NAME` import is U1's — a red on the missing name export is not yours; the test file lazy-imports both constants so check which symbol it reports missing.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/templates/styles.ts` — `packageStylesheetLines` ~103-135, existing `.site-menu` lines.
- `.claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts` — how it imports `PANEL_FOCUS_GUARD_RULE` (lazy `await import`) and which selectors/conditions it asserts.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (do not touch others):

- `.claude/skills/dev-render-satellite/templates/styles.ts` only: add the exported const and push it into `packageStylesheetLines` output next to the `.site-menu > summary` lines (one entry in the returned array).

Interfaces: `PANEL_FOCUS_GUARD_RULE` must be a named export; the rule text above is exact (selector order and spacing inside the braces do not need to differ — the tests read the constant itself, so emit the constant). If the file builds rules via a helper or array of strings, follow the existing pattern.

Preceding chunks: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or stays red once your code is correct is a mismatch returned to me.
- Do not touch `site-package-render.ts`/`site-design.ts` (U1) or `render-sites.ts`/`renderers/` (U3).
- Do not "improve" the selector: `visibility` not `display` (in-flow panel must not shift layout); per-`details` `:not(:focus-within)` (sibling summary focus must hide the first panel); `html:has(:focus-visible)` gate (mouse-opened panels stay visible; `:has()`-less browsers degrade); `[open]` bound (closed details keep in-flow lists visible). Each clause is proven by a recorded condition-violation run.
- A conflicting requirement → mismatch with evidence; exception: a revised brief from me.

Reasons restated: the selector text is a locked plan decision with recorded red evidence for each clause; neighboring paths belong to other units.

## 6. Ordered steps

1. Read `styles.ts` and the test file to confirm the export name, import mechanism and insertion point.
2. Add the const and emit it in `packageStylesheetLines`.
3. Run the section-7 command; the rule-conditioned legs go green. Red on `NAV_GROUP_NAME` = U1 not landed yet in your worktree — expected, report it.

Advisory size: 1 file, ~8 turns.

## 7. Commands

From the worktree root, alone:

```
bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts
```

(Chromium legs need the test browser already installed on this host — it is. `bun install` already ran in the leaf worktree; run `bun install --frozen-lockfile --backend=copyfile` in your worktree first if node_modules is absent.)

## 8. Done-when, evidence and report

Commit only `styles.ts` on the detached HEAD, conventional message. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

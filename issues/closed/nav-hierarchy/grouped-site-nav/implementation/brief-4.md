# W2-U4 — Verifier branch + records enum + review rubric docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/grouped-site-nav-u4`
Lane: leaf `grouped-site-nav` of repo `framework`; wave 2, starts after W1-U2 has landed on the lane (your worktree is created from the lane HEAD carrying `CaptureState` with `"nav-groups"`). Sibling worker u5 runs in parallel on disjoint paths.

## 1. Goal

Implement plan decision D6: the review verifier and records schema judge the `nav-groups` capture state, and the review/verify/variety docs name it.

## 2. Acceptance criteria

- `.claude/skills/_shared/libraries/satellite-review-records.ts`: p1 `state` accepted set gains `"nav-groups"` (:290-301, both the condition list and its error message).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: `measuredStateFailures` state union gains `"nav-groups"` with a branch — `groups` required (number ≥ 0), `overflow_px` must be 0, `hidden_links` must be 0, missing fields report `missing field: <name>`; `requireMeasuredJudged` adds `isNavGroups = capture.state === "nav-groups"` to the judged set and selects `measuredJson.nav_groups` (STATE_FIELD name `nav_groups`) for that state.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`: new `nav-groups` rubric bullet naming `groups`/`overflow_px`/`hidden_links`, its width set (1024 and 1440), and the pass/fail rule.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`: parsed-state and judged-capture lists gain `nav-groups`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`: the `desktop-chrome` sentence names grouped menus (dropdown, mega panel, rail flyout) among desktop nav treatments. No `VarietyPair`/coverage change — `nav-groups` is judged per site, never compared.

## 3. Read-first list

- `verify-rendered-review.ts` — `measuredStateFailures` :219-271, `requireMeasuredJudged` :283-365 (the `isMenu`/`isHeader` loop).
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — p1 `state` enum :290-301.
- `rendered-satellite-review.md` — rubric bullets :55 and :71-78; `rendered-review-verify.md` — state lists :43 and :68-70; `rendered-satellite-variety.md` — `desktop-chrome` :51 and :62.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: the five files in §2 only. No test edits. Committed test cases in `verify-rendered-review.test.ts` pass `measuredStateFailures("nav-groups", measured, width)` expecting `[]` for `{groups:2, overflow_px:0, hidden_links:0}`, a failure containing `overflow_px` for `overflow_px:340`, `hidden_links` for `hidden_links:1`, and `missing field: groups` when `groups` is absent; a rubric-token test requires the strings `nav-groups`, `hidden_links`, `groups` in the review doc.

## 5. Do-not, reasons, exceptions

- No test edits; a red or wrong planned test is a mismatch return.
- Do not touch `VarietyPair`, `varietyCoverageComplete`, or any coverage key — variety coverage semantics are locked.
- Do not alter `menu-open`/`header` branches' behavior — their cases must keep judging identically; exceptions: none.

## 6. Ordered steps (~5 files, under 20 turns)

1. Records enum + error message.
2. `measuredStateFailures` union + `nav-groups` branch; `requireMeasuredJudged` judged set + `nav_groups` payload selection.
3. The three doc edits.
4. Install deps (section 7), run targeted tests; iterate until green.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```
Targeted tests via `akrogon run-check --name <label> -- <cmd>` (cite `check <label>` lines):
```
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
bun run skills:typecheck
```
Both must pass.

## 8. Done-when, evidence and report

Commit only your chunk (`feat(nav-groups): judge the nav-groups capture state`); return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

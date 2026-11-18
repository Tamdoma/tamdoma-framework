# U1: declared-output window admission for the main caller

## 1. Goal

Brief criteria 1 and 2 (#661). Plan decisions D1 and D2. The orchestrator write guard honors a live declared-output window for a main-session caller (no agent id) only when that window's dispatch skill is registry-inline; worker admission is unchanged.

## 2. Numbered acceptance criteria

1. `validateOrchestratorWork('Write', {file_path})` returns `allowed: true` for a main caller inside a live window whose dispatch skill is inline; `allowed: false` (with `caller=main` in the block message) inside a live window whose dispatch skill is `context: fork`, inside a window with no dispatch record, and when any covering window is forked. Worker callers are admitted in any live covering window exactly as today.
2. A covering window whose dispatch skill cannot be resolved is not registry-inline: it refuses the main caller, not admits it.

Planned tests (already committed on the lane as `926334d2b6`, file `.claude/hooks/tests/declared-output-window.test.ts`, case `main caller is admitted only inside a live window whose dispatch skill is inline`) must pass after your change. You write and edit no test: a planned test that is wrong or red once your code is correct is a mismatch, return it.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `openDeclaredOutputWindow` (~line 261), `DispatchIdentity` (~line 218), `windowCoversPath` and `anyLiveDeclaredOutputWindow` (~line 2532), `matchDeclaredOutputWindow` (~line 2564), `resolveDispatchByWindowKey` (~line 1036). Windows and dispatches share the normalized handoff key, so each window's skill is `state.skill_dispatches[key].skill`.
- `.claude/hooks/infrastructure/hook-state.ts` — the `export { ... } from './hook-state-tracking'` block (~line 58) where `matchDeclaredOutputWindow`, `listDeclaredOutputWindowHandoffPaths`, `resolveDispatchByWindowKey` are re-exported.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the import at line 45 and the admission branch in `validateWritePath` (~line 371).
- `.claude/hooks/infrastructure/skill-registry.ts` — `isInlineSkill(skillName)` (~line 482): true when frontmatter `context` is not `fork`; unreadable frontmatter is not inline.
- `.claude/hooks/tests/declared-output-window.test.ts` — the new case for the fixture shape.
- Pattern to copy: `anyLiveDeclaredOutputWindow` already iterates live windows with expiry pruning; your lookup returns keys instead of a boolean — reuse `windowCoversPath` and `pruneExpiredDeclaredOutputWindows` inside a sibling function rather than duplicating the loop body.
- Skill folder `ponytail.md`.

## 4. Change list and needed interfaces

Files this unit owns (no other unit touches them):

- `.claude/hooks/infrastructure/hook-state-tracking.ts`: add `export function declaredOutputWindowKeysForPath(normalizedPath: string, now: number = Date.now()): string[]` beside `matchDeclaredOutputWindow`. It returns the keys of the live declared-output windows covering `normalizedPath`, pruning expired keys exactly as `anyLiveDeclaredOutputWindow` does (same read of `readHookState(true).active_declared_output_windows`, same prune call). Refactor `anyLiveDeclaredOutputWindow` to share the key collection if that is the smallest diff; keep its signature and call sites unchanged.
- `.claude/hooks/infrastructure/hook-state.ts`: re-export `declaredOutputWindowKeysForPath` in the `hook-state-tracking` export block, alphabetically with its siblings.
- `.claude/hooks/validation/validate-orchestrator-work.ts`: import `declaredOutputWindowKeysForPath` and `resolveDispatchByWindowKey` (both via `../infrastructure/hook-state`) and `isInlineSkill` (from `../infrastructure/skill-registry`, already imported `getSkillByExactName` from it — extend that import). In `validateWritePath`, replace the single `caller.agentId`-gated condition with:

  ```ts
  const coveringKeys = declaredOutputWindowKeysForPath(normalizeRepoRelative(filePath));
  const workerAdmitted = typeof caller.agentId === 'string' && caller.agentId !== '' && coveringKeys.length > 0;
  const mainAdmitted = (caller.agentId === null || caller.agentId === '') && coveringKeys.length > 0 &&
    coveringKeys.every((key) => {
      const dispatch = resolveDispatchByWindowKey(key);
      return dispatch !== null && isInlineSkill(dispatch.skill);
    });
  if (workerAdmitted || mainAdmitted) {
  ```

  (Equivalent shape is fine; worker admission and retired/termination/binary checks inside the admitted block stay identical.) Update the header comment `Admission requires a live window AND a non-empty agent_id.` to state the new rule: a main caller is admitted only when every covering window's dispatch skill is registry-inline.

  Note `normalizeRepoRelative(filePath)` is already computed once above; keep calling it once.

Wave: 1 of 1 (shares with U2, U3). Owned paths: the three files above. Shared test resource: none. Worktree creation commit: 926334d2b6 (leaf HEAD at wave start).

## 5. Do-not, reasons and exceptions

- Do not weaken worker admission (non-empty `agentId` + any live covering window); criterion 2 pins it. No exception.
- Do not admit a main caller for a window whose dispatch record is missing or whose skill fails `isInlineSkill`; that is the whole point of the criterion. No exception.
- Do not touch `openDeclaredOutputWindow`, `matchDeclaredOutputWindow`, or their callers; the new lookup is additive. Exception: factoring a shared key-collection helper inside `hook-state-tracking.ts` if smaller.
- Do not add new tests, edit committed tests, or add config/flags. Return a mismatch with evidence instead; the exception is a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work. Creation commit: 926334d2b6.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep|xargs kill`); stop a run with `akrogon stop-run <run-id>` only, or report it stuck.

Restated: every exclusion above exists because the change is an admission-policy tightening, not a refactor or a test change; the only authorized deviation is a revised brief from A.

## 6. Ordered steps

1. Read the four source files and the new test case (criteria 1–2).
2. Add `declaredOutputWindowKeysForPath` to `hook-state-tracking.ts` and re-export it in `hook-state.ts`.
3. Wire the admission split and imports in `validate-orchestrator-work.ts`; update the header comment.
4. Run the targeted test command below; all tests pass (the new case green, every pre-existing case green).

Advisory size: 3 files, under 16 turns.

## 7. Commands

```bash
cd <worktree> && bun install --frozen-lockfile --backend=copyfile
bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All 32 tests in `declared-output-window.test.ts` pass, including the new case, and no other file changed. Commit once on the detached head with a message `feat(#661): admit main session inside inline-skill declared windows` (or similar) and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

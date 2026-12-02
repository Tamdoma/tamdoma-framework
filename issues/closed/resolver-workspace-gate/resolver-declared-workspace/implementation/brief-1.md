# Worker brief 1: restore the pre-overlay workspace conflict refusal (F1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-declared-workspace-u1` (created by A at commit `58539e0a0c`, detached HEAD — filled in by A at wave creation).

## 1. Goal

Fix review-B F1 under plan D3 and the 2026-12-01 check.fix implementation note in `plan.md`: a draft whose existing handoff (or phase inputs) carries a differing `inputs.workspace` than `--workspace` must throw `WORKSPACE_BINDING_CONFLICT` naming both values, even when the overlay would overwrite that value. The overlay-originated conflict refusal already works and must keep working.

## 2. Numbered acceptance criteria

1. In `handoff-resolver.ts` `createDraftHandoff`, when `--workspace` is supplied and the merged phase-inputs-plus-existing-handoff inputs hold a workspace value that differs, `draft()` throws `WORKSPACE_BINDING_CONFLICT` naming both the merged value and the supplied value. No write of the key happens there — the write stays exclusively in `applyWorkspaceBinding` post-resolution.
2. The committed reproduction test `non-declaring receiver refuses a conflicting saved workspace even when the retry overlay agrees` passes. It is red on the creation commit (`check f1-repro-red: 1 implementation/check-f1-repro-red-1796120815029-2974716.log`).
3. All pre-existing tests in `.claude/hooks/tests/handoff-resolver.test.ts` still pass, in particular `workspace overlays cannot replace a supplied workspace`, `T5: workspace binding agreement refuses a differing existing value and never synthesizes the key`, and the four `resolver-declared-workspace gate` tests.

The reproduction test exists in the leaf diff and is committed; you write and edit no test. A planned test that is wrong or red once your code is correct is a mismatch returned to A, never fixed in your worktree.

## 3. Read-first list

- `.claude/hooks/infrastructure/handoff-resolver.ts` — `createDraftHandoff` (~line 780, the merged-inputs construction), `assertWorkspaceBindingAgrees` (~line 112), `applyWorkspaceBinding` (~line 630), and the `draft()` call order (`resolveRequiredEntries` → `applyRemainingOverlayInputs` → `applyWorkspaceBinding`).
- The exact base-era shape to restore, at base `01b06a57e2` `handoff-resolver.ts` lines 745-750:
  ```ts
  if (input.workspace !== undefined) {
    if (hasValue(mergedInputs.workspace)) {
      assertWorkspaceBindingAgrees(mergedInputs.workspace, input.workspace);
    }
    mergedInputs.workspace = input.workspace;   // <- do NOT restore this line; it is the unconditional write the leaf removed
  }
  ```
  You restore only the agreement `if`, not the assignment.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/handoff-resolver.ts` — the only file you edit. In `createDraftHandoff`, after `mergedInputs` is built, restore the agreement guard: when `input.workspace !== undefined` and `hasValue(mergedInputs.workspace)`, call `assertWorkspaceBindingAgrees(mergedInputs.workspace, input.workspace)`. Nothing else changes in that function. Do not touch `applyWorkspaceBinding`, `receiverDeclaresWorkspace`, or any test.
- Interfaces you use (all existing): `hasValue(value)` and `assertWorkspaceBindingAgrees(value, workspace)` are module-local and unchanged.
- Prerequisite commits already on your HEAD: `58539e0a0c` (reproduction test). Shared test resources: none.
- Creation commit: `58539e0a0c` (fill-in by A).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are A's; a wrong or red planned test is a mismatch with evidence. Reason: tests are locked after planning. Exception: none.
- Do not restore the assignment line in `createDraftHandoff`: the leaf's whole point is that the pre-merge write is gone; re-adding it reintroduces the #949 bug the leaf fixes. Exception: none.
- Do not change scope or interfaces: return a mismatch with evidence to A instead. Exception: a revised brief from A authorizing that change.
- You never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 58539e0a0c` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- You run commands unattended: no command waits on a human; no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time and you wait on its exit inside your turn. A harness denial is re-expressed inside the same grant and identity (simpler single command, the configured runner, the edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. No command line names an env file path; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command, and you read only this brief. There is no exception.
- Restated: tests are locked (mismatch, no exception); the pre-merge write stays deleted (no exception); scope changes go through A as a mismatch; never `git stash` (use a WIP commit + soft reset); unattended commands only (no exception).

## 6. Ordered steps

1. Read `createDraftHandoff` and the base shape above; edit only `.claude/hooks/infrastructure/handoff-resolver.ts` to restore the agreement guard. Criterion 1.
2. Run the commands in section 7; all must pass. Criteria 2 and 3.
3. Commit exactly one commit containing only the resolver edit, message naming the F1 repair. No test file changes, so no `Test-Change` trailer is needed (the reproduction test is already committed by A).

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from your worktree:

- `akrogon run-check --name w1-repro -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts -t 'conflicting saved workspace'`
- `akrogon run-check --name w1-resolver-file -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`

`bun test` must run from the worktree root. Dependencies are already installed in the leaf worktree; if your worktree lacks `node_modules`, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first.

## 8. Done-when, evidence and report

Both commands exit 0; cite the printed `check <label>: <exit> <path>` lines. Paste the reproduction test's pass line. Commit hash returned. Keep command output only through `akrogon run-check`; at most a short excerpt pasted here.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

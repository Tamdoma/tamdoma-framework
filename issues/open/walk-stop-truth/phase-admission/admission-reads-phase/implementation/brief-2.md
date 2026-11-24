# Brief 2: recheck-completion eligibility message

## 1. Goal

`recheck-completion.ts` `eligibility` reports a phase mismatch as `phase <x> is not current (<y>)` instead of `completion already passed`. Plan decision D5.

## 2. Numbered acceptance criteria

1. A `recheck-completion.ts` call for an unfinished record whose handoff phase is not the workspace phase prints `refused: phase <x> is not current (<y>)` — the existing test in `phase-advance-replays.test.ts` (`recheck phase-mismatch: an unfinished record of a left phase prints "phase <x> is not current (<y>)"`, red now, asserting `phase a1 is not current (a2)`) turns green.
2. `completion_outcome === 'passed'` keeps the `completion already passed` reason (existing tests asserting it stay green).
3. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/scripts/recheck-completion.ts` — `eligibility` function (line ~697): today `dispatch.completion_outcome === 'passed' || (phase !== null && phaseNow !== phase)` returns `'completion already passed'` for both.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — the new test near `seedOrphanRecord` (~line 2647) showing the expected text `phase a1 is not current (a2)` (no quotes around names).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/scripts/recheck-completion.ts` only. Test file `.claude/hooks/tests/phase-advance-replays.test.ts` is NOT owned — a planned test that stays red after correct code is a mismatch return to A.

Change: split the merged condition in `eligibility`:

```ts
if (dispatch.completion_outcome === 'passed') {
  return { eligible: false, reason: 'completion already passed' };
}
if (phase !== null && phaseNow !== phase) {
  return { eligible: false, reason: `phase ${phase} is not current (${phaseNow})` };
}
```

`phaseNow` is typed `string | null`; `${phaseNow}` prints `null` if absent — that is the intended reading per the plan.

Chunks that must land first: none. Shared test resource: none. Worker worktree created at commit `3d9c21ff5a` (A fills at wave start).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: planned tests are A's; a red or wrong one returns a mismatch with evidence.
- Do NOT change the walk-completed refusal (`phase '<x>' cannot be replayed: the walk completed and left it`) or the passed-record reason `completion already passed` — other tests assert them.
- Do NOT touch route dispatch order (deferred before eligibility) or any caller.
- Never run `git stash` — worktrees share one stash. Set work aside as a WIP commit, then `git reset --soft 3d9c21ff5a` and make the unit's one returned commit before returning.
- Mismatch rule: a conflicting requirement, interface or scale fact returns to A as a mismatch naming the smallest brief correction; never widen scope silently.

Reasons restated: test files are locked to A; sibling refusal strings are assertion-bound; this is a message split only. Exception to every exclusion: a revised brief from A.

## 6. Ordered steps

1. `cd` worktree; `bun install --frozen-lockfile --backend=copyfile`.
2. Split `eligibility` as above.
3. `bun run hooks:typecheck` — clean.
4. `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-replays.test.ts` — the phase-mismatch test green, all kept tests green. A red planned test or a red kept test returns a mismatch with output.
5. Commit only your chunk, return the commit id.

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `bun run hooks:typecheck`
- `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-replays.test.ts`

A runs criterion proof and `checks` separately; run only these.

## 8. Done-when, evidence and report

Phase-mismatch test and all kept tests in the file green; typecheck clean; one commit containing only `recheck-completion.ts`. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

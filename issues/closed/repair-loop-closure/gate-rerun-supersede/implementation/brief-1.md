# Brief 1 — unit U2: conditional completed_at in finalizeDispatch (gate-rerun-supersede)

Worktree: /home/ivan/.akrogon/worktrees/framework/gate-rerun-supersede-u2 (detached at leaf HEAD f5e4146c81b02b64cb3201b43737984d466de389)

## 1. Goal

Plan decision D3: `finalizeDispatch` must stamp `completed_at` only when the record has none or when the outcome changes. A same-outcome recheck keeps the first stamp; an outcome change restamps (residue-triage reads that stamp). Reason: a recheck that restamps pushes the record's close time past a gate rerun's `opened_at` and breaks supersession ordering (the Buffalo bug).

## 2. Numbered acceptance criteria

1. `finalizeDispatch(key, ..., now, 'blocked')` after a record already completed with outcome 'blocked' leaves `completed_at` unchanged.
2. `finalizeDispatch(key, ..., now2, 'passed')` after outcome 'blocked' sets `completed_at = now2` and `completion_outcome = 'passed'`.
3. `outcome === undefined` callers keep the old effect: stamp only when `completed_at` is unset (all existing callers pass an outcome).
4. The already-committed red test goes green: `finalizeDispatch keeps completed_at on same-outcome recheck, restamps on outcome change` in `.claude/hooks/tests/close-attempt-records.test.ts`. Every other test in that file stays green.
5. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `finalizeDispatch` near line 938; the body currently does `dispatch.completed_at = now;` unconditionally then `if (outcome !== undefined) dispatch.completion_outcome = outcome;`.
- `.claude/hooks/tests/close-attempt-records.test.ts` — the new test near line 265 (search `recheck-stamp`) is the contract; the older `finalizeDispatch` callers at ~L239/244/270/285 show the call shape.
- `.claude/hooks/scripts/recheck-completion.ts` — the recheck path that motivates this: a same-outcome recheck re-runs the completer which calls `finalizeDispatch` with the same outcome.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Exactly one file: `.claude/hooks/infrastructure/hook-state-tracking.ts`.

Replace the unconditional stamp with:

```ts
if (dispatch.completed_at === undefined || (outcome !== undefined && dispatch.completion_outcome !== outcome)) {
  dispatch.completed_at = now;
}
```

in place of `dispatch.completed_at = now;`, keeping the surrounding `if (outcome !== undefined) { dispatch.completion_outcome = outcome; }` and extras handling untouched. `closeSessionEndedAttempt` is untouched.

Owned paths: `.claude/hooks/infrastructure/hook-state-tracking.ts`. No shared test resource. Chunks that must land first: none.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: the criterion test is committed; a red that stays red after this change is a mismatch returned to A with evidence.
- Do not touch `closeSessionEndedAttempt` or `preserveCompletionNotice`: their stamping semantics are separate (criterion 3 bounds the change to `finalizeDispatch`).
- Do not add guards, logging, or a fallback: the conditional is the whole fix.
- Standing exclusion: never run `git stash` in the worktree; to set work aside, commit it as a WIP commit, then before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Any deviation from the above needs a revised brief from A first; otherwise return a mismatch with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Run the targeted test to confirm the red: expect `same-outcome recheck must keep the first completed_at` to fail (Expected 2000, Received 3000).
3. Make the three-line change in `finalizeDispatch`.
4. Rerun the targeted file; all tests green.
5. `bun run hooks:typecheck`.
6. Commit as one commit: `fix(gate-rerun-supersede): keep completed_at on same-outcome recheck`. No Test-Change trailer (no test file changed by this commit).

Advisory size: 1 file, under 15 turns.

## 7. Commands

```bash
bun test --timeout=30000 --isolate ./.claude/hooks/tests/close-attempt-records.test.ts
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria green in your worktree; one commit on the detached HEAD; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

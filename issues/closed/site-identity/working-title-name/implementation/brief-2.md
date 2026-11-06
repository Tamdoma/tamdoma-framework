# Brief 2 (U2): recorder accepts the batch-lane handoff count

## 1. Goal

`record-fixture-weave.ts` accepts the number of handoffs batch-lane emits for the named units (75 page units at `units_per_batch` 8 emit 11), sizes its batch-session guard from that count, and names the 2026-11-05 grant. Plan decision D10.

## 2. Numbered acceptance criteria

1. `fixture-weave-recorder.test.ts` is fully green (9 cases), including "a named site split across four batch handoffs reaches the session launch". The test file already passes the new grant literal (`fixture-weave re-record under the 2026-11-05 operator grant`), so the 8 old cases go green only once the recorder's `GRANT` matches it.
2. The guard still aborts before any launch past budget. `budget.batchMax` = handoffs emitted + named sites × `MAX_MECHANICAL_REPAIR_ROUNDS` + `MAX_COPY_REPAIR_ROUNDS`, computed after `emitCreateRound` and before the first `guardBatch`. The handoff-holds-only-named-units assert stays.
3. `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `.claude/workflow/scripts/record-fixture-weave.ts:1-30` (header), `:100-125` (GRANT, bounds comment), `:496-516` (`emitCreateRound`), `:620-760` (`recordAttempt` budget and handoff assert), `:849-850` (guard loop).
- `.claude/hooks/tests/fixture-weave-recorder.test.ts` (read only).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/workflow/scripts/record-fixture-weave.ts`. Prerequisites: none. Shared test resource: none. This unit runs no paid session; the test mocks every launch.

- Set `GRANT` to `'fixture-weave re-record under the 2026-11-05 operator grant'` (`CAPTURE_COMMAND` follows it).
- Remove the `expectedBatches` equality refusal. Set `budget.batchMax` from `handoffFiles.length` after emission (criterion 2).
- Update the comments that say "one batch session per named site" or "one handoff per site" (header, bounds comment, the `emitCreateRound` comment) to the per-batch reality. Keep the wording short.

## 5. Do-not, reasons and exceptions

- Do not edit the test file or anything under `test/`/`tests/`/`fixtures/`. Tests are A's under the leaf rule. Exception: none. Return a mismatch.
- Do not raise or remove `MAX_COPY_JUDGMENT_SESSIONS`, `MAX_COPY_REPAIR_ROUNDS` or `MAX_MECHANICAL_REPAIR_ROUNDS`. The grant bounds (at most 16 batch-type and 2 judgment sessions per run) are fixed by the operator. Exception: none.
- Never launch a real recorder run. It reaches paid sessions under a grant that only A draws on. Exception: none.
- Stop no process by pattern. Return mismatches with evidence instead of widening scope.

Reasons restated: tests are A's; the session bounds come from the operator's grant; paid launches belong to A.

## 6. Ordered steps

1. Edit the recorder (criteria 1 and 2).
2. Run the test file and the typecheck (criteria 1 and 3).
3. Commit once, with a message `feat(working-title-name): …`, no co-author line.

Advisory size: 1 file, under 10 turns.

## 7. Commands

From your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

- `akrogon run-check --name u2-recorder -- bun test ./.claude/hooks/tests/fixture-weave-recorder.test.ts`
- `akrogon run-check --name u2-hooks-tc -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Both commands exit 0, cited by their `check` lines. Return your commit id plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

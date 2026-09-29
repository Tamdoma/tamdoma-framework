# Brief U3: live trace and guard scripts go group-aware (sonnet-slot-group)

## 1. Goal

Make the live verification scripts resolve slots from the worker/group mapping instead of hardcoded slot identities: batch-lane trace proves Sonnet/high write-batch routing through slots 6-10, effort-guard probe keeps its Opus/medium slot-1 coverage with isolated consumers. Plan decision D9. Lands on top of U1's pool shape, pins, and slots.

## 2. Numbered acceptance criteria

1. `run-batch-lane-trace.ts` dispatches write-batch initial and repair batches via slots 6-10 and records Sonnet/high declared pins for write-batch taken from the committed skill definitions, never from observed transcripts.
2. `check-batch-lane-trace.ts` verifies slot 6-10 membership for batch dispatches and per-dispatch declared-pin child transcripts (slot dispatches map to the handoff worker's pin, direct dispatches to their own skill pin); shape stays 5 batches; wrong observed model or effort still rejected.
3. `run-effort-guard-live.ts` / `check-effort-guard-live.ts` keep the slot-1 Opus/medium probe with one isolated scratch consumer per case, preserving the verified case plus the 3 intended guard-rejection cases, each correlated to its consumer and session.
4. `check-batch-lane-trace.test.ts` updated for the new slot identities and expectations; every changed pure helper in the 4 scripts has a focused test, or the report names why it has none.
5. No hardcoded slot 1-5 routing expectation for batch workers remains in the 4 scripts (grep evidence); slot 1 remains only as the guard probe's explicit target.

## 3. Read-first list

- `.claude/workflow/scripts/run-batch-lane-trace.ts`, `check-batch-lane-trace.ts`, `run-effort-guard-live.ts`, `check-effort-guard-live.ts`, `lib/session-trace.ts` (declared pins, child-tier check)
- `.claude/hooks/tests/check-batch-lane-trace.test.ts`
- `.claude/skills/_shared/constants/batch-slot-pool.json` (U1's D1 shape), one slot 6-10 `SKILL.md`, `write-batch/SKILL.md` frontmatter
- ` /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `declared_pins` attribution (expected values from committed definitions, observed values from transcripts).

## 4. Change list and needed interfaces

Files: the 4 live scripts, `check-batch-lane-trace.test.ts`, plus new focused tests only for changed pure helpers.

Mapping rule: worker pin to group members from the D1 pool (write-batch Sonnet/high to slots 6-10; guard probe worker Opus/medium to slot 1). Expected pins come from the tested checkout's committed skill definitions. Repair slot identity follows the repair worker's pin. Reuse the existing `BatchLaneTraceExtension` receipt shape (`batches[].slot`, `slot_events`, `declared_pins`); extend fields only if the checker needs them, keeping the failure-name contract (stable kebab-case, first failure wins).

Prerequisite: U1 landed (slots 6-10, pins, pool shape at the lane HEAD this worktree was cut from). Owned paths: the files above. U2 is independent (disjoint files, same wave).

## 5. Do-not, reasons and exceptions

- Do not run the `claude -p` live traces: B runs them from the final clean committed checkout; worker receipts would bind to the wrong revision. Exception: none.
- Do not touch runtime files, `contracts-verify.ts`, pins, or docs: U1/U2 own them. Exception: none.
- Do not weaken checker assertions to fit new behavior: a mandated assertion whose property vanished is a mismatch to B, not a swap (2026-09-19 lesson). Exception: a revised brief from B.
- Do not invent test harnesses for the runners' live side effects: focused tests cover pure helpers and checker logic only. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Reasons restated: revision-bound receipts, parallel-unit conflicts, checker integrity, no unrequested harness. Exceptions restated: only a revised brief from B.

## 6. Ordered steps

1. Read the 4 scripts and the existing focused test; list every hardcoded slot identity (criterion 5 baseline).
2. Update `run-batch-lane-trace.ts` slot selection + declared pins (criterion 1).
3. Update `check-batch-lane-trace.ts` membership + pin verification (criterion 2); update `check-batch-lane-trace.test.ts` first (red) then green.
4. Update the effort-guard runner/checker for isolated per-case consumers (criterion 3).
5. Focused tests for changed pure helpers, or named reasons for none (criterion 4).
6. Grep for remaining hardcoded slot routing (criterion 5); section 7 commands.

Advisory size: about 6 files and under 30 turns. Work clearly beyond this returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run `bun install` once in the worktree first. Then the changed-test gate only:

```bash
export AKROGON_BASE=6a6903505f92c0dfa7490b336d9ceeae70b6a018 && bun run hooks:parity && bun run contracts:verify
```

Targeted runs for this unit:

```bash
bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts
bun build ./.claude/workflow/scripts/run-batch-lane-trace.ts --outfile /dev/null
bun build ./.claude/workflow/scripts/check-batch-lane-trace.ts --outfile /dev/null
bun build ./.claude/workflow/scripts/run-effort-guard-live.ts --outfile /dev/null
bun build ./.claude/workflow/scripts/check-effort-guard-live.ts --outfile /dev/null
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results: focused test output, the 4 `bun build` outputs, changed-test gate output, and before/after grep output for hardcoded slot identities. Report the commit ID on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

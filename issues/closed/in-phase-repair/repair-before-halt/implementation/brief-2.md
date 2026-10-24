# Sub-brief U2: orchestrator-side producer-defect step

## 1. Goal

Give the orchestrator the producer-defect step (plan D5, D6) on both failure routes: `.claude/workflow/orchestrator/halt.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/residue-triage.md`. Brief done-criteria 3 and 4.

## 2. Numbered acceptance criteria

1. `halt.md` carries a `## Producer-Defect HALT` section before `## Missing-Input HALT`; it applies to every HALT and failed in-phase step, including a `MISSING_INPUT` naming an agent-produced artifact.
2. The section references `common-boilerplate.md#halt-protocol` for the test, bound and exhaustion; it restates neither (never writes `2 repair rounds`).
3. It states only the orchestrator actions: read the round records in the failed dispatch's log (an `HALT: INCOMPLETE` from the rule is already exhausted); when rounds remain and the test holds, re-dispatch the producer with the finding on a fresh handoff and fresh `log_path` (producer = halted skill: that re-dispatch is the repair); re-dispatch the halted skill only when it is a different, unfinished operation; on exhaustion enter missing-input steps only for a named missing input, otherwise report the exhausted failure with its rounds through residue triage.
4. The `halt.md` Scope line no longer limits the runbook to missing inputs; the HALT Handling Flow gains a producer-defect branch first if the old flow would contradict the step.
5. `orchestrator.md` Runbook Trigger Map: "Step ends with problems" row's key protocol names `halt.md`'s producer-defect step first for agent-produced artifacts (the row file must contain `halt.md`); "Skill returns HALT" row's protocol notes producer-defect repair first, then missing-input gathering.
6. `residue-triage.md` Scope says it reports what remains after the producer-defect step, with its rounds; the literal token `producer-defect` appears in the Scope. Gate findings and the operator's per-problem acceptance rules unchanged.
7. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion [34]:"` passes (6 tests).

## 3. Read-first list

- `.claude/workflow/orchestrator/halt.md` — whole file; Missing Business Records STEP 5 is the fresh-handoff precedent.
- `.claude/workflow/orchestrator.md` — Runbook Trigger Map rows.
- `.claude/workflow/orchestrator/residue-triage.md` — Scope.
- `.claude/hooks/tests/repair-rule-text.test.ts` — the committed test pinning this unit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Three files:

- `halt.md`: (a) Scope "Read this when" line broadened to HALTs and failed in-phase steps (not only missing inputs). (b) New `## Producer-Defect HALT` section immediately before `## Missing-Input HALT` with exactly the AC3 actions and a reference to `.claude/skills/_shared/common-boilerplate.md#halt-protocol`; a producer-defect re-dispatch needs no superseding record — supersession is same-skill only, and when the producer is the halted skill the re-dispatch is the superseding dispatch. (c) HALT Handling Flow diagram updated only where it would contradict the new step.
- `orchestrator.md`: amend the two routing rows per AC5; leave every other row untouched.
- `residue-triage.md`: one Scope sentence — read after `halt.md`'s producer-defect step; reports only what remains, with its repair rounds.

The test pins: section order (`Producer-Defect` before `## Missing-Input HALT`); substrings `common-boilerplate.md#halt-protocol`, `fresh handoff`, `log_path`, `rounds`, `residue triage`; absence of `2 repair rounds` in halt.md; absence of `A skill returns a HALT signal with missing inputs.`; `halt.md` inside the `Step ends with problems` row; `producer-defect` inside `## Scope`.

## 5. Do-not, reasons and exceptions

- Do not restate the repair test, bound or recheck in `halt.md`: the design forbids restatement and the test asserts `2 repair rounds` absent.
- Do not change `Missing-Input HALT` steps 1-6, the Missing Business Records lane, the Edge Cases table or the Validation section: out of scope; only Scope, the new section, and the flow diagram if contradictory.
- Do not touch `parallel.md` or residue-triage's acceptance/hard-break rules: design exclusion.
- Do not edit the orchestrator.md rows other than the two named: they are the owned surface.
- A contradiction the brief misses returns a mismatch with evidence.

Reasons and exceptions restated: references never restate; listed regions only; mismatch returns.

## 6. Ordered steps

1. Read all three files and the test. (AC1-6)
2. Edit `halt.md` Scope + insert the new section + flow diagram fix. (AC1-4)
3. Edit `orchestrator.md` rows. (AC5)
4. Edit `residue-triage.md` Scope. (AC6)
5. Run the targeted tests; iterate. (AC7)
6. Commit all three files in one commit.

Advisory size: 3 files, under 14 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion [34]:"
```

Green is the pass. A red naming a missing pin means the text still lacks the token — fix the text, never the test. Red outside this unit's assertions returns a mismatch.

## 8. Done-when, evidence and report

AC1-7 green at your commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

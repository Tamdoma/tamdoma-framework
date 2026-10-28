# Design: verify-fail-blocks

## Binding decisions, verbatim

### Progression (issues/chart/progression-evidence/forks/progression.md, `## Taken`; A's autopilot picks, not operator words)

**Q2 (A's pick, B's authority adopted).** A repair gate is a phase whose effective declaration (`parseEffectivePhases`) declares `repairs_with`; `ROUTE_KINDS` is only the adapter's finding-kind table. `gate-repairs.ts run-dir <handoff>` resolves the handoff's effective phase and prints the run dir only for a repair gate, else the fixed line `NOT_REPAIRS_GATE` with exit 0. test-verify runs `run-dir` first on every route: `NOT_REPAIRS_GATE` means log only, FAIL is `result: FAILED` with `coverage: complete`, PASS is `DONE`; a run dir means the Repairs epilogue as today with `result: DONE`. The "whatever the verdict" sentence is deleted. Existing `LOG_RESULT_FAILED` blocking and `recordSuperseded` (a later clean rerun) carry the rest. Rejected: FAILED on every route (changes the repair loop's refusal and skips gate checks), a Markdown verdict parser (second authority), `repairs_with` on this one phase (leaves others open), findings.json on every route (second record), A's earlier `ROUTE_KINDS` agreement test plus `_template.md` edit (keeps the capability table as authority and changes the template's workflow).

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1, Q3-Q5 (owned by pruned-child-terminal, worker-identity-replace, unrun-checkpoint-skip, analytics-record-update). `_template.md` is not edited.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criterion 1 is proven by the adapter's own tests calling `run-dir` over temporary blueprint and handoff fixtures (hand-written inputs allowed). Criteria 2 and 3 run the real hooks and `advance-phase.ts` in the existing sandbox harness over hand-written logs and repairs envelopes, the way the current skill-completion and advance-phase tests do; the writer is a model, so its output is a fixture log, and criterion 4 is the writer-checker rule: the instructions state the same rule `readLogFacts` and `skill-completion.ts` enforce. Criterion 1 carries the red-first proof: its test fails before the change. Criteria 2 and 3 prove the existing consumers this decision relies on and may pass before the change. A deliberate break (run-dir keyed on the route table again) must turn criterion 1 red. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/skills/_shared/scripts/gate-repairs.ts` (`run-dir` command; `ROUTE_KINDS` stays the finding-kind table and keeps its `unknown route` failure in `write-findings`/`emit`), `.claude/skills/test-verify/SKILL.md` (Step 4 and the Repairs epilogue), their tests.

- Effective phase lookup: `parseEffectivePhases` / the `phase-actor.ts` reader `advance-phase.ts` uses, never a Markdown re-parse. Open for the plan: how `run-dir` obtains the selected extensions and blueprint for the handoff's walk, and its refusal when the phase cannot be resolved (a loud error naming the handoff, never `NOT_REPAIRS_GATE`).
- Other callers of `run-dir`: `.claude/workflow/orchestrator/parallel.md` direct-dispatch repair lane calls it on `repairs_with` gates only, so its output is unchanged there. Open for the plan: any test or script that calls `run-dir` for a non-repair phase.
- Consumers relied on, unchanged: `readLogFacts` (FAILED with complete coverage is valid), `skill-completion.ts` (`LOG_RESULT_FAILED` records failure evidence and skips progression), `posttool-core.ts` (auto-advance for non-`repairs_with` phases), `advance-phase.ts` `recordSuperseded` and `checkGateRule`.
- Held disagreement (B leaf review F2): B asks for a recorded real model run of the changed instructions, replayed through the real consumers, under a covering grant. A declined under autopilot: the change is an instruction rule the writer-checker line covers, a paid model launch needs an operator grant the chart would wait on, and the prior chart's leaves used the same rule. The implementer adds no model recording.

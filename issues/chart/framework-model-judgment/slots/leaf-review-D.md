# Leaf review, slot D: judgment-unit-close

Read as implementer: ISSUE.md, brief.md, design.md, readiness.yaml, state.yaml, shape.md "## Taken". All evidence dated 2026-11-17. ISSUE.md, readiness.yaml, state.yaml: none.

R1. Criterion 1 puts the choice and reason in the unit's declared output only. That cannot be done for units whose declared output is a product file.
- brief.md:5 and brief.md:13 say "writes its declared output with the choice and a non-blank reason". shape.md Taken F1 says "an artifact the unit or phase already writes".
- Batch units exist whose one declared output is an Astro page or an HTML file (skill descriptions of `dev-assemble-batch` and `design-variant-batch`). A reason cannot sit in those.
- Change: split the two facts. To close, the unit reports `done` and writes its declared output. The choice and reason go in an artifact the unit already writes: the declared output when its format holds them, else the log body outside the `findings` key.
R2. The fixture in criterion 2 cannot settle criterion 3, and shape F1 says it should.
- shape.md F1: the fixture close "also settles Q1 and names which way". brief.md:14 builds a fixture with no `findings`, and brief.md:15 settles Q1 by "the code path read".
- The leftover problem is opened by `recordLeftoverProblems` in the completion hook (`.claude/hooks/posttool/skill-completion.ts:548,564-571`), not by `evaluateAttempt`. A fixture that runs only the evaluator and `advance-phase.ts` never creates it, and would show "no stop" falsely.
- Change: criterion 2 adds one `done` unit with non-empty `findings` in a dispatch with no failed unit, run through the completion path, and records whether close advances with no acceptance.
R3. Criterion 3 reads code only. The operator question can come from text.
- `.claude/workflow/orchestrator/residue-triage.md:5` tells the orchestrator to read it "when: a step ends with problems (worker leftovers, ...)", and its line 23 makes each problem an operator answer. A leftover that code skips at close can still be put to the operator by an orchestrator that follows this text.
- design.md:26 excludes residue-triage from change, which is fine, but brief.md:15 should name it as a path to read.
- Change: criterion 3 says "with the code path and `residue-triage.md` read".
R4. Criterion 1 fixes the location before the plan has looked.
- brief.md:13 says "in the passage that names the three signals". Three passages name them (`parallel.md:83`, `:96`, `:122`, subagent read), and design.md:18 picks the Finalize bullet "and, if needed, step 8".
- The readers are phase designers. The batch authoring order sits elsewhere (`parallel.md:311-320`, subagent read).
- Change: criterion 1 says "parallel.md tells a phase designer ...". design.md keeps its suggested spot as a default, with placement open for the plan.
R5. The design does not tell the implementer that verify is already red.
- shape.md F4: "Merges stay on known-red until then", and the pin at `skills-typecheck-switch.test.ts:68-71` "stays out of F1".
- design.md:25-29 excludes a LESSONS.md edit but never names that test or the red state. An implementer who meets the red case may repair it.
- Change: add one exclusion line naming `.claude/hooks/tests/skills-typecheck-switch.test.ts` as known-red under #640, not to be edited here.

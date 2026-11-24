# Brief: handoff-inputs-checked

## What

A handoff whose input still holds `<filled-by-orchestrator...>` is refused before dispatch, naming the input. The planner no longer writes that placeholder.

- `.claude/hooks/validation/validate-handoff-schema.ts`: one anchored whole-value entry matching `<filled-by-orchestrator...>` joins `NO_FILL_VALUE_PATTERNS`. The no-fill check runs over every `inputs` value and array item, including keys the skill manifest does not declare and skills with no `inputs` manifest. `objective` and `outputs` are not scanned.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` ("Phase Plan Shape", "Design Request Walk" YAML) and `kit/quickref.md`: delete every `<filled-by-orchestrator...>` value and the `"<operator direction>"`-style template values. The plan holds planner-known inputs only. Test-verify and audit inputs are filled by `mini-blueprint-plan.md` "Verify-Phase Handoffs", which gains one rule: for `test-audit-design-impeccable`, `inputs.phase_handoff_path` is the path to the phase handoff being audited.

## Why

The write-review-copy round 2 handoff carried `"unit_ids": "<filled-by-orchestrator: units copy-fixes changed>"`. The skill ran on it and widened a review to every page (Tamdoma/tamdoma-framework#820). The no-fill check runs only over the manifest inputs `manifestInputsToValidate` picks, and returns early for skills with no `inputs` manifest, so the token reached the skill. It comes from a planner convention that nothing fills or reads.

## Done-criteria

1. Seed decision #820 "Fix this in the framework, not only on this site": the validator refuses a committed copy of Buffalo handoff `a4534fc4` (client review text cut from `objective`), naming `unit_ids`. It also refuses the token as an array item of `unit_ids`, in an optional string input (`writer_brief_section`), in an input key the manifest does not declare, and in an input of a skill with no `inputs` manifest, each naming the input.
2. A value that contains `<` but is not a whole placeholder passes (`<pest> exterminator` in a string input), and an `objective` holding `<filled-by-orchestrator>` text passes.
3. The validator, run on main and on the branch over every committed handoff JSON under `.claude/hooks/tests/fixtures` and `.claude/workflow/scripts/recordings`, refuses no file on the branch that main admits, except the new proof fixtures. The implementation report records the run.
4. "Verify-Phase Handoffs" names the `phase_handoff_path` rule for `test-audit-design-impeccable`, so every required input of the five "Design Request Walk" phases is either in the plan or has a fill rule.
5. No file under `.claude/` holds `filled-by-orchestrator` outside the validator's pattern and its proof fixtures, and the YAML blocks of "Phase Plan Shape", "Design Request Walk" and `kit/quickref.md` hold no angle-bracket template value.

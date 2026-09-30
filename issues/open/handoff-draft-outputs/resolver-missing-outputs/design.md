# Design: resolver-missing-outputs

## Binding decisions, verbatim

### split (issues/chart/legacy-update-adoption/forks/split.md)
Operator 2026-09-30: "1a". Three charts: update-phase-gate (#106), legacy-update-adoption (#107), handoff-draft-outputs (#108). Reason: the two single-decision issues hand off without waiting on #107. Foreclosed: one chart with three issues.

### missing-outputs (issues/chart/handoff-draft-outputs/forks/missing-outputs.md)
Operator 2026-09-30: "1a 2a 3a".
- Q1 1a: one exported output-requirement function in `validate-handoff-schema.ts`, consumed by `validateHandoffOutputs` and the resolver. Required keys: `outputs.log_path` always; `outputs.deliverable_dir` unless registry output-type is `log`, and also when `work.items` is non-empty. One missing_fields entry per absent key (dotted key, source `handoff_contract`, `verification_required: false`); empty value counts as missing; missing outputs alone give MISSING, AMBIGUOUS keeps precedence. Validator acceptance and diagnostics unchanged. Reason: one rule source removes resolver/validator drift. Foreclosed: 1b copied rule in the resolver; deriving paths from skill prefix; relaxing the validator; adding a blueprint phase outputs field.
- Q2 2a: one `provide_output` next step per missing key, telling the orchestrator to supply the destination via existing handoff or overlay per invoke-contract Step 5 and ask the user only when no authorized destination exists; no candidates, no producer skill; documented in `handoff-drafting.md`. Foreclosed: 2b ask_user for every missing output.
- Q3 3a: replace `outputs.deliverable_path` in `input-resolution.md:204` with a directory-valued `outputs.deliverable_dir`, plus the next-step note in `handoff-drafting.md`. Foreclosed: 3b separate intake; other doc cleanup.

### Carried locks
- `.claude/workflow/orchestrator/handoff-drafting.md:84`: "Mark missing unless the path came from existing handoff, overlay, or explicit phase contract."
- `issues/closed/skill-lane-rebuild/chart/forks/handoff-outputs.md` (Taken 2026-09-12): keep `outputs.deliverable_dir` and `log_path` only; output posture from the skill's `output-type`.

### Excluded binding decisions
Charts update-phase-gate and legacy-update-adoption own #106 and #107. Nothing from them applies here.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- No auth, secrets or user-visible browser flow. The end-to-end check is a real CLI invocation of the resolver (criterion 8), with its JSON output recorded in the implementation report.
- Negative and edge tests: empty outputs object, empty-string values, log-only batch, partial overlay, non-existent destination, mixed ambiguous input.
- Writer and checker share one rule: the resolver (writer of the report) and validator (checker) call the same exported requirement function. The parity test keeps its own expected key sets per case, not the function's output.
- Cheapest proof: in-memory draft plus validator calls cover criteria 1-7; one subprocess run covers the CLI entry point.

## Leaf architecture

### Owned surfaces
- `.claude/hooks/validation/validate-handoff-schema.ts`: extract and export the requirement function; `validateHandoffOutputs` and `validateBatchOutputs` keep their current error strings and acceptance.
- `.claude/hooks/infrastructure/handoff-resolver.ts`: after input resolution, compute absent required output keys on `draftHandoff` and push fields and next steps before `resolverReport`.
- `.claude/hooks/types/contracts.ts`: add `handoff_contract` to `ResolverSource`.
- `.claude/hooks/tests/handoff-resolver.test.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts` (only if a direct test of the exported function is added).
- `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md` (the one example and its next-step sentence).
- `.claude/hooks/checksums.json`: entries for changed hook files only, via the exported `generateChecksum`, not a full regeneration.

### Interfaces
- Requirement function: takes the handoff (skill name, `work.items`) and returns the ordered list of required dotted output keys. It reads output-type through `getSkillByName(...)?.outputType`, the lookup the validator uses today.
- A key is absent when `outputs` is missing or the value at that key is missing or an empty string, matching the validator's current falsy check.
- `ResolverField` for a missing output: `{ key: 'outputs.log_path' | 'outputs.deliverable_dir', status: 'MISSING', source: 'handoff_contract', verification_required: false }`.
- `OrchestratorNextStep`: `{ type: 'provide_output', field: <dotted key>, message: <supply via existing handoff or overlay per invoke-contract Step 5; destination need not exist yet; ask the user only if no authorized destination exists> }`.
- Status precedence stays `AMBIGUOUS` > `MISSING` > `RESOLVED` (`handoff-resolver.ts:861-865`).

### Exclusions
- No change to validator acceptance, error text, path-security or output-path policy checks.
- No output path derivation from skill prefix or naming, no directory creation, no filesystem checks for outputs.
- No blueprint phase `outputs` field, no restoration of the retired admin-fetchmerge skill, no updater changes.
- No doc edits beyond the drafting-guide note and the one example.

# Brief: handoff-contract-slim

## What
The handoff schema carries work only. `subroutines` and `libraries` are gone. The orchestrator authors id, blueprint, phase, objective, inputs, verified_inputs and outputs; scope, route and ownership derive from the phase record and the skill. The validator checks a phase's route name exists in the skill's `routes:`. Output parity uses `deliverable_dir` plus `log_path` and each declared file must resolve inside the dir. Posture comes from the skill's `output-type`. The dispatch hook creates declared output directories. Every block names its real rule, is never truncated, and a preflight script prints the full list before dispatch.

## Why
One correct handoff was blocked three times with misleading messages (F16). Two mirror rules on handoff.subroutines contradict each other. Log-only skills were forced to carry a deliverable dir. A subroutine writing two files could not be described. Every phase starts with a manual mkdir.

## Done-criteria
1. `.claude/workflow/handoff-schema.md` and the validator reject a handoff carrying `subroutines` or `libraries` with a named error, and accept one without them. All fixtures under `.claude/hooks/tests/` are updated to the new shape.
2. `validate-handoff-schema.ts` no longer contains the phase-subroutine mirror rules (`handoff-subroutines-without-phase-controller`, `phase-subroutines-not-carried` and the length and order checks). A phase that names a route the skill does not declare is blocked with `phase-route-unknown` listing the skill's route names.
3. `scope` is derived from the phase record; a handoff carrying a `scope` that differs is blocked with `phase-scope-mismatch`, and a missing phase is `phase-not-in-blueprint`. `skill-not-allowed-in-phase` is its own error.
4. Output parity: `deliverable_dir` is accepted when every `outputs_written` candidate of the route's subroutines resolves inside it; file-vs-dir is read from the subroutine's `outputs` type, not from a trailing slash. `handoff_output_mode` and `hasCatalogFreeLogSkillPosture` are deleted; a skill with `output-type: log` needs only `log_path`.
5. pretool-skill creates `outputs.deliverable_dir` and the parent of `log_path` before validation of required paths, and a required path input that the route is about to write is not treated as a missing input.
6. Block messages are emitted in full to the tool result. `.claude/hooks/scripts/validate-handoff.ts <skill> <handoff>` prints every error and exits non-zero on any.
7. Tests cover: each new error name, the removed rules, log-only skills, the two-file subroutine case from F18, and dir creation.
8. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.

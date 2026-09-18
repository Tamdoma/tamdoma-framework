# Brief: impeccable-run-dir

## What
`test-audit-design-impeccable` handoffs declare `outputs.deliverable_dir` as the skill's parent directory `/.spec/workspaces/<workspace>/deliverables/testing/test-audit-design-impeccable/`. At startup the skill runs a skill-owned helper that lists the existing `<phase>-<YYYY-MM-DD>-*` directories there, takes the lowest unused attempt number and reserves `<phase>-<date>-<attempt>/` with an exclusive mkdir, using the top-level `handoff.phase`. It writes `impeccable-audit.json` and `impeccable-audit.md` in that run directory and prints the run directory in its log and DONE footer. A blocked artifact write is a failed delivery: the run ends `VALIDATION_BLOCKED` with the reason, never `VALIDATION_OK` with the JSON embedded in the log. `inputs.run_root` is removed from the contract. The two visual-validation subroutines state the run-directory convention, and any consumer of the audit resolves the run directory recorded by the gate, requires both artifacts there, and halts `MISSING_INPUT` otherwise, never scanning for the newest match.

## Why
No path accepted both by the spec-path lane and the declared-output window, so the audit could not save its artifacts and embedded them in its log; readers then looked for a file by name that did not exist (seed 33). The deliverables lane already accepts these files, and the declared window covers every descendant of `deliverable_dir`, so only the convention and the declaration were missing.

## Done-criteria
1. `test-audit-design-impeccable/SKILL.md` outputs table, `kit/quickref.md` and a canonical handoff example under the skill's `kit/` show the parent `deliverable_dir` and the run directory rule; `run_root` no longer appears in the skill.
2. The allocation helper under the skill's `scripts/` is tested by `bun run test:audit-design-impeccable`: empty parent gives attempt 1; existing attempts 1 and 3 give 2; a precreated directory for the computed attempt is skipped; a failed earlier run's directory counts as used; two concurrent claims get distinct attempts; another phase's directories are ignored.
3. Hook tests: `validate-spec-path.test.ts` accepts both artifact paths under the run directory in workspace and root scope and keeps traversal rejection; `declared-output-window.test.ts` accepts writes to the pair under the declared parent and rejects a sibling skill directory, a missing declaration and a cross-workspace target.
4. Both visual-validation subroutines name the run-directory convention and the resolve-from-record rule with the `MISSING_INPUT` halt; a helper test covers a missing current pair alongside a complete older pair, another phase and another blueprint run.
5. The implementation report records one real-harness gate run writing the pair at the run directory with the log naming it, and one run with the write blocked ending `VALIDATION_BLOCKED` with no JSON in the log body.
6. `bun run hooks:parity`, `hooks:selftest`, `contracts:verify` pass.

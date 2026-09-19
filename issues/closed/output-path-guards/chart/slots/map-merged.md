# Merged map: output-path-guards

Destination (both): declared reports reach the paths their readers consume, and supported Bash mutations get the same path, authorship and schema decision as Write and Edit.

## Forks

### F1 Content-quality report directory (seed 28)
- (both) Keep `report_dir` explicit-when-present and fix the derived default; the defect is `join(...absoluteRoot.split('/'))` dropping the leading empty segment (`content-quality-core.ts:99-106`).
- (B) The same operation repeats in the quarantine resolver at `129-135`; one shared resolver serves success and quarantine. Existing fixtures (`test/run-fixtures.ts:39,233,273`) all pass explicit `report_dir` and never hit the defective branch. `deliverable_dir` is a content input at `55-60`, so changing its precedence would move reports into the writing tree.
- (B, P4) The runner writes through fs directly (`93-95`), so the fix is tested by on-disk destination and the paths recorded in the log, including quarantine. No moving or deleting of stray `home/` trees.
- No open question.

### F2 Bash mutation classifier (seed 31)
- (both) Add in-place editors to the recognized mutation set, handle grouping without losing scope, and resolve relative targets against a tracked working directory.
- (B) Correction to A and to the seed: the `cd … && cat > file` example contains `.spec` in its text, so the early return at `873` is not the bypass; the relative target `not-found.md` normalizes to null at `validate-spec-path.ts:394-405` and `resolveMutationPath:833-836` allows an unresolvable non-spec-looking target. The early return separately bypasses commands whose cwd is already inside the spec tree. Both need coverage. The hook receives only the command string (`pretool-bash-astro-init.ts:154`); the working directory must be supplied at the hook boundary.
- (B) The unresolved backstop requires a recognized mutation (`889-896`), so unfamiliar syntax defeats it; define a supported grammar and fail closed on unresolved guarded mutations. Do not strip parentheses, which loses subshell cwd scope; restore cwd on subshell exit.
- (B) Boundary of the guarantee: the classifier covers a bounded literal shell grammar, not arbitrary programs. Universal prevention of indirect writes is a different mechanism and out of scope.
- (A) Keep a cheap first-line signal for performance; extend it to cover `cd` into the spec tree and a spec-tree cwd.
- Open question for the operator: accept the bounded-grammar guarantee, or require the stronger mechanism (separate chart).

### F3 Impeccable audit artifact placement (seed 33)
- (B) Correction to A and to the seed: JSON is not illegal under the spec tree; the deliverables lane (`validate-spec-path.ts:155`, root twin `267`) accepts any extension or nested path under `deliverables/<category>/<skill>/<name>`. No lane change is needed.
- (B) The declared-output window grants only `log_path` and `outputs.deliverable_dir` (`declared-output-window.ts:22-27`), never `run_root`; the seed's deadlock reasoning is wrong on that point but the empty intersection is real when `deliverable_dir` is absent.
- (both) Place the pair at `deliverables/testing/test-audit-design-impeccable/<run-id>/impeccable-audit.{json,md}`, set `outputs.deliverable_dir` to that run directory, make `inputs.run_root` resolve to the same directory, give the skill and quickref a canonical example, and make the two reader contracts (`design-create-mockup` and `design-create-components` visual-validation) identify the current run rather than any matching basename.
- (B, P5) A blocked pair is a failed delivery, not `VALIDATION_OK` with the JSON embedded in the log.
- (A) The qa-lane run directory option is dropped; the deliverables lane already models this.
- Open question for the operator: who mints the run id (blueprint phase name plus date plus attempt, or the dispatching orchestrator).

## Pitfalls
- (B) Preserve legitimate reads: extend `write-lane-reachability.test.ts:872-950` negatives (sed without -i, quoted examples, read-only spec paths). Existing tests at 825-868 cover interpreter wrappers, not these.
- (B) `declared-output-window.test.ts:299` already asserts directory authority comes only from `outputs.deliverable_dir`; Impeccable tests must reject a different run, a missing declaration and cross-workspace targets.
- (A) The root-scope twin patterns must be tested wherever the workspace-scope ones are.

## Off route
- Seed 32 (fixed by SubagentStop completion). OS sandbox, arbitrary interpreter analysis, new audit rules, QA-tree redesign, cleanup of historical misplaced artifacts. Batch-dispatch-lane owns batch log names.

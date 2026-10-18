# Return U2 — Stale-tuple sensors

Commit: `17cbd4162` on detached HEAD (parent `efad79941`, U1 product code).

## Changed files and reasons

1. `.claude/hooks/validation/validate-phase-sequence.ts` — deleted both silent remap branches in `getCurrentPhaseIndex` (numeric index now returned as saved; the name and active_skill fallbacks and the `-1` path stay), and added the explicit stale-tuple block at the top of `validateResolvedTarget`: when `state.phase` is set, `current_phase_index` is numeric, and `phases[index]?.name !== state.phase` (including out of range), it emits `BLOCK phase-sequence` and returns `[tamdoma][BLOCK][phase-sequence] ... run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase`. This is criterion 7's dispatch sensor; reconcile-on-read is rejected by the design.
2. `.claude/hooks/posttool/posttool-core.ts` — `CheckedProgression`'s `refused` arm gains `staleTuple: boolean`, computed inside `checkedProgression` from `snapshot.phase !== progression.phases[snapshot.currentPhaseIndex]?.name` (both in scope there). `emitCheckedProgression` appends `; run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase` only when that flag is true, so a plain stale completion (dispatched `phase-a` while current is `phase-b`) keeps today's wording.
3. `.claude/hooks/validation/validate-progression-tuple.ts` — header comment and both the refusal reason and the BLOCK emit message now name all three checked writers: `advance-phase.ts`, `enter-blueprint.ts`, `reconcile-phase.ts`.

No test file was edited. No file outside the brief's owned list was touched.

## Tests run

- `akrogon run-check --name u2-seq -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/validate-phase-sequence.test.ts` → `check u2-seq: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-u2-seq-1792264020881-4162883.log` (17 pass, 0 fail; test 14b green, message `Saved phase "development-page-assembly-finalize" does not match current_phase_index 3 ("information-architecture") in blueprint website/local-business-website; run .claude/workflow/scripts/reconcile-phase.ts ...`).
- `akrogon run-check --name u2-progression -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/posttool-progression.test.ts` → `check u2-progression: 0 .../check-u2-progression-1792264022158-4164069.log` (10 pass, 0 fail; stale-tuple emit contains `reconcile-phase`, plain stale completion unchanged).
- `akrogon run-check --name u2-selftest -- bun run hooks:selftest` → `check u2-selftest: 0 .../check-u2-selftest-1792264046787-4164781.log` (3790 pass, 0 fail, 272 files). Covers every other file importing these modules.
- `akrogon run-check --name u2-contracts -- bun run contracts:verify` → `check u2-contracts: 0 .../check-u2-contracts-1792264057604-18532.log` (warnings only, pre-existing fixture noise).
- Direct runs, not through run-check: `bun run hooks:typecheck` (0 errors), `bunx biome lint` on the three changed files (warnings/infos only, pre-existing), plus targeted `bun test` on `hook-syntax`, `parallel-with-phase-flow`, `phase-actor` (69 pass) and `deliverable-notice`, `deliverable-verification`, `verification-gates`, `phase-advance-decisions` (128 pass).

## Known limitations

- The INFO emit line is truncated by `emit` at 260 chars. The stale-tuple pointer sits at character 196 of the line, so it survives; a longer prefix clause pushed it past the cut, which is why the pointer is appended with no extra explanatory clause.
- With `currentPhaseIndex === null` but `phase` set, the refused completion is treated as a stale tuple (no index names the saved phase), so it now carries the pointer. Consistent with reconcile being the repair, but not explicitly stated in the brief.
- Stale-tuple blocking happens only on the `resolved` target path. A handoff that resolves to direct mode or a skill outside the blueprint is still allowed under a stale tuple, matching the brief's scope (dispatch of a blueprint phase is the sensor).

## Unverified criteria

- None. Criterion 7's three sites (dispatch block, completion emit, tuple-guard message) are each covered by a named check above.
- `generate:checksums` does not exist in this repo and no checksum artifact tracks the hook tree, so nothing to regenerate; the lesson's regeneration step has no target here.

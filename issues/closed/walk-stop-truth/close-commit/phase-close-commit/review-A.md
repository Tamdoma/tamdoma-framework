# Review A — phase-close-commit

Base `31ce50938f`, reviewed head `4f2ce15b09` (tree `0c9372dd…`, same as the
verify receipt tree — the last commit is an empty trailer carrier).

## Diff walk

- `hook-state-checkpoint.ts`: `closingSweep` shares `sweeps`/`attributed`
  between `deleteBlueprintPhaseRecords` (now returns normalized declared
  roots) and `collectClosingRoots` (same predicate, nothing removed — used at
  `to === 'completed'` where records stay for the walk receipt). The
  `stageDeletedDispatchFiles` close call is gone; the rewind caller and the
  function body remain. `GateTransitionOutcome` carries `closingRoots` +
  `commitPhaseEnteredAt`; `commitSourcesFor`/`latestCompletedPhaseRecord` are
  captured before the delete inside the callback; `commitPhaseClose` runs in
  `resolveGateTransition` after the state write, after the step commit,
  inside the existing try/warning pattern.
- `posttool-core.ts`: `advanced` carries the fields; commit runs on both the
  lease-owner result path and the `runProgression()` path before
  `emitCheckedProgression`. `index` = `matchedIdx + 1`.
- `advance-phase.ts`: `decide` collects inside `withProgression`, unions the
  `--manifest` `output_dir` via `resolveOutputDir` + `normalizeRepoRelative`
  (absent/non-string adds nothing — D1); `commitFiles` is captured from the
  `records` array materialized at line ~1124, before the delete — no
  read-after-delete. `main()` commits after `commitStepOutputs`, before
  `renderHeldPrint`.
- `step-commit.ts` `commitPhaseClose`: enabled-config gate, duplicate key,
  empty-roots → `nothing-changed`, porcelain scoped by `literal()` roots,
  `isBlocklisted` + dedupe + `normalizeRepoRelative`, `gitStageFiles` +
  `gitCommitOnly`, `tryMarkStepCommitted`, subject
  `phase-close(<step>): <blueprint> (<i>/<t>)`. Never throws; no `held_files`
  writes — criterion 4.
- No `isGitRepo()` call: config gate plus each `runWithLockRetry` git
  failure → `git-failure` (worker reported the helper does not exist; the
  behavior the plan wanted — non-repo does not throw — holds).

## Criteria

1. Close commits changed paths under closing slot's declared roots — three
   sites, all after the write, keyed `phase-close:<bp>:<from>:<enteredAt>`.
2. Deleted-record roots only — `sweeps`/`attributed` shared predicate; at
   `completed` `slotRetention` keeps nothing, so the union covers all
   remaining walk records (design's union-of-swept). P2/T3d pin the
   outside-roots boundary both directions.
3. `commitPhaseClose` reports like `commitStepOutputs` minus `held`.
4. `phase_close` rows: none written anywhere; `grep` shows only the rewind
   `stageDeletedDispatchFiles` caller.
5. Exclusions: `resolveRetryTransfers` untouched, `terminal_snapshot`
   untouched, `held_files` evidence untouched, direct mode untouched (T7).

## Evidence

- `akrogon verify` green receipt `044d27fd-0f3d-4692-8c28-286104178ecc` on
  this tree (cheap: install, own-modules, framework:verify:cheap incl.
  hooks:typecheck).
- `akrogon run-check --name leaf-tests` on the seven touched test files:
  223 pass / 0 fail (`implementation/check-leaf-tests-1795468859880-3849255.log`);
  criterion file 5/5.
- `akrogon run-check --name retry-own`: 13/13
  (`check-retry-own-1795468849239-3846782.log`).

## Docs

Changed behavior = phase-close commit and `held_files` lifetime. The pages
that describe it (`invoke-contract.md`, `blueprint-call.md`,
`residue-triage.md`) still hold: held lines print from the surviving sources
(step-commit holds, residue, rewind) and liveness pruning covers entries the
close commits. No documented behavior changed.

## Tests vs criteria

Every done-criterion has a committed red-then-green test (`phase-close-commit.test.ts`
P1–P5, committed at `cb19de40db` before implementation). The nine
retry-ownership assertion updates cite the sweep-commit semantics the brief
names ("commits every changed, blocklist-filtered path under the roots");
T3d/T7 pin the boundaries the old suite pinned. No test mocks its unit.

## Nits

- N1: `commitPhaseClose` prints `no declared roots` to stderr whenever a
  phase closes having swept no dispatch records (e.g. a phase with only
  gate/manual records). Cosmetic; a quieter guard adds a branch for no
  benefit. Evidence to promote: an operator report that the line misleads.
- N2: `decide` pushes the manifest output dir onto the already-normalized
  `closingRoots` array; correct only because `commitPhaseClose`
  re-normalizes. A future caller trusting pre-normalization could trip.
  Evidence to promote: a second consumer that assumes normalized input.
- N3: `commitKey` at the checkpoint site stringifies a null
  `phaseEnteredAt` as `:null`; still unique per phase+entry since a null
  enteredAt coincides with gate machinery that also guards duplicates.
  Evidence to promote: a real advance with null enteredAt colliding.

## Verdict

ready — no Fixes.

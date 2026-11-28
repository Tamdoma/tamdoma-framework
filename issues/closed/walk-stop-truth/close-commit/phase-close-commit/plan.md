# Plan: phase-close-commit

Direct synthesis (`debate: no`). Sources: `brief.md`, `design.md` (signposts 1a–9a all "a"; step-outcome Q5 picks), live worktree surfaces. No credentials named anywhere (readiness `grants`/`inputs` empty; `env_names: []`); `akrogon status` shows no `Missing:` lines, so no env check applies.

## Path

One shared pure helper collects the swept records' declared roots inside the `withProgression` state callback; one new `step-commit.ts` function commits every changed, blocklist-filtered path under those roots after the state write at all three advance sites. The close-time `stageDeletedDispatchFiles` call and its root/file hold entries are deleted; rewind's call stays. Criterion tests are committed red on `phase-close-commit` (8b5e69473).

## Decisions

- **D1 (root set).** For each dispatch record a phase close sweeps, roots = `record.baseline?.roots ?? outputs.deliverable_dir` (normalized, deduped, blocklist-filtered via `normalizeDeclared`). `baseline.roots` wins because admission captured exactly what `resolveStepOutputs` declared at dispatch start; the `deliverable_dir` fallback covers pre-baseline records. `advance-phase --manifest` unions the manifest `output_dir` resolved by `resolveOutputDir(dirname(manifestAbs), manifest.output_dir)` → `normalizeRepoRelative`. No fallback root: a phase declaring nothing sweeps nothing.
- **D2 (pure collector).** `collectClosingRoots(state, blueprint, phases, nextPhaseName): string[]` in `hook-state-checkpoint.ts`, sharing the extracted `sweeps`/`attributed` predicate with `deleteBlueprintPhaseRecords`. Pure: reads `state.skill_dispatches`, parses handoff files, no git, no mutation. `deleteBlueprintPhaseRecords` changes its returned `string[]` from deleted record keys to swept records' declared roots (its current return has exactly one ignored use: callers discard it). For `to === 'completed'` — where the delete stays skipped so `buildWalkReceipt` keeps evidence — each site calls `collectClosingRoots` directly.
- **D3 (commit funnel).** `commitPhaseClose(args: {blueprint, step, index, total, roots, commitKey}): StepCommitResult` in `step-commit.ts`, beside `commitStepOutputs`. Guard order mirrors it: `loadGitConfig().enabled` → `isGitRepo()` (false → `nothing-changed`; non-git harnesses keep working, same gate `captureStepBaseline` uses) → duplicate `commitKey` → empty roots → `nothing-changed` + stderr line. Enumeration: `gitStatusPorcelain` scoped by `literal()` pathspecs per root; paths normalized, deduped, `isBlocklisted`-filtered; `gitAdd` then `gitCommitOnly`. Never throws; `git-failure` warns on stderr and stages nothing (the deleted root-hold mechanism is not re-added; a failed close leaves files visibly uncommitted).
- **D4 (commit key and subject).** Key: `phase-close:<blueprint>:<from>:<phaseEnteredAt>` — a namespace distinct from `phase:` step keys so a close retry never reads as a step-commit duplicate and vice versa. Subject: `phase-close(<step>): <blueprint> [<index>/<total>]`, with `index`/`total` carried beside the existing `commitIndex`/`commitTotal` at each site (posttool derives index from `progression.matchedIdx + 1`, total from `progression.phases.length`).
- **D5 (three call sites, after the write).** `closingRoots: string[]` rides the advanced variant of each result shape — `CheckedProgression` (posttool), `GateTransitionOutcome` (checkpoint), `AdvanceDecision` (advance-phase). Commits run only after `withProgression` returns: posttool inside `processBlueprintProgression` before `emitCheckedProgression`; checkpoint inside `resolveGateTransition` after the existing `commitStepOutputs` block; advance-phase in `main()` after `commitStepOutputs` and before `renderHeldPrint`. `decide` only collects roots inside the callback — git inside the state lock is refused (R1).
- **D6 (deleted mechanism).** `stageDeletedDispatchFiles` loses its phase-close caller (line ~1024, reason `'commit pending at phase close'`, key `dispatch:<key>:<opened_at>`) — both the root hold for `unproven.roots` and the file-kind evidence entries for `sources.files`. The `rewindChecked` caller (~1556, `'commit pending at rewind'`) and the function body stay. `resolveRetryTransfers`, `terminal_snapshot`, `held_files` itself: untouched.
- **D7 (manifest `output_dir` resolution).** `decide` loads the manifest once more beside `checkManifestRule` (cheap YAML read) only when `args.manifest !== null` and `advancement.status === 'advanced'`; absent or non-string `output_dir` contributes no root (`resolveOutputDir` semantics: `''`/absent → envelope dir is NOT treated as a root — only a declared `output_dir` counts; a `''`/absent value adds nothing).
- **D8 (open question — foundation-init).** Answered against the shipped fixture: `test-satellite-network-blueprint.ts`'s `draftV2Handoff` for `foundation-init` declares only `outputs.log_path` — no `deliverable_dir`, no `work.items`. Production matches (log-only handoff). So `foundation-init` sweeps nothing today; if its handoff later declares a root, the sweep covers it. Criterion 1's system phase is a fixture phase declaring its root through `outputs.deliverable_dir`, exactly as the design's answer prescribes.
- **D9 (open question — who lists changed paths).** `commitPhaseClose`, not `commitStepOutputs`: the frozen-list funnel's candidacy semantics (proven files vs unproven-root holds) are the opposite of a root sweep and stay untouched. Blocklist: the same `isBlocklisted` + `normalizeDeclared` the baseline/commit paths share. Key/index/total per D4.

## Read-first

- `.claude/hooks/infrastructure/step-baseline.ts` — `resolveStepOutputs` (items paths else `deliverable_dir`, normalized + blocklist-filtered), `commitSourcesFor`, `normalizeDeclared`, `isBlocklisted`, `literal`, `isUnderRoots`
- `.claude/hooks/infrastructure/step-commit.ts` — `commitStepOutputs` funnel (guard order, `recordHeldFiles`, `markStepCommits`, failure shape, never-throws contract)
- `.claude/hooks/infrastructure/git-ops.ts` — `gitStatusPorcelain`, `gitAdd`, `gitCommitOnly` (`git commit --only -m <msg> -- <paths>`), `isGitRepo`, `literal`
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `stageDeletedDispatchFiles` (~971), `deleteBlueprintPhaseRecords` (~1003, already returns `string[]` of deleted keys — return becomes swept roots), rewind call (~1556), `resolveGateTransition` (~576–680), `advanceFromChecked` (~1127), `enterBlueprintChecked`/`buildWalkReceipt` (~1165)
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` (~390–513), `CheckedProgression` type (~372), `processBlueprintProgression` (~560)
- `.claude/workflow/scripts/advance-phase.ts` — `decide` (~1100–1230; delete at ~1198; advanced return ~1219), `main` commit block (~1246), `checkManifestRule` (690), `resolveRepoPathField`, `OutcomesApi` type (~84, gains `resolveOutputDir`)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `resolveOutputDir` (~121)
- `.claude/hooks/posttool/skill-completion.ts` — `finalizeDispatchRecord` (~834), `recordDispatchFailure` call (~602)
- Tests: `step-commit-baseline.test.ts` (harness; C2, C3a–c, C2b need assertion updates), `held-files.test.ts` (two C2 sweep tests), `phase-advance-decisions.test.ts` (`runDecide`, `seedRecord`, C2 sweep test), `step-commit-retry-ownership.test.ts` (T1–T9 blocked→retry, unchanged), `hook-state-rewind.test.ts` (unchanged)
- `learnings/LESSONS.md` — async-expect inflation on browser-heavy promises (asserts here are synchronous; not needed); `publishRelease` reads `refs/heads/main` (fixture publishing not needed here)

## Needed interfaces

- `collectClosingRoots(state: HookStateData, blueprint: string, phases: ParsedPhase[], nextPhaseName: string): string[]` — exported from `hook-state-checkpoint.ts`, re-exported through `hook-state.ts`.
- `deleteBlueprintPhaseRecords(state, blueprint, phases, nextPhaseName): string[]` — same parameters; returned array means swept records' declared roots instead of deleted keys.
- `commitPhaseClose(args: {blueprint: string; step: string; index: number; total: number; roots: string[]; commitKey: string}): StepCommitResult` — exported from `step-commit.ts`.
- Result-shape additions: `closingRoots: string[]` on `CheckedProgression`'s advanced variant, `GateTransitionOutcome`, `AdvanceDecision`'s advanced variant.
- `OutcomesApi.resolveOutputDir(envelopeDir: string, outputDir: unknown): string` added to the local type in `advance-phase.ts`.

## Acceptance criteria

1. A halted attempt + new-id retry on an `actor: system` phase declaring `outputs.deliverable_dir`, with an undeclared side file under the root, ends with the root clean in `git status` and no `kind: 'root'` entry in `held_files`.
2. No close commits a path outside the closing slot's declared roots.
3. An advance to `completed` commits the last slot's roots and `enterBlueprintChecked` still builds the walk receipt from the kept records.
4. A phase close writes no hold entries; rewind holds and direct-mode retry transfers are unchanged (existing suites stand).
5. All three advance sites commit; manifest closes add `output_dir` to the root set.
6. `bun run hooks:typecheck` and the touched test files pass.

## Criterion proofs

| Criterion | Proof (observation, boundary, command, size, rerun trigger) |
|---|---|
| 1 | **P1** in `.claude/hooks/tests/phase-close-commit.test.ts` — real admission → `status: failed` completion → new-id retry → `completeDispatch` auto-advance (posttool site) and `resolveCheckpointGate` approval (checkpoint site). Observes `git status --porcelain` under `out-sys`/`out-gate`, `git show HEAD:` bytes, `held_files` kind-root entries, `state.md` phase. Command: `akrogon run-check --name <label> -- bun test --isolate --timeout=30000 -t "P1" ./.claude/hooks/tests/phase-close-commit.test.ts`. Size: seconds. Rerun trigger: any diff to `hook-state-checkpoint.ts`, `posttool-core.ts`, `step-commit.ts`, `step-baseline.ts`. Red pre-change: `declared root clean` — `?? out-sys/real.txt` + `?? out-sys/side.txt` (check `plan-red` log 1795467252406). |
| 1 (advance-phase site) | **P5** — spawned `advance-phase --manifest` against a seeded parallelizable phase; `late.md` written post-completion under `output_dir` must commit. Same command with `-t "P5"`. Red pre-change: `?? out-par/late.md` (same log). |
| 2 | **P2** — same walk shape; `outside-p2/mine.txt` must remain `??`. Command with `-t "P2"`. Red pre-change by violation simulation: temporary `git add -A && git commit` inside `processBlueprintProgression`'s lease-owner advanced branch made `outside path still uncommitted` fail with `Received: ""` (check `plan-red-t2` log 1795467291538); the edit is discarded (verified: `git diff` clean before the test commit). Conditions traced: (a) root collection must be exactly swept records' declared roots — `collectClosingRoots` reads `baseline.roots`/`deliverable_dir` per record, never a superset; a wider root would let the sweep reach the outside file → P2's assertion catches it at the same boundary that commits (b) `gitStatusPorcelain` is scoped by `literal()` root pathspecs, so paths outside roots cannot enumerate — a violation is the D3 pathspec code, caught by P2 under the same simulation; (c) rewind path can't reach the close commit — it calls `stageDeletedDispatchFiles` directly, no shared code path with `commitPhaseClose`. |
| 3 | **P3** — auto-advance on the final phase; then `runEnter(NEXT_BLUEPRINT)` through `withLeaseLock(withProgression(enterBlueprintChecked))`. Observes `phase: completed`, clean `out-last`, `skill_dispatches` non-empty pre-entry, `entered.status === 'entered'`, `receiptPath` non-null, receipt `finished: true` with dispatches. Command with `-t "P3"`. Red pre-change: `?? out-last/late.txt` (same log). Condition traced: `completed` skips `deleteBlueprintPhaseRecords` → `collectClosingRoots` must be callable standalone against live records — P3's root-clean assertion is the case; a version that only collected inside the delete would leave `out-last` dirty here. |
| 4 | **P4** — `deleteBlueprintPhaseRecords` invoked inside `mutateHookStateStrict` on a walk with a straggler record; observes returned roots `['out-p4']`, `held_files` empty, swept record deleted, kept-slot record surviving. Command with `-t "P4"`. Red pre-change: return was `[".spec/orchestrator/handoffs/pcc-p4s-11.json"]` (deleted keys) and `held_files` gained entries (same log). Rewind holds: `hook-state-rewind.test.ts` unmodified — `stageDeletedDispatchFiles` keeps its rewind caller. Retry transfer: `step-commit-retry-ownership.test.ts` T1–T9 unmodified. Rerun trigger: any diff to the three close surfaces or `stageDeletedDispatchFiles`. |

Model-choice criteria: none — every criterion is mechanical behavior.

## Checklist — waves

Shared test resource note: every unit verifies against `phase-close-commit.test.ts` plus the touched existing suites; the test files are proof fixtures, not owned paths. Units in one wave still own disjoint product paths and are marked only where a prerequisite is real.

**Wave 1 (one unit — foundation everything else calls):**

- U1 `hook-state-checkpoint.ts` + `step-commit.ts` + `hook-state.ts` re-export: extract sweep predicate → `collectClosingRoots`; `deleteBlueprintPhaseRecords` returns swept roots, drops the close-time `stageDeletedDispatchFiles` call (rewind's stays); add `commitPhaseClose` per D3/D4; `GateTransitionOutcome.closingRoots`; `resolveGateTransition` calls `commitPhaseClose` after `commitStepOutputs`. Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/step-commit.ts`, `.claude/hooks/infrastructure/hook-state.ts`.

**Wave 2 (two units — both need U1 landed):**

- U2 `posttool-core.ts`: `CheckedProgression` advanced variant gains `closingRoots`; `checkedProgression` fills it (delete return / `collectClosingRoots` at `completed`); `processBlueprintProgression` calls `commitPhaseClose` after `withProgression` returns, both lease and non-lease paths. Owns: `.claude/hooks/posttool/posttool-core.ts`.
- U3 `advance-phase.ts`: `AdvanceDecision` gains `closingRoots`; `decide` unions delete return/`collectClosingRoots` + manifest `output_dir` (D7); `OutcomesApi` gains `resolveOutputDir`; `main()` commits after `commitStepOutputs`, before `renderHeldPrint`. Owns: `.claude/workflow/scripts/advance-phase.ts`.

**Wave 3 (one unit — needs U1–U3 landed; the only file churn left):**

- U4 repair existing tests pinning the deleted mechanism: `step-commit-baseline.test.ts` (C2 ~296 — `out-c2/new.txt` evidence-hold line and the `pre.txt`/`stale.txt` assertions flip to committed-at-close; C3a ~395–418, C3c ~500 — drifted `f.txt`/`late.txt` now commit; C3b ~340 — `extra.md`/`late.md` now commit; C2b ~700 — drop close-evidence assertions, keep record deletion), `held-files.test.ts` (C2 sweep ~378 — assert returned roots + no new `held_files` entries; C2 auto-advance ~407 — `out-hold/pre.txt` committed), `phase-advance-decisions.test.ts` (C2 ~3953 — assert `closingRoots` on the decision, `held_files` empty; give one seeded record a `deliverable_dir`). Owns: those three test files.

Waves: U1 | U2+U3 | U4. Not serial-solo: wave 2 holds two units.

Docs checklist: `.claude/workflow/orchestrator/invoke-contract.md` — verified accurate as-is (`held:` lines still print from surviving sources; liveness pruning already removes entries the close commits). No other agent or human doc names the deleted mechanism (`grep` over `docs/`, `.claude/workflow/`, `.claude/guides/`). No doc changed.

## Verification

- `bun run hooks:typecheck`
- `akrogon run-check --name <label> -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/phase-close-commit.test.ts ./.claude/hooks/tests/step-commit-baseline.test.ts ./.claude/hooks/tests/held-files.test.ts ./.claude/hooks/tests/step-commit-retry-ownership.test.ts` plus `phase-advance-decisions.test.ts` and `hook-state-rewind.test.ts`
- `checks.cheap` (the repo's configured cheap check, run through `akrogon run-check --name 'cheap' -- ...` as `akrogon.yaml` spells it)

## Risk register

- R1 (git inside the state lock): `decide`/`checkedProgression`/`resolveGateTransition` run inside `withProgression`; all three commits happen after return (D5). `collectClosingRoots` stays pure.
- R2 (root source drift): `baseline.roots` vs `resolveStepOutputs` divergence — baseline wins; pre-baseline records fall back to `deliverable_dir`.
- R3 (stragglers): a record from an earlier swept phase contributes its root (deleted-record predicate = collected-roots predicate). Widens the sweep beyond the strictly closing slot only for stale state; consistent with evidence-over-truth and harmless — the record dies anyway.
- R4 (git failure at close): warn + uncommitted files, no hold staged (design's removal stands). Operator sees the `[step-commit]`/`[phase-close]` stderr warning; same recovery story minus the hold listing.
- R5 (halted-attempt record blocks the retry's own step commit): observed in the P1 red — the lingering un-frozen record holds the retry's commit candidacy, so the close sweep is the only outflow. Confirms the leaf's premise; no extra mechanism needed.

## Implementation notes

(none yet — reserved for means replacements under the locked-decision rule)

- 2026-11-23: Brief criterion 4 requires a positive same-handoff direct-mode retry proof. Run the added case in the existing isolated `step-commit-retry-ownership.test.ts` suite and check the predecessor's unchanged bytes in Git HEAD after the retry.
- 2026-11-23: Brief criterion 2 and design Q5 require a close with no declared directory to sweep nothing. In the existing R8 checkpoint case, change the exact work item after step completion and check that approval leaves the edit uncommitted.

## Open questions

None outstanding: both `Open for the plan:` items resolved as D8 and D9.

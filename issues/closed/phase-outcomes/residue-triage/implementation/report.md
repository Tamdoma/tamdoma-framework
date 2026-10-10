# Implementation report: residue-triage (slot A)

Base: `af72f4f4e746dfa52c9b81c1da2358737ad86911`
Head: `8100a036a8440c4a63a05262388a19effd5e1ecd`
Mode: inline fallback. Config says `implement: subagents`, but all three
spawned workers ended with zero tool calls claiming no tool access
(transcripts below). After one diagnostic probe, A implemented all seven
plan units directly in the lane in wave order (U1+U2, U3+U4+U5, U6+U7),
running the changed-tests command as each unit landed.
Worker transcripts (all `outerToolCount: 0, nestedToolCount: 0`):
- `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-residue-triage-u1--/2026-10-08T15-24-27-311Z_01a11c1d-a52f-73f7-9399-2dbcd96d2728.jsonl`
- `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-residue-triage-u2--/2026-10-08T15-24-27-344Z_01a11c1d-a550-73f7-9399-2dbf20a14747.jsonl`
- probe: `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-residue-triage-u2--/2026-10-08T15-25-11-437Z_01a11c1e-518d-73f7-9399-2dc042438657.jsonl`
Worker worktrees were removed unused. Sub-briefs written before the
fallback stay at `implementation/brief-1.md` … `brief-7.md` as the unit
record; A followed them with the deviations noted below.

## Changed files and reasons

- `.claude/hooks/infrastructure/residue-triage.ts` (new, U1/U4/U5): triage
  record, recommend (harmless only with cited evidence + uncertainty),
  recordAnswer/applyAnswerToState, residueDisposition with freshness,
  recordHardBreak, problem-id mappings, clearLogLeftovers.
- `.claude/hooks/infrastructure/hook-state-core.ts` (U1/U4): FindingGate,
  HardBreakFact, TriageProblem, ResidueAcceptance, GateRun shapes;
  per-finding map + triage/acceptance/fact/run keys; legacy singleton
  migration on read; idempotent fact writer; id helpers.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (U1/U3/U4):
  per-finding writers with singleton-compatible readers, hardBreak flag on
  recordDispatchFailure, execution/effort fact writes, clearGateFindings
  (pass rerun clears problems beside findings), clearEffortFailure
  (verified clear drops the problem), recordGateRun.
- `.claude/hooks/infrastructure/hook-state.ts` (U1/U3/U4): facade exports.
- `.claude/hooks/posttool/skill-completion.ts` (U3/U4): keep-all runner, no
  truncation, per-finding records + checker problems, delivery fact,
  leftover recording with clean-log clearing, run records, failure
  classification (gates/residue/halt never execution facts).
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`
  (U4): per-finding admission through the disposition.
- `.claude/hooks/infrastructure/enforcement/rules/pending-halt.ts` (U4):
  halt consults the disposition; live halts keep blocking.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (U6):
  contract-input fact on every refuse path; verdicts unchanged.
- `.claude/workflow/scripts/advance-phase.ts` (U4): disposition in pending
  refusals; triage backstop after manifest/gate rules with
  supersede-aware staleness and required-gate coverage.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (U4): reconcileBlocked
  gate before progression applies; import-safe main guard.
- `.claude/workflow/scripts/record-residue-acceptance.ts` (new, U5):
  answers file to single-mutation record-plus-transition; JSON summary.
- `.claude/workflow/orchestrator/residue-triage.md` (new, U2) + trigger row
  in `orchestrator.md` + pointer in `verification.md`: triage runbook.
- `.claude/workflow/orchestrator/startup.md`,
  `.claude/workflow/orchestrator/parallel.md`: per-finding field name and
  triage close conditions (stale-doc repair).
- `.claude/workflow/scripts/run-residue-triage-proof.ts` (new),
  `check-residue-triage-proof.test.ts` (new),
  `lib/residue-triage-replay.ts` (new), fixture skill
  `test-triage-reporter`, committed recording (U7).
- Tests: `residue-triage`, `residue-gate-runner`,
  `residue-disposition-branches`, `residue-hard-break` (new);
  `check-residue-acceptance.test.ts` (new); spine stages 5-6
  (stand-ins deleted); `effort-failures`, `phase-advance-replays`,
  `dispatch-outcome` (criterion-cited message/shape updates).
- `.claude/hooks/checksums.json`: surgical entry updates per unit.

Deviations from briefs (all recorded here, none widen scope):
- D4 correction (plan note 7): binding-skipped gates record no problem
  (not applicable); unknown covers runner-error and close coverage only.
  The brief text would deadlock closes.
- CLI uses one `mutateHookStateStrict` without `withLeaseLock`
  (reconcile precedent; no phase-tuple write).
- `recordDispatchFailure` keeps a `hardBreak = true` default flag so the
  knowing boundary classifies; failure classes that are triage pass false.

## Commands run with results

- `bun test ./claude/hooks/tests/residue-triage.test.ts`: 8 pass (C1, C6).
- `bun test ./claude/workflow/scripts/check-residue-acceptance.test.ts`:
  7 pass (C2).
- `bun test ./claude/hooks/tests/residue-gate-runner.test.ts`: 7 pass
  (C3, C5); fail-before on stashed base runner: 4 fail (second failure
  lost, truncation, singleton resolve, missing facts).
- `bun test ./claude/hooks/tests/residue-disposition-branches.test.ts`:
  11 pass (C3, C7, C8).
- `bun test ./claude/hooks/tests/residue-hard-break.test.ts`: 4 pass (C4).
- `bun test ./claude/workflow/scripts/check-residue-triage-proof.test.ts`:
  6 pass on synthetic fixtures and 6 pass on the committed recording (C9).
- `bun test --isolate ./claude/hooks/tests/unit-outcome-spine.test.ts`:
  21 pass, 2 todo (stages 7-8 stand-ins kept) on synthetic and committed
  fixtures (C10).
- `bun run hooks:typecheck`: clean. `bun run hooks:parity`: 23 pass.
  `bun run contracts:verify`: ok (pre-existing backlink warnings only).
- `bun run hooks:selftest`: 2571 pass, 4 todo, 0 fail across 182 files
  (final rerun; first run had 1 fail, legacy-field assertion in
  dispatch-outcome, repaired with a cited trailer).
- Live recording: `bun .claude/workflow/scripts/run-residue-triage-proof.ts`
  PASS, wall 25s session + ~40s consumer rebuild (~2 min end to end).
  Session 5942ff48, Sonnet 5.5/high child, 6 assistant requests,
  source_revision ab82d8a2d (U7 code HEAD). Recording never hand-patched.
- Deliberate breaks, each red then restored: recommend default flip,
  restored `.slice`, dropped coverage check, dead refused-branch,
  skipped fact call, broken synthetic report.
- Full neighbor sweeps (verification-gates, gate-route-binding x2,
  effort x3, phase-advance-replays, manual-gate-entry, session-lease,
  rule-pipeline, handoff suites): all green, 322 pass in the
  handoff-focused batch.

Artifacts: lane commits f7e7d2c14..8100a036a; proof log
`.pi-command-logs/residue-proof-run.log` (lane worktree, untracked);
selftest logs `.pi-command-logs/residue-selftest*.log`; fixtures
`.claude/hooks/tests/fixtures/residue-triage-proof/triage/`.

In-branch repairs: labeled `continue gateLoop` for the args-loop fail
site; scan-distance and scan-literal fixes in the runner; close split
into signals-first plus triage backstop with supersede-aware staleness
(keeps r2 manifest precedence); three criterion-cited existing-test
updates, all with Test-Change trailers (verified: 4 changed test files,
4 trailers).

Slow-run record: one live run (above); no overlap waves (inline);
restart boundary was the whole driver (idempotent rebuild); blocked
checks: full selftest until fixtures landed.

## Known limitations

- Admission rules cannot see phase_entered_at (not in
  EnforcementContext): re-entry voiding is enforced at close, not at
  admission. Same inputs still yield the same verdict.
- The recorded reporter recommended fix for all three problems,
  including the claimed-harmless leftover; the code recommendation for
  that problem is harmless. Kept as recorded; the brief pins only
  fix-for-unproven.
- Effort-veto clear semantics are unchanged (same-handoff rerun or
  reconcile verify); cross-handoff retries never cleared vetoes before
  this leaf either.
- Contract-input breaks are reported but do not gate close (a refused
  handoff produced no work); all other live breaks refuse close until
  superseded or genuinely resolved.
- Triage/acceptance/fact state has no age pruning; genuine resolution
  deletes problems, facts persist as evidence.

## Unverified criteria

None. All ten done-criteria prove green above.

## check.fix (2026-10-08, slot A): B-F1, B-F2, B-F6

Input: `Handed to A` list in review-B.md (B repaired A-F1, B-F3, B-F4,
B-F5 in `8100a036a..a39a71fc6`). Only the three handed items repaired;
A's own Nits untouched per protocol.

Before head: `a39a71fc6546f82665b53a648f0c04f68e087146`
After head: `4938ea267` (commits `a78210201` B-F2, `61c59feaa` B-F1,
`4938ea267` B-F6).

- B-F2 (bindings): problems bind unit artifact bytes, lane manifest
  bytes and recording handoff id plus canonical inputs; disposition
  voids on mismatch; gate runs record unit revisions and coverage
  requires them current. Tests: 3 pure recheck, 2 runner bindings, 1
  coverage revision. Fail-before: new tests error on pre-F2 code (no
  bindings API); behavioral equivalent is B's probe (accepted after
  artifact edit) now void.
- B-F1 (predicates): failed records excused when all attributed
  problems are accepted-current (dispatch link, log fallback); manifest
  supersede, gate failure_evidence and new plain-phase close path honor
  it; file-presence untouched. Tests: 3 full CLI lifecycles
  (manifest/plain/gate: real completion, real CLI, real close) added to
  phase-advance-replays with a C3 trailer. Fail-before: all 3 fail on
  stashed predicates. Debug note: an inputs_sha comparison bug (raw
  JSON vs stored hash) was caught by the manifest lifecycle and fixed
  with its test corrected to hash both sides.
- B-F6 (skip unknowns): shared binding match; residue/halt/delivery/
  skill-failure/killed skips record stable unknowns; any gate run
  clears them. Tests: 3 (residue skip, rerun clear, killed run).
  Fail-before: 3 fail on stashed runner, 9 old pass.

Proof after repairs: criterion suites 65 pass (hooks) + 15 (workflow);
consumer sweep 210 pass (replays incl. 3 lifecycles, gates, effort,
dispatch); typecheck/parity/contracts/test/test_changed green;
full selftest 2587 pass, 4 todo, 0 fail across 183 files.
No merge_checks run (merge runs them).

Known limitations carried forward: file-absent manifest coverage never
consults acceptance (sibling rule; rerun path stays open); attempt and
manifest bindings skip missing infra files (mismatch still voids).

## check.fix round 2 (2026-10-08, slot A): B-F2 case 2

Input: `Handed to A` in review-B.md's B-F2 re-check repair (B repaired
the acceptance-rebinding case in `a645a37d4`/`e174b4bee`; B-F1 and B-F6
confirmed repaired).

Before head: `e174b4beee9d637815d2efe8c0d0a5e194c4cd29`
After head: see lane (`fix: bind evaluator scope and published builds`).

- Unit problems pin evaluator scope (manifest path, live request id,
  obligated unit ids) and disposition rechecks the store's live
  currency; missing store/request skips to the direct floor, a dropped
  unit voids.
- Dist-inspecting gates (script args or evidence path using
  `${dist_root}`) bind the published build record identity plus the
  dist tree hash, resolved through the builder's own record reader;
  disposition and close coverage recheck both. Dist hashing is lazy
  (only when a gate uses dist_root) and run records carry the build.
- Recorders use minimal store reads (keys/existence); full currency
  runs only in the disposition recheck. Fixed a short-circuit bug found
  during repair where a missing attempt file skipped later binding
  checks (sub-checks now independent). Removed four debug lines that
  had leaked into the previous commit.
- Tests: dist bind/edit-void, no-dist scoping, evaluator pin/rewrite/
  drop/missing, leftover evaluator scope, evidence-on-dist, build
  coverage incl. rebuild. Fail-before: new tests fail without the code
  (7 fail incl. F6 tests regressed by the same stash, since committed
  F6 files were stashed together); B's probe log shows the defect on
  the old code.

Proof: criterion suites 72 + 15 pass; consumer sweep 210 pass;
typecheck/parity/contracts/test/test_changed green; full selftest
2594 pass, 4 todo, 0 fail across 183 files; checksum suite rerun at
HEAD (12 pass) since checksums landed mid-selftest.

Limitations carried forward: gate-run evaluator scope intentionally
omitted (artifact+build revision decide run validity); disposition
evaluator recheck pays a store read per accepted-problem check (rare
steady-state, transient in triage); non-dist gate inputs beyond unit
artifacts are not bound.

## check.fix merge integration (2026-10-09, slot A): retirement/per-finding merge

Input: B's solo merge attempt cc7194f0 (rebase onto 130dcd5ce) went red
with 9 selftest failures; B fixed 2 (spine import) and handed the
remaining integration repair to A. Started at rebased head 5ade655ab;
failing output treated as the finding. No new scope beyond B's three
integration bullets.

After head: `2c2e7ae71` (single commit; checksums.json no longer exists
on main so no checksum step applies).

- setPendingVerificationGate returns retired|recorded; failGate skips
  triage-problem creation for retired findings (run still fails,
  run record still written).
- select-mockup migration retires each excluded-only finding in the map
  with origin metadata, retains the rest, and drops retired findings'
  checker problems plus moot acceptances (no acceptance/pass recorded).
- Retirement tests assert the finding map (with origin checks) and pass
  entry context to close verdicts; termination/blocking assertions
  unchanged. Added migration-drops-problems and writer-time retirement
  regressions (real completion with retired selection yields a retired
  signal, no triage problem, recorded failure and run).

Proof: focused suites incl. both retirement files green; typecheck,
parity, contracts, test, test_changed green; full selftest 2805 pass,
10 todo, 0 fail across 194 files (was 2794/9-fail at merge attempt).
10 todos are pre-existing stand-ins incl. stage 8.

Open observation (out of handed scope, for next re-check/merge): excluded
leftovers are still recorded (only checker findings consult retirement
at write); residue text carries no origin so per-problem retirement
needs design input from excluded-worker-stop's side.

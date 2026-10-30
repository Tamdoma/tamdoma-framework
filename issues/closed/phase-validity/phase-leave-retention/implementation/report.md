# phase-leave-retention — implementation report (slot A)

Base: `ff57722f3be05ed151c1a18a588079aba23ac9cd` (AKROGON_BASE after two refreshes —
`4561e7959c` → `06df22700d` → `ff57722f3b`). Head: `c3a99a6054`.

Delegated run: 3 workers in wave 1 (disjoint paths), 1 in wave 2. Each worker committed in
its own detached worktree; A cherry-picked serially, ran the resolved tests after each pick,
and removed all worker worktrees. Worker sub-briefs: `implementation/brief-1..4.md`.

## Changed files and reasons

Product code:

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `deleteBlueprintPhaseRecords`
  rewritten to `(state, blueprint, phases, nextPhaseName)`: deletes `skill_dispatches` and
  `attempt_records` by handoff attribution (same-blueprint, blueprint-mode, `phase ∈
  walk − slotRetention(phases, nextPhaseName)`), sweeps `triage_problems`, `residue_acceptances`
  (own phase or deleted problem_id), `hard_breaks`, `effort_failures`,
  `pending_verification_gates` + singular `pending_verification_gate`, `gate_runs` by phase;
  `resolveCheckpointGate` call site updated; `preserveAttemptRecord` no longer called from
  leave paths.
- `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/posttool/posttool-core.ts` —
  leave call sites updated to the new signature (once each, `completed` guard kept).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — new TTL arm inside
  `pruneSkillDispatches` (after the dispatch loop): expired unattributed `attempt_records`
  deleted unless a live `skill_dispatches` record holds the window or a `hard_breaks` fact
  names the dispatch; `blueprintHandoffPhase` widened to `{ handoff_path }` so the
  attribution check is shared.
- `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` — elapsed reads
  `skill_dispatches` first, else latest `attempt_records` by `opened_at`, else null.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `runBatchPhase` gained trailing
  `beforeAdvance?: () => void` invoked before `advanceChecked`; `recordStep` body lifted to
  module-scope `recordDesignStep`/`recordDesignSteps` (exported, exact test-called
  signature); `runDesignPhase` records `prep.design_handoffs` in `beforeAdvance` and the
  post-advance loop is gone. Other `runBatchPhase` callers and the plan/display-copy
  record points unchanged.

Test files (committed red-first in `a24d9b49fc`, repairs in `15dbf99cd8`, `df18a1b094`,
`b4efcd3317`):

- `phase-advance-decisions.test.ts` — `test-adv-sweep` fixture, `seedSweepItems` helpers,
  four `leave:` cases (decide / progression / checkpoint-approve / completed-transition),
  denied-retirement flips, `effortProblemId` import.
- `phase-advance-replays.test.ts` — pass-run attempt assertion flipped to deletion.
- `close-attempt-records.test.ts` — preservation cases rewritten to the delete contract and
  new signature; one stale far-future-tick expectation corrected to a real-time tick.
- `lifecycle-prune.test.ts` — eight `attempt-record TTL arm` cases.
- `record-design-step-timing.test.ts` — new: CLI live/latest-attempt cases plus the caller's
  pre-advance seam over a scratch walk; `handoff_path` seeds corrected to repo-relative.

## Commands run and results

Worker verification (inside worker worktrees, on each unit's files):
- `check u2-lifecycle-prune: 0`, `check u2-typecheck: 0` — lifecycle-prune 15/15, typecheck clean.
- `check u3-timing-tests: 0`, `check u3-typecheck: 0` — 2 named CLI tests, typecheck clean.
- `check u1-typecheck2: 0`, `check u1-replays: 0`, `check u1-decisions-verify2: 0` (on repaired
  copy — see below), `check u1-close-verify: 0` (on repaired copy).
- `check u4-typecheck: 0`; `check u4-timing-test: 1` — worker's own run blocked on the
  test-side handoff_path defect (corrected by A, see below).

Post-pick lane verification:
- `check u2-verify: 0` — lifecycle-prune 15/15 on the lane.
- `check u3-verify: 0` — 2 CLI cases.
- `check u1-verify: 1` → `check u1-verify2: 0` — 126/126 after the expectation correction.
- `check u1-verify3: 0` — phase-advance-replays 41/41.
- `check u4-verify: 0` — full timing file 3/3 incl. pre-advance seam.
- `check final-criteria: 0` — 145/145 across decisions, close-attempt-records,
  lifecycle-prune, record-design-step-timing on the final rebased head.
- `check final-replays: 0` — 87/87 across phase-advance-replays,
  step-commit-retry-ownership, residue-verdicts, satellite-live-replay-batch-phase.
- `akrogon verify` — **green** on `c3a99a6054` (printed `verify leaf c3a99a6054…: green`);
  ran ~13 min (minutes-class command).

## Proof per done-criterion

- C1 (leave deletes all classes at all three sites): `final-criteria` — four `leave:` tests
  in phase-advance-decisions cover decide, posttool progression and checkpoint approval,
  all classes asserted gone, new-slot and non-walk items asserted kept.
- C2 (completed keeps records; receipt produced): same file's `transition to completed`
  test — records survive, `runEnter` writes the receipt naming the final-phase dispatch.
- C3 (TTL arm + guards): `final-criteria` — eight lifecycle-prune cases green.
- C4 (open-phase readers): `final-replays` — step-commit-retry-ownership and
  residue-verdicts green, plus supersession cases inside decisions.
- C5 (live/attempt elapsed + pre-advance seam): `final-criteria` — all three
  record-design-step-timing cases green; post-advance re-run logs `elapsed_ms: null`.

## Test corrections made under the plan.synthesis exception

- `15dbf99cd8` — rebase resolution had dropped the closing `});`+banner before the
  refusal-no-break section (file didn't parse) and one stale 3-arg call remained;
  mechanical fixes cited in `Test-Change:` trailers.
- `df18a1b094` — stale expectation: `preserved_at` is real-time, so a tick at
  `now + TTL + 5000` legitimately deletes the attempt just preserved (U2 arm); tick changed
  to `now`, units assertion kept.
- `b4efcd3317` — seeded `handoff_path` as absolute strings; `resolveRepoPath` resolves only
  repo-relative/`.spec` forms, so `blueprintPhaseRecords` dropped the seed and the checked
  close refused (worker's recorded mismatch evidence). Seeds now `/seo/...` via `repoRel`.

## Worker mismatches absorbed

- W1-U1 returned two committed-test defects (parse break, stale signature) — verified on the
  lane and repaired by A under the expectation-correction exception, not a code change.
- W2-U4 returned one mismatch on `handoff_path` seeding — repaired test-side as above;
  its product change (`beforeAdvance` + `recordDesignSteps`) was verified correct
  independently (elapsed rows logged while phase open, advance succeeded, post-advance null).

## Known limitations

- Completed-walk residue classes (`triage_problems`, acceptances, hard-breaks, gate runs,
  findings, effort failures) persist past `enterBlueprintChecked` re-entry — enter deletes
  dispatch records only (plan D9, excluded surface; outside-hook cleanup remains B-R4
  dissent). Their `attempt_records` fall under the TTL arm once the handoff files are gone.
- Attempts attributed to a different blueprint's walk wait for that walk's sweep (plan D4).
- `deferred_progressions` and other unlisted classes untouched (closed class list, plan D3).
- No docs updated: `AREA.md` files describe surfaces unchanged by this diff (one-line
  statement per plan).

## Unverified criteria

None — all five done-criteria verified on the final head; `akrogon verify` green.

## Refreshes

- Refresh 1: `4561e7959c` → `06df22700d`, head `4561e7959c-era` → `5a8b5ce947`; conflict in
  `phase-advance-decisions.test.ts` resolved keeping both appended blocks (resolution error
  later repaired in `15dbf99cd8`).
- Refresh 2: `06df22700d` → `ff57722f3b`, head `4396e4dde` → `c3a99a6054`; clean rebase,
  all proofs rerun on the new head.

## check.fix round (B's F2 + F3; F1 repaired by B in `c5b2eabf00`)

Reviewed head at handoff: `c3a99a6054` (base `ff57722f3b`). Repaired head:
`93c5b3d38`. Refresh: none needed — branch already on `ff57722f3b` tip.

### Repairs

- F2 (`f4a7a8f36`): the three stale `disposition(...) === 'accepted'`
  assertions in `phase-aware-residue.test.ts` corrected — two now assert the
  problem and acceptance are deleted at close (dispatch/report checks kept);
  the completed-walk case re-seeds the accepted problem and acceptance after
  the walk closes so the unresolved-context guard keeps real legacy residue.
  `check cf-f2: 0` — 13/13.
- F3 (`3f4cdf6959` product, `93c5b3d38` test): `runBatchRecovery`,
  `runBatchPhase` and `runDesignPhase` now pass a trailing optional `seams`
  through to the existing `BatchChunkSeams` injection on `runBatchChunk`.
  The new `runDesignPhase` case drives the real lane end to end over a
  scratch consumer (real `design-prep`, real `runBatchPhase` callback,
  stubbed `launch`/`watchDispatch`/`release`): the design-step row lands
  with non-null elapsed before the phase's `completed` event, and the phase
  reaches `network-build`.
  Deliberate break: deleting `beforeAdvance?.()` makes the case fail (no
  design log written) — `check cf-f3-break: 1`. Green on the repaired head:
  `check cf-f3-green4: 0` — 4/4. Also resets `resetRepoRootCache()` in the
  temp-root fixtures: `repoRoot()` binds the first consumer for the process,
  so a second consumer resolved blueprints against a deleted checkout.

### Proof after repair

- `check cf-f2: 0` — phase-aware-residue 13/13.
- `check cf-f3-green4: 0` — record-design-step-timing 4/4.
- `check cf-hooks-verify: 0` — `bun run hooks:verify` on the repaired head
  (the suite B found red: selftest, typecheck, parity, contracts — all green;
  the two red logs B cited name the three F2 expectations and the F1 fixture
  path, both repaired).
- `akrogon verify` — green on `93c5b3d38` (`verify leaf 93c5b3d38…: green`).
- C1–C4 inputs unchanged by the repairs except `phase-aware-residue` (rerun,
  green); C5's timing file reran after every edit.

### Refreshes

- check.fix refresh: `git fetch` showed the leaf branch already up to date;
  base `ff57722f3b`, head moved `c5b2eabf00` → `93c5b3d38` (B's repair commit
  plus three check.fix commits). Prior reviewed base/head: `ff57722f3b` /
  `c3a99a6054`; handed-off base/head: `ff57722f3b` / `93c5b3d38`.

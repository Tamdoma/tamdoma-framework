# Implementation report: phase-close-obligations

Base: `495ef81382c71efdce5e5c8152909bef77c7bf7b`
Head: `55f0d9ceb`
Mode: inline fallback. Config says `subagents`, but two worker spawns
returned with zero tool calls claiming no filesystem access
(transcripts `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-phase-close-obligations-u1--/2026-10-09T01-30-23-515Z_01a11e48-659b-7260-8bad-b906b32ff36a.jsonl`
and `.../2026-10-09T01-31-30-884Z_01a11e49-6cc4-7260-8bad-b90b2c51814f.jsonl`).
The worker worktree was removed unused and all five plan units were
implemented sequentially in the lane in wave order (U1, U2, U3+U4+U5),
one commit per unit plus two source/test follow-ups. Briefs 1-5 remain
under `implementation/` as the unit record.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-core.ts` (U1): `AttemptRecord`
  type + `attempt_records` field on `HookStateData`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (U1):
  `preserveAttemptRecord` + preserve-before-delete in `pruneSkillDispatches`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (U1):
  preserve-before-delete in `deleteBlueprintPhaseRecords`.
- `.claude/hooks/infrastructure/hook-state.ts` (U1):
  facade exports for `preserveAttemptRecord` + `AttemptRecord`.
- `.claude/hooks/tests/close-attempt-records.test.ts` (U1, new): AC6.
- `.claude/workflow/scripts/advance-phase.ts` (U2 + follow-up):
  evaluator coverage, proof/acceptance record excuse, scoped vetoes,
  active-scope gate rule, evaluator-based supersession, `checkManifestRule`
  export for the spine. Deleted `manifestMissingUnits`.
- `.claude/hooks/tests/phase-close-obligations.test.ts` (U3, new): AC1-AC5,
  AC7 (checkpoint), AC8.
- `.claude/hooks/tests/phase-advance-replays.test.ts` (U3): r2 rewritten,
  fact-log fixtures, two message updates, all citing Taken Q1-1a.
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (U4): stage 8 real,
  stand-in deleted. No committed fixtures (all temp-generated).
- `.claude/workflow/orchestrator/parallel.md` (U5): close/coverage/finalize
  wording.
- `.claude/hooks/tests/residue-disposition-branches.test.ts`,
  `.claude/hooks/tests/session-lease-replay.test.ts` (U3 follow-up):
  sibling expectations encoding the old rule, updated with Taken Q1-1a
  citations. Found by the full selftest, not the plan.

## Criterion proof

- Brief 1 (AC1): `phase-close-obligations.test.ts` "AC1" green; replay r2
  green. Round-2 handoff asserted to carry only u5.
- Brief 2 (AC2): "AC2" green (unconfirmed blocks naming u1, confirmed
  closes, never-proven u2 named).
- Brief 3 (AC3): "AC3" green (refusal names u1-u4).
- Brief 4 (AC4): three "AC4" cases green (HALT/effort name u2,
  unknown-origin stays whole-phase, dispatch failures name u2+u3,
  gate-phase hard break names ga+gb).
- Brief 5 (AC5): "AC5" green (pre-selection envelope refuses with the
  rerun message even with only retired repairs; B-only rerun closes).
- Brief 6 (AC6): `close-attempt-records.test.ts` 4/4 green.
- Brief 7 (AC7): replay restart-1/2/3, checkpoint refusal and cohort trio
  green (54/54 file); "AC7" checkpoint case green.
- Brief 8 (AC8): "AC8" green on lane, red at base (see below).
- Brief 9 (AC9): spine file 26/26 green, stand-in block deleted.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts`:
  4 pass. Red before U1 (0/4), green after.
- `bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts`:
  9 pass.
- `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts`:
  54 pass.
- `bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts`:
  26 pass.
- `bun test --isolate ./.claude/hooks/tests/residue-disposition-branches.test.ts`:
  13 pass. `session-lease-replay.test.ts`: 10 pass.
- `bun run hooks:selftest`: 2954 pass, 5 todo, 0 fail, 202 files,
  wall 1m58s. First full run showed the 2 sibling failures above; green
  after the follow-up.
- `bun run hooks:typecheck`: clean.
- `bun run hooks:parity && bun run contracts:verify`: pass (only the
  pre-existing backlink-portfolio warnings).
- Fail-before (brief 8 bug): new AC8 case copied into a temp worktree at
  `AKROGON_BASE`, run red there (`Expected: 1, Received: 0`), worktree
  removed. Green on lane.
- Deliberate break: `units -> review` mutated to `units ->
  DELIBERATE-BREAK`, AC1 red, restored, green.

## Known limitations

- No cost field exists on dispatch records, so preserved attempt records
  carry dispatch id, units, failure and termination only (plan open
  limitation, unchanged).
- Plain (non-manifest, non-gate) phases keep the old CLI record rule
  (unfinished/failed blocks unless accepted): no unit inventory exists to
  prove against. Unchanged behavior, noted in U2.
- `retired_designs` rows must use the select-mockup JSON writer form;
  unquoted YAML timestamps parse to Date and are dropped by
  `readRetiredSet` (pre-existing reader strictness, hit during
  implementation and seeded around).

## Unverified criteria

None. Every done-criterion has a green proof above.

## check.fix repair (2026-10-09)

Before: `c01543361`. After: `a04ddb863`.
Finding: merge restack red — `residue gate runner > evidence gate on dist
binds the build` failed once in full selftest
(`implementation/merge-787c95d6-restacked-selftest.log`).

Diagnosis: millisecond race in the test's own seeding, no cause in the
leaf's diff (leaf touches neither skill-completion dist binding nor that
file; B's lane commits touch only close rules). The test sampled
`built_at` (build file) before `opened_at` (dispatch seed); when the two
`Date.now()` calls straddle a millisecond boundary,
`resolveGateDistRootUncached`'s `builtAt < openedAt` check refuses the
binding (`verification-gate-evidence-unbound-path`, build undefined).
Loop repro on lane: 4 failures in 25 isolated runs with the identical
signature to the merge failure.

Base rule: full `hooks:selftest` at base `264cc2f5` in a detached
worktree (since removed): exit 0, 2949 pass / 0 fail
(`implementation/checkfix-base-selftest.log`). No red-on-base
comparison established; repaired forward. A lane full selftest during
diagnosis also passed 2967/0
(`implementation/checkfix-lane-selftest-green.log`).

Repair: seed the dispatch first, write `.build-published.json` with
`built_at = opened_at + 1` (one commit, no expectation changed).
Post-fix loop: 30/30 green. Full proofs on `a04ddb863`: parity +
contracts pass; selftest 2967 pass / 5 todo / 0 fail, 205 files, wall
2m54s.

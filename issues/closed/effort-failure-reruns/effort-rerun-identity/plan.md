# Plan: effort-rerun-identity

One rerun identity shared by admission and every verified-evidence clearing path. A pinned mismatch failure blocks every Skill spawn except reruns that match at least one open failure; a verified rerun clears its own dispatch id plus every failure the identity matches.

## Decisions

- D1. Shared pair lives in `hook-state-tracking.ts`, exported through the `hook-state` facade: `effortFailureRerunMatch(failure, skill, phase, handoffPath)` and `clearMatchingEffortFailures(dispatchId, skill, phase, handoffPath)`. It owns `listEffortFailures`/`clearEffortFailure` already; it gains a static import of `getSkillByName` from `skill-registry.ts` plus `normalizeRepoRelative` (already imported). Import direction `hook-state-tracking → skill-registry` is acyclic: `skill-registry` imports only `frontmatter-utils`, `hook-logger`, `paths`, `types`; it never touches `hook-state`. Answers the design's open module question: `hook-state-tracking.ts`.
- D2. Predicate: skill equal case-insensitively; phase equal; path arm only when `getSkillByName(failure.skill).argumentKind === 'handoff'` — then a non-null `failure.handoff_path` requires a non-null rerun path equal under `normalizeRepoRelative`, and a null `failure.handoff_path` matches any rerun path. For `positional`, `null`, or registry-absent skills the path is not compared; the own-id arm of the clear still covers exact identity (design's second open question). `getSkillByName` is called on `failure.skill` lowercase at match time.
- D3. Admission: `verification-gate-failure.ts` replaces `isEffortFailureRerun` with the shared predicate and admits when `entries.some(match)` instead of requiring `entries.every(match)`. The block message still lists every open failure.
- D4. Verified-evidence clear at four sites, `no-model-request` keeps own-id-only clear:
  - `skill-completion.ts` `recordEffortEvidence`: `clearMatchingEffortFailures` and `effortFailureRerunMatch` become the shared imports (behavior for its callers: normalize both paths, path arm keyed on `failure.skill`'s `argumentKind`).
  - `pretool-skill.ts` `reconcileOneInline` record-less verified branch: run the shared clear with `taken.skill`, phase from `parseHandoffFile(taken.ctx.argsPath)?.handoff.phase` defaulting to `'direct-mode'`, and `taken.ctx.argsPath`. `no-model-request` gets no clear (today it gets none).
  - `effort-evidence-reconcile.ts` `reconcilePendingEntry`: verified → shared clear with `entry.skill`, `phaseOf(entry.ctx.argsPath)`, `entry.ctx.argsPath`; `no-model-request` → `clearEffortFailure(dispatchId)` as today.
  - `effort-evidence-reconcile.ts` `main` verified branch: shared clear with `latest.skill`, `phaseOf(latest.handoff_path)`, `latest.handoff_path`; `no-model-request` → own-id as today.
- D5. `recheck-completion.ts` needs no change: `replayDeferred` reaches `completeDispatchResult` with `effortEvidence`, whose `recordEffortEvidence` runs the shared clear; its own-id `clearEffortFailure` stays. Confirmed by reading the file (design's third open question).
- D6. No writer change, no state migration, no slot-rendered identity work, no `no-model-request` matching clear, no gate/checker match-all (design exclusions).
- D7. Stale header comments corrected in place: `effort-evidence-reconcile.ts` docstring says "clears only that dispatch_id's effort_failures entry" — restated for the shared clear; `skill-completion.ts` `clearMatchingEffortFailures` comment updated; rule header's effort-failure paragraph updated to the at-least-one admission. No agent or human doc affected.

## Read-first

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — admission site; `isEffortFailureRerun` is the predicate being replaced.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — shared pair home; `clearEffortFailure` already removes the triage problem and acceptance.
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName`, `argumentKind`, `getSkillEffortPin`.
- `.claude/hooks/posttool/skill-completion.ts` — `recordEffortEvidence`, `clearMatchingEffortFailures`, `effortFailureRerunMatch` (`dispatch.handoff_path` is the completion's rerun path).
- `.claude/hooks/pretool/pretool-skill.ts` `reconcileOneInline` — record-less verified branch (dispatch null or claimed): appends evidence then calls `completeDispatch(null, …)` with no clear.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `reconcilePendingEntry` and `main` deferred branch, each clearing own-id only.
- `.claude/hooks/scripts/recheck-completion.ts` `replayDeferred` — verified drain reaches `recordEffortEvidence`.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `handoffPath` set only for `argumentKind === 'handoff'`; positional spawns always carry null.
- `.claude/hooks/tests/effort-failures.test.ts`, `pretool-skill.test.ts`, `effort-evidence-reconcile.test.ts`, `phase-advance-replays.test.ts` — fixture writers, spawn-and-seed helpers, replay pattern.
- `issues/closed/opus-effort-tiers/effort-dispatch-guard/implementation/repair-3.md` — positional identity precedent this leaf generalizes.

## Needed interfaces

```ts
// hook-state-tracking.ts (exported via hook-state.ts)
function effortFailureRerunMatch(
  failure: EffortFailure, skill: string, phase: string, handoffPath: string | null
): boolean
function clearMatchingEffortFailures(
  dispatchId: string, skill: string, phase: string, handoffPath: string | null
): void  // clears own id + every matching failure, per-entry via clearEffortFailure
```

## Waves

- W1-U1 `hook-state-tracking.ts`, `hook-state.ts` re-export — shared predicate and clear; no callers yet.
- W2-U1 `verification-gate-failure.ts` — admission switch to `some` + shared predicate (needs W1-U1).
- W2-U2 `skill-completion.ts` — clear switches to the shared pair (needs W1-U1). Disjoint path with W2-U1.
- W2-U3 `pretool-skill.ts` — record-less verified shared clear (needs W1-U1). Disjoint path.
- W3-U1 `effort-evidence-reconcile.ts` + recheck confirmation — pending-entry and deferred verified paths on the shared clear, `no-model-request` own-id (needs W1-U1; third of the wave cap, deferred to a second round since W2 already holds 3).

Every wave ends up holding one to three units; W2 is parallelizable across four workers by file.

## Criterion-to-test map

| Criterion | Test file | Case | Red on main? |
|---|---|---|---|
| 1 | `effort-failures.test.ts` | two `test-pa-worker`-style same-skill failures on paths A and B: rerun of A and rerun of B admitted; rerun on path C, other-phase rerun, and `dev-c` spawn each blocked listing both failures | Yes (match-all admission) |
| 2 | `effort-failures.test.ts` | failures on `dev-a` (phase build, path A) and `dev-b` (phase test, path B): rerun of dev-a/B admitted | Yes |
| 3 | `effort-failures.test.ts` | completeDispatch: verified fork rerun under new dispatch id with `handoff_path` spelled `/…` vs failure `…` clears only the path-matched failure; mismatch transcript rerun leaves both | Yes (raw-string path compare) |
| 4 | `effort-failures.test.ts` repointed case + `pretool-skill.test.ts` | positional pinned fixture `test-positional-pinned`: failure storing `--partner acme` args, null-path rerun admitted; seeded `pending_inline_completions` verified record-less reconcile clears the failure | Clear half yes (no clear exists in the record-less branch) |
| 5 | `effort-evidence-reconcile.test.ts` | pending entry verified in record-less branch clears the older same-handoff failure; deferred rebuild verified clears the older same-handoff failure, applies progression | Yes (own-id clear only) |
| 6 | `phase-advance-replays.test.ts` | seeded A+B failures under `p1` (test-adv-pin): real rerun of B admitted, completes verified, `advance --from p1` refuses naming failure A; real rerun of A clears it; advance succeeds | Yes (first admit blocks) |
| 7 | `effort-failures.test.ts` | admission: handoff failure `handoff_path: A` vs same skill/phase spawn with `handoffPath: null` is blocked. Clearing: verified record-less/no-path completion clears own id but not a failure holding path A | Admission red; clearing green on main — proven by deliberate break |

## Criterion proofs

Recorded red on main (pre-change head f963877cc), each through `akrogon run-check`:

- C1, C2, C7-admission — `check c1-c2-c7-admission` (run 02ae1fc5, log `implementation/check-c1-c2-c7-admission-1792574026677-3490036.log`): "rerun of failure a admitted" Expected 0 Received 1; "a rerun of one failure is admitted when a different skill also failed" Expected 0 Received 1; "a rerun carrying no handoff path does not match a failure that recorded one" Expected 1 Received 0.
- C3 — `check c3-c7-clearing` (run e80189bd, log `implementation/check-c3-c7-clearing-1792574029620-3490188.log`): "verified re-run clears only the same-handoff failure under a respelled path" left `sess-effort:tu-spell-old` open. Companion mismatch-rerun and C7-clearing cases passed on main as designed; C4 admission repoint passed on main as designed.
- C4 clear — `check c4-recordless` (run 3021999c, log `implementation/check-c4-recordless-1792574033584-3490413.log`): "positional failure cleared by the verified rerun" — `sess-pos:tu-pos-old` still open after the record-less verified reconcile.
- C5 — `check c5-reconcile` (run 3021999c→run in same pass, log `implementation/check-c5-reconcile-1792574038513-3490677.log`): pending-entry and deferred verified runs each left the older same-handoff failure open (`sess-1:pc-older`, `sess-1:df-older`).
- C6 — `check c6-phase-advance` (run c784e842, log `implementation/check-c6-phase-advance-1792574041275-3490910.log`): `pretool refused test-pa-pinned … [effort-failure]` — rerun of B blocked while A stays open, the #324 admission deadlock.
- C7-clearing sensitivity — `check c7-clearing-break` (run in this pass, log `implementation/check-c7-clearing-break-1792574048933-3491248.log`): with `effortFailureRerunMatch`'s path arm dropped, "a verified rerun carrying no handoff path clears its own failure only" went red (`sess-1:oldpath` wrongly cleared). Break reverted; never committed.

- C1 — `bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts` (admission cases). Observes the rule's `blocks[]` on real seeded state; catches the #324 block-everything defect. Seconds. Rerun trigger: any change to the rule or predicate; replays the test in-process.
- C2 — same file/cases (different-skill admission). Seconds.
- C3 — `bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts` (clear cases). Observes `listEffortFailures()` after real `completeDispatch`. Seconds.
- C4 — `bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts` (admission repoint) + `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` (record-less clear via the spawned pretool hook on a temp root). Minutes. Rerun trigger: pretool hook or hook-state change.
- C5 — `bun test --isolate ./.claude/hooks/tests/effort-evidence-reconcile.test.ts`. Spawned reconcile CLI, real temp hook-state. Minutes.
- C6 — `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` — real spawned pretool/posttool/stop hooks + `advance-phase.ts` CLI. Minutes.
- C7 — same effort-failures runs as C1–C3. The green clearing half is proven sensitive by one deliberate break rerun (see below).

All commands are direct `bun test` invocations of existing runners; the test files and fixtures may be new. No new proof machinery. No live run.

## Test additions (written first, committed before product code)

### `effort-failures.test.ts`

- New pinned positional fixture `test-positional-pinned` (model+effort pin, `argument-kind: positional`, `context` absent → not fork … matching the admin-* shape that motivated the leaf).
- C1 case as above.
- C2 case as above.
- C3 cases: verified respelled-path clear; mismatch rerun leaves both open.
- C4 admission repoint of `'positional re-run with no handoff path matches a failure storing raw args'` to `test-positional-pinned`.
- C7 admission case; C7 clearing case (verified rerun with `handoff_path: null` clears own-id failure but leaves a path-A failure open).
- Deliberate-break evidence for the green C7 clearing half: temporarily change the shared clear (post-change) to drop the path arm entirely, rerun, expect the path-A failure wrongly cleared → test red; revert. This is run during implementation, recorded here as the sensitivity proof, never committed.

### `pretool-skill.test.ts`

- Fixture `test-positional-pinned` alongside the resume-gate fixtures.
- C4 record-less case: seed `effort_failures` for `sess-pos:tu-old` on the positional skill (`handoff_path: '--partner acme'`, phase `direct-mode`, mismatch) plus a `pending_inline_completions` entry whose transcript closes its interval on the next `tool_use`; spawn `runSkill` so `reconcilePendingInline` verifies record-lessly; assert the failure is gone.

### `effort-evidence-reconcile.test.ts`

- C5 pending-entry case: seed an older failure on the same handoff under a different dispatch id; verified record-less pending reconcile clears it while an unrelated failure stays.
- C5 deferred case: seed an older same-handoff failure plus the deferred entry; completed transcript → `verified`; older failure cleared, progression applied, unrelated failure stays.

### `phase-advance-replays.test.ts`

- C6 case: under `blueprintState('test-adv-pin', 'p1', 0)`, two `phaseHandoff` handoffs A and B for `test-pa-pinned`; seed `effort_failures` entries A and B (real `setEffortFailure` shape including the hard-break problem via `setHookField`, or through `mutateHookStateStrict` + `setEffortFailure` in-process); rerun B through `admit` → `forkedReceipt` → `stopAgent` with a correct-pin transcript; `advance --from p1` exits 1 naming failure A; rerun A the same way; `advance --from p1` exits 0 `p1 -> p2`.

## Verification

```sh
bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts \
                   ./.claude/hooks/tests/pretool-skill.test.ts \
                   ./.claude/hooks/tests/effort-evidence-reconcile.test.ts \
                   ./.claude/hooks/tests/phase-advance-replays.test.ts
bun run hooks:typecheck
bun run hooks:parity
```

<!-- Proof-command correction (implement A): the four files in one `bun test`
process share the repo-paths cache, and effort-failures' temp-root beforeAll
leaves a stale `CLAUDE_PROJECT_DIR` that breaks effort-evidence-reconcile's
in-process completeDispatch — a pre-existing isolation defect reproduced on
AKROGON_BASE with old and new test files alike. The repo's configured runner
(`hooks:selftest`, `hooks:parity`) uses `bun test --isolate`, which runs the
same tests and cases and turns green; a deliberate break still fails (the
criterion reds on main reproduced under `--isolate` on a base-probe
checkout). The criterion-proof commands below are corrected to the
`--isolate` form. -->

Repo-level `cheap` runs at merge; the leaf's own proofs are the four test files above.

## Environment

`env: []`, `Missing:` none expected — no credentials. Confirmed `akrogon status` carries `env_names: []`.

## Implementation notes

- 2026-10-21 check.fix (F1): criterion 5's claimed-dispatch condition was unproven at three sites. Added a pretool record-less verified case with a claimed dispatch plus an older matching failure (the remaining unrelated failure correctly blocks the trigger spawn), and seeded claimed dispatches into the pending-entry and deferred CLI clear cases. Each case shown red under a deliberate break of its own clear call, then green; committed in 325740ab8.

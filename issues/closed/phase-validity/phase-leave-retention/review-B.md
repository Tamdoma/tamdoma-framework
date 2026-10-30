# Review B — phase-leave-retention

Date: 2026-10-29. Phase: initial `check.review`. Verdict: **fix**.

Base: `ff57722f3be05ed151c1a18a588079aba23ac9cd`.
Reviewed head: `c3a99a6054d1e11a22bf46e50033e8790729d15b`.
Reviewed the whole 11-file diff, brief, design, plan, implementation report,
affected callers and documented lifecycle. No peer review read. No code or
test changes made in the reviewed worktree, no commits, no model launches.

## Fixes

### F1 — The new timing fixture fails the existing scratch-root guard

Source: the normal `bun run hooks:verify` / `hooks:selftest` runner discovers
`record-design-step-timing.test.ts`. Its seam test creates `consumerRoot`
under `SOURCE_ROOT/.temp` at lines 139–140, then writes its scratch state,
manifest and symlink there. The existing `scratch-root-inventory.test.ts:287`
rejects those checkout-anchored writes.

Consequence today: the planned hook verification command exits 1. The full
suite and a narrow reproduction both name the new file. This is caused by
the leaf, not a known-red base failure. It hits the plan's required
`bun run hooks:verify` and `bun run hooks:selftest` checks and the repository's
existing scratch isolation contract.

Repair: put the fixture in the existing temporary-project/scratch location
outside the checkout, keeping the same real CLI and phase-advance proof.
Keep the inventory guard unchanged.

Evidence: `check b-planned-hooks-verify: 1 implementation/check-b-planned-hooks-verify-1793267924769-4165279.log`;
`check b-regression-paths: 1 implementation/check-b-regression-paths-1793268027989-65001.log`.

### F2 — Three existing residue tests still require history that this leaf deletes

Source: `hooks:selftest` runs `phase-aware-residue.test.ts`. Its real
`runDecide('a')` closes A and now deletes A's problem and acceptance.
Assertions at lines 459, 474 and 610 still call `disposition` for the deleted
problem and require `accepted`. `residueDisposition` correctly returns
`open/current:false` for a missing problem. All three tests fail before
their downstream dispatch/report checks execute.

Consequence today: the planned hook verification suite stays red and stops
checking those downstream outcomes. Brief criterion 1 explicitly requires
deleting the departing phase's triage problems and residue acceptances, so
the retained-history expectations contradict the requested behavior.

Repair: A must correct these existing expectations under the test-expectation
exception, citing brief criterion 1 in the Test-Change trailer. Assert
deletion after the real close and retain dispatch/report assertions. Keep
the current-slot/cohort and unresolved-context regression guards. Where
the completed-walk test needs retained legacy residue to exercise unresolved
context, seed that evidence for that scenario instead of expecting the
earlier close to retain it. Do not restore preservation in product code.

Evidence: the same two red logs as F1. Both report the three named failures
with `Expected: "accepted"`, `Received: "open"`. No base retry is appropriate:
the changed sweep directly causes these now-obsolete expectations to fail.

### F3 — Criterion 5's test does not exercise the caller's logging order

Source: the real homepage lane passes its timing callback to `runBatchPhase`
at `run-satellite-live-replay.ts:1130`; that function invokes it at line 881.
The new seam test instead calls `recordDesignSteps` itself at line 248 and
then `advanceChecked` itself at line 257. It never invokes either caller.

Consequence today: no test catches the homepage caller omitting the timing
step or moving it after advance, when phase-leave deletion makes elapsed
unavailable. This is the explicit caller outcome in brief criterion 5,
design's timing correction and plan C5, not an extra coverage case.

Concrete verification: in an automatically cleaned temporary copy, remove
only `beforeAdvance?.()` from `runBatchPhase`. All three timing tests still
pass (3 pass, 0 fail), even though the actual caller would write no design
timing rows. The original worktree was untouched. The recorded base failure
on an absent `recordDesignSteps` export proves helper existence, not this
ordering outcome.

Repair: A must supply the missing scratch/no-model caller case through the
existing runner/helpers. It must exercise the real callback wiring and
assert log rows while the phase is still open. Show that disabling or
moving the callback makes that case fail, then run it on the repaired head.
No live replay or new live authorization is needed.

Evidence: `check b-timing-order-break: 0 implementation/check-b-timing-order-break-1793268052978-76496.log`
(zero means the tests incorrectly stayed green under the deliberate break).

## Verification and criterion assessment

- C1/C2: inspected all three production call sites and completed exemption.
  The recorded full-class sweep/new-slot and receipt cases pass.
- C3/C4: inspected prune order, preserved-at horizon, same-window dispatch
  guard, standing hard-break guard, retry transfer and supersession readers.
  Their focused tests pass. F2 concerns obsolete post-close expectations,
  not open-phase behavior.
- C5: live/latest-attempt CLI behavior passes. Caller-order proof is missing
  as established by F3.

Read back with `akrogon log`:

```text
check final-criteria: 0 implementation/check-final-criteria-1793267727061-4133922.log
check final-replays: 0 implementation/check-final-replays-1793267745235-4134132.log
check cheap: 0 implementation/check-cheap-1793267765612-4136805.log
check b-planned-hooks-verify: 1 implementation/check-b-planned-hooks-verify-1793267924769-4165279.log
check b-regression-paths: 1 implementation/check-b-regression-paths-1793268027989-65001.log
check b-timing-order-break: 0 implementation/check-b-timing-order-break-1793268052978-76496.log
```

The first two logs contain 145/145 and 87/87 passing tests. Their timestamps
follow the last changes to the affected tests/helpers. Read the recorded
red C1/C3/C5 logs too: leaving attempts survive at base, unattributed expired
attempts survive at base, and live/latest timing fails at base.

`akrogon verify` reused receipt `f71e28e7-ce20-462a-9c01-33515ae99dfe`,
tree `7b8c980fcf3b949586d4201294463df27f21193e`. Read its persisted record:
same reviewed head, setup 0, configured `cheap` exit 0. This receipt runs
`framework:verify:cheap`, which does not include `hooks:selftest` or
`hooks:verify`. The implementation report omits those planned suite runs
and its claim that nothing remains unverified is incomplete.

B ran the missing `bun run hooks:verify`: 4731 pass, 4 fail in selftest,
while typechecks, parity, contracts and the other stages passed. The narrow
reproduction produced the same four failures (14 pass, 4 fail). These have
direct causes in this diff, so no unrelated-red retry, known-red waiver or
base-red filing applies.

B's first narrow invocation used `.claude/...` filter arguments and Bun
matched no files (`check b-regression-repro: 1 implementation/check-b-regression-repro-1793268009849-43645.log`).
The corrected explicit `./.claude/...` paths produced the actual failures
above. This diagnostic invocation is not test evidence. The temporary
mutation proof also used explicit paths and ran all three named tests.

Setup for B's temporary-copy proof: `check b-setup: 0 implementation/check-b-setup-1793267965295-21102.log`,
using the configured frozen-lockfile install under the install lock. Final
snapshot: `check b-final-snapshot: 0 implementation/check-b-final-snapshot-1793268077386-80101.log`;
reviewed head unchanged and worktree clean.

## Test-Change trailer audit

Listed all trailers in `ff57722f3be05ed151c1a18a588079aba23ac9cd..HEAD`
and checked the installed `src/test-files.ts` path rule. All five test paths
match it. Sources and judgments:

- `a24d9b49fc`, `.claude/hooks/tests/phase-advance-decisions.test.ts`:
  "plan criteria 1-2: test-adv-sweep fixture plus sweep/keep helpers and four
  leave-path cases; denied-retirement assertions flipped to deletion".
  Supported by brief 1–2; denial retirement still has an open-phase guard
  in `close-attempt-records.test.ts`.
- `a24d9b49fc`, `.claude/hooks/tests/phase-advance-replays.test.ts`:
  "plan criterion 1: pass-run attempt assertion flipped to deletion at advance".
  Supported by brief 1.
- `a24d9b49fc`, `.claude/hooks/tests/close-attempt-records.test.ts`:
  "plan criterion 1: preservation cases rewritten to delete contract and new signature".
  Supported by brief 1; mid-phase replacement/denial/TTL guards remain.
- `a24d9b49fc`, `.claude/hooks/tests/lifecycle-prune.test.ts`:
  "plan criterion 3: attempt-record TTL arm cases (delete, guards, boundary)".
  New cases, supported by brief 3; old assertions unchanged.
- `a24d9b49fc`, `.claude/hooks/tests/record-design-step-timing.test.ts`:
  "plan criterion 5: new file, CLI live/latest-attempt reads and caller pre-advance seam over scratch walk".
  New file, so a trailer is not required. Intended source is valid, but F1
  and F3 block its current fixture/proof.
- `15dbf99cd8`, `.claude/hooks/tests/phase-advance-decisions.test.ts`:
  "worker return: rebase resolution dropped the closing }); and banner before
  the refusal-no-break section; parse restored". Mechanical syntax repair,
  no changed expectation.
- `15dbf99cd8`, `.claude/hooks/tests/close-attempt-records.test.ts`:
  "worker return: one stale 3-arg deleteBlueprintPhaseRecords call missed in
  the rewrite; updated to the new signature". Matches the changed API.
- `df18a1b094`, `.claude/hooks/tests/close-attempt-records.test.ts`:
  "stale expectation: preserved_at is real-time so a tick at now+TTL deletes
  the attempt it just preserved; tick changed to now, units assertion kept".
  Supported by `preserveAttemptRecord` using `Date.now()` and brief 3's TTL.
- `b4efcd3317`, `.claude/hooks/tests/record-design-step-timing.test.ts`:
  "worker mismatch evidence: parseHandoffFile(abs) returns null so no admitted
  record matches the manifest; seeds now repo-relative". Matches the path
  boundary and real `repoRel` convention. Current proof logs postdate it.

No changed test file lacks its required trailer. No planned runner config
was changed, filtered or disabled by this diff. No proof-command correction
is recorded in the implementation report. Test fixture corrections above
preserve their intended outcomes; F2 identifies the remaining missed batch.

## Documentation and scope

Opened `docs/reference-index.md`, hooks/workflow AREA pages, the lifecycle
page and state-and-modes contract. No documented behavior changed in those
pages. No AREA file changed, so no changed-AREA path inventory is required.
No lesson removals in the diff. Completed-walk residue, other-blueprint
records and excluded state classes follow the plan's stated limits.

## Nits and operator actions

None. All three findings above are blocking Fixes. F2 is an existing-test
expectation correction and F3 is a missing proof case, so the repair split
hands those to A. F1 is a fixture-location correction with the existing
guard providing its proof.

## 2026-10-29 — check.repair

Input head: `c3a99a6054d1e11a22bf46e50033e8790729d15b`.
Repaired head: `c5b2eabf00ce5ce9350a2560e6bc89a9de886b4f`.
Read both initial reviews: A has no Fixes; B has F1–F3. No operator actions.

F1 repaired in `c5b2eabf00ce5ce9350a2560e6bc89a9de886b4f`:
the timing fixture reuses `createTempProjectRoot('design-seam-')`, which
creates its consumer under the runtime temporary directory, restores its
environment and removes the fixture in `finally`. Removed the duplicate
environment and checkout-root cleanup code. No assertions changed. The
commit has the required Test-Change trailer citing F1 and the existing
scratch-root inventory failure.

The unchanged inventory test already reproduces F1, so no duplicate test
was added. Before: `check b-regression-paths: 1 implementation/check-b-regression-paths-1793268027989-65001.log`
on the input head names the checkout-anchored consumer. After:
`check br-f1-proof: 0 implementation/check-br-f1-proof-1793268228536-106934.log`
runs `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts ./.claude/hooks/tests/record-design-step-timing.test.ts`:
8 pass, 0 fail. The inventory guard and all three existing timing cases
pass, including the planned C5 scratch proof written by A, with its
assertions unchanged. The fixture is cleaned up on success and failure by
the existing helper. No external fixtures or grants were needed.

C5's timing file changed, so all its cases were rerun after the final edit.
C1–C4 code, tests, helpers and configuration did not change in this repair;
their earlier green focused proofs remain applicable. F3 still requires a
caller-wiring case, so this repair does not claim C5 fully verified.

Configured setup ran under the install lock:
`check br-setup: 0 implementation/check-br-setup-1793268206169-105570.log`.
`akrogon verify` then passed on the committed repaired head, receipt
`c976b324-9f79-4e0d-8f71-32f624ed1b75`, tree
`415cf7c648eff990aa39c63ee05e3529b046b358`:
`check cheap: 0 implementation/check-cheap-1793268282592-141178.log`.
Read back the before/after and configured-check logs with `akrogon log`.
No merge checks ran. The known-red full hook suite was not repeated while
F2's three obsolete expectations remain for A.

Final status/head/trailer evidence:
`check br-final-snapshot: 0 implementation/check-br-final-snapshot-1793268307122-212409.log`.
Only the timing fixture changed, and the worktree is clean.

### Handed to A

- F2 — existing-test expectation correction exception: update the three
  obsolete retained-history assertions in `phase-aware-residue.test.ts`
  against brief criterion 1, keeping the downstream admission/report and
  unresolved/current-slot regression guards. Rerun the affected cases and
  planned hook verification after correcting them.
- F3 — missing proof-case exception: brief criterion 5 lacks the actual
  homepage caller's pre-advance wiring case. Use the existing Bun test
  runner, scratch consumer helpers and replay caller/seams to exercise the
  callback without a model launch. Show the case fails with the callback
  disabled or moved after advance. Existing temporary-copy evidence proves
  the current helper-only test misses that break. Include current C5 proof
  and required hook-suite results in `implementation/report.md`.

Destination: `check.fix`, with F1 repaired and F2/F3 handed to A.

## 2026-10-29 — check.review after check.fix

Verdict: **ready**. F1, F2 and F3 resolved. No new Fixes, Nits or operator
actions. No code edits, commits or live/model operations in this re-review.

Prior reviewed base/head:
`ff57722f3be05ed151c1a18a588079aba23ac9cd` /
`c3a99a6054d1e11a22bf46e50033e8790729d15b`.
Current base/head:
`ff57722f3be05ed151c1a18a588079aba23ac9cd` /
`93c5b3d381d0a499bc527f86a085b459d6a476b9`.

Reviewed only the repair diff. Independently ran the report's recorded
range comparison:

```text
git range-diff ff57722f3be05ed151c1a18a588079aba23ac9cd..c3a99a6054d1e11a22bf46e50033e8790729d15b ff57722f3be05ed151c1a18a588079aba23ac9cd..93c5b3d381d0a499bc527f86a085b459d6a476b9
```

All eight original commits are unchanged. Four repair commits were added:
B's F1 fixture fix, A's F2 expectations, the existing BatchChunkSeams
pass-through and A's F3 caller test. No main commits or conflict resolutions
entered the repair range. Evidence:
`check b2-repair-diff: 0 implementation/check-b2-repair-diff-1793269168712-787518.log`.

### Finding resolution

- F1: the scratch consumer still uses the existing temporary-project helper,
  and the current full hook suite passes the unchanged scratch-root guard.
- F2: the build/manifest cases now assert that the departing problem and
  acceptance were deleted, while preserving the downstream admission and
  report checks. The completed-walk case re-seeds legacy residue after
  completion so its unresolved-context guard still exercises retained
  legacy data. Current-slot/cohort guards remain. These changes follow
  brief criterion 1 rather than restoring unwanted history.
- F3: the added case invokes real `runDesignPhase`, real design-prep, the
  real batch callback and the real checked advance. Only external batch
  launch/watch/release operations are stubbed through the existing
  BatchChunkSeams interface. Production calls still omit the optional
  argument and receive runBatchChunk's existing defaults, including recovery.
  The test observes non-null elapsed, the timing event before completion and
  the final `network-build` phase. Removing `beforeAdvance?.()` makes this
  actual caller case fail on the absent design log. Its full-file green run
  and the later full hook run include the new case after the final fixture
  and cache-reset edits. This closes the original helper-only proof gap.

### Current verification

Read every cited log back using `akrogon log`:

```text
check cf-f2: 0 implementation/check-cf-f2-1793268671435-461965.log
check cf-f3-break: 1 implementation/check-cf-f3-break-1793268977485-574143.log
check cf-f3-green4: 0 implementation/check-cf-f3-green4-1793268984659-581055.log
check cf-hooks-verify: 0 implementation/check-cf-hooks-verify-1793269090601-584758.log
check cheap: 0 implementation/check-cheap-1793269119306-737776.log
```

F2's focused run passes 13/13. The deliberate break runs the new caller
case and fails because no design log exists. The restored timing file
passes 4/4. `bun run hooks:verify` then passes all 4736 selftests plus
typechecks, parity, contracts and the remaining stages on the repaired
head. This includes the planned selftest/typecheck commands and clears
the earlier four hook-suite failures. No planned test or runner setting
was skipped or disabled. Unchanged C1–C4 focused evidence remains valid.

`akrogon verify` reused the completed green receipt
`6b4612f7-2d61-4765-9329-4b9bf1064f61`, tree
`87aceff9d74fe29e73f5d10512b375f5093ba13b`. Read the persisted receipt:
it names the current full head, setup 0 and configured cheap exit 0. No
known-red allowance was needed. Current proofs are complete, so no test
rerun was needed during this read-only re-review.

### Repair Test-Change trailers

Rechecked the installed `src/test-files.ts` path rule. Both changed test
paths match it. The repair range contains these required trailers:

- `c5b2eabf00`, `.claude/hooks/tests/record-design-step-timing.test.ts`:
  "review-B F1: hooks:selftest scratch-root inventory rejects the
  checkout-anchored consumer; reuse the temporary-project helper without
  changing assertions". Supported by the recorded guard failure and F1's
  passing unchanged guard.
- `f4a7a8f364`, `.claude/hooks/tests/phase-aware-residue.test.ts`:
  "review-B F2: retained-history expectations contradict brief criterion 1
  (leaving-phase residue deletes); deletion asserted, unresolved-context
  residue re-seeded post-completion". The cited criterion directly justifies
  the old expectation changes and the legacy scenario remains covered.
- `93c5b3d381`, `.claude/hooks/tests/record-design-step-timing.test.ts`:
  "review-B F3: missing caller-wiring case for criterion 5; runDesignPhase
  driven end to end with stubbed launches, shown red under beforeAdvance
  removal". Supported by the new real-caller test and its red/green logs.

The product pass-through commit changes no test file and needs no trailer.
No missing trailer, unsupported expectation change or new proof runner.

Reopened the lifecycle documentation and workflow AREA page. No documented
behavior changed in the repair. No AREA or lesson files changed. No reusable
Nit remains to record. Final head is unchanged and the worktree is clean:
`check b2-final-snapshot: 0 implementation/check-b2-final-snapshot-1793269205910-801093.log`.

Requested destination: `merge` with verdict `ready`.

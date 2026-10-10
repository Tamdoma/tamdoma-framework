# Review B: excluded-worker-stop

Date: 2026-10-08. Phase: check.review. Verdict: **fix**.
Base: `af72f4f4e746dfa52c9b81c1da2358737ad86911`.
Reviewed head: `c2066852e0eba594b01205d9846029ef10ba53aa`.

Reviewed the whole base-to-head diff against brief.md, plan.md, design.md,
implementation/report.md and the live contracts. Debate is off, so there
are no B positions or rebuttal. No peer review was read. No source changes
or commits were made.

## Fixes

### F1: Required real harness termination proof and replay are missing

Source and trace: criterion 2 expressly requires a real local-harness
forked worker, stopped through its recorded task identity, with that
worker's Bash call in flight. The recorded capture instead manually binds
`agent-proof-1` / `proof-task-1` at
`.claude/hooks/tests/fixtures/outcome-spine/stage-7/capture.sh:82-89`, starts
an independent Bash timer and sibling `sleep 120` at lines 91-100, kills
those shell PIDs at line 112, and sends handwritten TaskStop response JSON
to the hook at lines 116-117. There is no harness child launch or TaskStop
operation. The implementation report explicitly acknowledges that its
worker is not an LLM agent. The capture also ends by printing its scratch
path, without scratch removal or an absence check.

Consequence today: this evidence does not establish that a real harness
stop ends the worker and its in-flight Bash writes. The stage-7 test calls
this a recorded harness termination but only checks proof-log markers,
copies an already-static tick.log, and calls confirmStill on that copy.
Its termination test directly calls recordTermination. It therefore cannot
catch broken harness stop wiring. The stop CLI itself accepts completed_at
plus unchanged mtime/size for the declared log and item files, without a
worker-process check or inspection of the complete output window
(`stop-excluded-worker.ts:133-161`). In the saved proof the timer writes
`tick.log`, while the handoff item names `c.html`, so even that timer is
outside the CLI's observed targets.

Criteria hit: brief criteria 2 and 8, plan D3/D8 and U2/U5, and design's
explicit recording contract (`launchSkillSession`, trusted consumer,
`skipPermissions: false`, Sonnet 5.5 child). This is a missing named
outcome, not a request for an extra test.

Required repair: run the specified real disposable harness worker and its
in-flight Bash call, resolve the actual recorded task, issue real TaskStop,
confirm no worker process and no subsequent output-window changes, and
prove scratch cleanup. Replace the invalid recording and connect stage 7
to that recorded termination and the real confirmation path. Do not
hand-patch the recording. Correct the report's claim that all criteria
are verified.

### F2: Completion removes the collision barrier before confirmation

Source and trace: a real TaskStop completion runs completeDispatch through
`posttool-taskstop-skill.ts`. For a handoff skill,
`skill-completion.ts:161` immediately closes its declared output window.
`closeDeclaredOutputWindow` deletes that window at
`hook-state-tracking.ts:772-780`. The newly added
`terminationBlockForPath` considers only remaining active windows
(`hook-state-tracking.ts:567-583`). A selected worker can still have its own
window covering the shared mockups directory, so the outer
matchDeclaredOutputWindow check allows it into this guard after the
excluded worker's window has been removed.

Consequence today: between TaskStop completion and stop-CLI confirmation,
a forked worker can write into the excluded worker's output window.
Close correctly remains refused, but the colliding write does not.
Window expiry causes the same loss of the barrier.

Live probe: reused the stop test's sandbox/seed helpers, seeded an excluded
A dispatch and a selected B dispatch with the shared mockups directory,
then called the real closeDeclaredOutputWindow(A) as completion does.
The real pendingRefusals and validateOrchestratorWork returned:

```json
{"close":["unconfirmed-termination .spec/workspaces/website/orchestrator/handoffs/run-a.json (task task-excluded)"],"write":{"allowed":true},"records":{}}
```

The temporary probe completed with 1 pass, 0 fail and was deleted. An
initial probe cleanup typo failed after producing the same result. Its
scratch was removed and the corrected probe was rerun successfully.
This is a traced production completion path, not an invented state-only
source. The current test seeds a completed dispatch with a still-active
window, which real completion removes, so it misses this failure.

Criteria hit: criterion 3 and plan D4/U2 require every colliding write to
remain refused until confirmed termination.

Required repair: retain collision authority independently of the
completion/TTL deletion of the active window until termination is
confirmed. Add a regression at the completion-to-confirmation boundary
with another live window covering the shared directory.

### F3: Imported selection records no retirement for the existing plan

Source and trace: the supported operator import command stages the chosen
artifact under `<variantsDir>/imported/<slug>-<hash>/index.html`, then calls
admitSelected with that artifact and the original variantsDir.
retiredPlanEntries calls findPlanFile using the artifact path
(`select-mockup.ts:215-218`). findPlanFile searches the artifact's immediate
directory and only derives a context plan when its directory is exactly
one level below the mockups root (`select-mockup.ts:155-166`). The imported
snapshot is deeper, so neither the plan at variantsDir nor the project's
context plan is found.

Live probe: created a disposable workspace with a declared a.html/b.html
plan at the mockups project root and imported an outside index.html through
the real CLI:

```text
bun <worktree>/.claude/workflow/scripts/select-mockup.ts import <scratch>/outside/index.html --source-root <scratch>/outside --words 'choose imported' --variants-dir <scratch>/.spec/workspaces/site/deliverables/design/mockups/demo
import_exit=0
selected_artifact_path: ".spec/workspaces/site/deliverables/design/mockups/demo/imported/index-99199b99/index.html"
retired_designs: []
```

The probe scratch was removed in a finally block. This is representative
output of the actual supported import command. The active-set reader
correctly selects only the imported artifact, while the retirement reader
now returns an empty set. Consequently validateRetiredDispatch admits
excluded A/B work, dispatchWritesRetired does not identify their workers,
and terminationBlocking does not hold close for them. A preceding
selection's retired rows are also replaced by this empty list.

Criteria hit: brief's selection-retirement behavior, criterion 1's
excluded-dispatch rule, criterion 3's live-worker barrier, plan D1/U1,
and the binding design's explicit operator/imported selection branch.

Required repair: resolve the declared plan from the project's variantsDir
for retirement, independently of the selected artifact's snapshot
subdirectory. Verify imported selection retires every plan design and
blocks their dispatches and unconfirmed workers.

## Verification and contracts

- Ran the configured dependency setup under the install lock:
  `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.
  Exit 0, no dependency changes.
- Ran `bun test --isolate` over retirement-dispatch.test.ts,
  stop-excluded-worker.test.ts, retirement-signals.test.ts,
  unit-outcome-spine.test.ts and retirement-retry.test.ts using their
  `./.claude/...` paths. Exit 0: **39 pass, 3 todo, 0 fail**, 185 assertions.
- Reviewed the report's full-check evidence: hooks:selftest 2556 pass,
  5 todo, 0 fail; parity 23 pass; contracts, hooks/skills typechecks and
  configured test_changed green. No code changed during review, so these
  full checks were not repeated. Targeted reruns and the two disposable
  probes addressed the specific correctness concerns above.
- Criteria 5-7's state-mutator paths and concurrent selection/setter test
  are present and pass. Mixed-batch splitting imports the live evaluator
  and existing retry helper, and its three tests pass. These do not supply
  the missing real harness termination evidence.
- Opened the changed-behavior docs: hooks/workflow AREA.md,
  orchestrator/halt.md, design-variant-batch/SKILL.md,
  orchestrator/invoke-contract.md and docs/phase-lifecycle.md, following
  docs/reference-index.md. halt.md's retirement sentence is consistent
  with the intended excluded-only signal rule. No AREA.md is changed or
  deleted in this diff, so there is no changed-area pointer listing to
  validate. No additional documented behavior defect found.

## Test-Change trailers

One trailer in base..HEAD:

```text
c2066852e0eba594b01205d9846029ef10ba53aa
Test-Change: .claude/hooks/tests/unit-outcome-spine.test.ts added stage-7 block and deleted the stage-7 stand-in todo per criterion 8; no existing expectation changed
```

Checked against `akrogon/src/test-files.ts`: the edited spine file matches
the old-test-file path rule. Criterion 8 authorizes deleting exactly the
stage-7 stand-in, and stages 5/6/8 remain. The trailer is justified.
The other matching test/fixture paths are new files and need no old-file
trailer. The recording's correctness remains F1.

## Nits and operator actions

None. No credentials or operator-only action was needed for this review.
The required live run belongs to implementation repair, not a review
permission blocker. Reusable-Nit learning recording is not applicable to
this fix verdict with no Nits.

## 2026-10-08 check.repair B

Repair base: `c2066852e0eba594b01205d9846029ef10ba53aa`.
Repair head: `8d3a8b816253b2b1506ddd48fdc97c28487bc2d6`.
Read both initial reviews. F1 below means B-F1 from the initial review;
A-F1 names the separate finding in review-A.md.

### F2 repaired: collision guard survives completion and expiry

- Test commit: `bc3b46492`. Added two regressions to the existing stop
  test without changing any prior assertion. Both call the real state
  functions and write validator with a selected worker's shared-directory
  window. One closes the excluded window as completion does, the other
  expires it. Before the fix, the stop test returned exit 1, **7 pass,
  2 fail**. Both new assertions reported `Expected: false, Received: true`
  for `blocked.allowed`.
- Fix commit: `8146f08fe`. terminationBlockForPath now checks outstanding
  retired dispatches and their declared handoff authority independently
  of the live-window map. Reused the existing authority builder by moving
  it into hook-state tracking and preserving its pretool export. Removed
  the now-unused windowKeysCoveringPath helper. The termination record
  remains the condition that releases the collision barrier.
- After the fix, the same stop test command returned exit 0, **9 pass,
  0 fail**. Both new regressions also assert that the selected worker's
  write succeeds after confirmation. The declared-output-window tests
  passed alongside it: **39 pass, 0 fail** across the two files.
- Touched pinned checksums were updated surgically. The old-test edit has
  its required Test-Change trailer citing B-F2.

### F3 repaired: imported selection keeps the project's retirement plan

- Test commit: `67a111986`. Added two real import-command regressions,
  one for the in-directory plan and one for the workspace-context plan.
  Each first selects planned B, then imports an outside artifact, checks
  that all three planned designs retire, and invokes the real Skill
  admission hook for A and B. Existing assertions remain unchanged.
  Before the fix, retirement-dispatch.test.ts returned exit 1, **4 pass,
  2 fail**, with `Expected: [variant-a.html, variant-b.html,
  variant-c.html], Received: []` in both import cases.
- Fix commit: `8d3a8b816`. The plan lookup includes the supplied project
  variants directory and carries the plan's corresponding artifact root.
  Retirement resolves entries against that root. Artifact-directory
  lookup still supports selection via the default mockups root, preserving
  the existing planned-provenance contract.
- After the fix, retirement-dispatch, selection-fields and
  selection-import tests returned exit 0, **23 pass, 0 fail**. The imported
  selection tests now retire all planned designs and both excluded
  dispatches exit 2 with the retired-dispatch gate.
- The old-test edit has its required Test-Change trailer citing B-F3.

### Handed to A

- **B-F1:** requires the planned live harness run and new recording, which
  check-issue assigns to A. The existing manually killed Bash recording
  and stage-7 assertions remain invalid evidence for criteria 2 and 8.
  A must implement the real task/process confirmation needed by D3,
  capture the actual harness TaskStop with the worker's Bash call in
  flight, check the full output window and cleanup, replace the recording,
  and make the spine exercise that termination confirmation.
- **A-F1:** unbound-worker recovery needs a plan decision and real harness
  validation of the failed-fork/lease-refused-receipt path. Merely adding
  a window-key lookup and recording an id-less running worker as
  terminated after a quiet interval cannot prove that it stopped and
  cannot supply the actual task_id required by D3/D4. A must recover the
  real worker identity or establish an authoritative no-worker outcome,
  then add the close/recovery regression. B leaves the unsafe
  stillness-only recovery proposal unimplemented.

These are implementation handoffs, not operator-only actions. No
credential or permission blocker was encountered. No plan/design file
was edited by B. A's unmeasured hot-path latency Nit remains deferred;
B holds no reusable Nit requiring a learning entry for this pass.

### Verification

Proof/check logs and exact command exit codes are saved under
`implementation/repair-B/`, with `results.json` as the index.

- `criteria.log`: **43 pass, 3 todo, 0 fail**, exit 0, covering the real
  retirement/admission boundary, close/collision guards, mixed-batch
  evaluator/retry split, signal retirement and selection/setter race.
- Criteria 1 and 3-7's automated proofs pass. Criterion 2's stop logic
  tests pass but its required live proof remains handed to A. Criterion
  8's existing test passes but its valid harness recording/replay remains
  handed to A. No claim that these two criteria are complete.
- Configured checks parity, contracts, test and test_changed all exit 0.
  test_changed used the configured base
  `af72f4f4e746dfa52c9b81c1da2358737ad86911`.
- `bun run hooks:typecheck` and `bun run skills:typecheck` exit 0.
- No merge_checks were run. The final full selftest result is recorded
  below before the phase move.

- Configured full selftest: exit 0, **2560 pass, 5 todo, 0 fail** across
  181 files, 17540 assertions, 114.84 seconds. Saved in `selftest.log`.
- `git diff --check c2066852e...HEAD` passes, and the worktree is clean.
  All four repair commits contain only the two repaired findings and
  their tests/checksums. No temporary probe/helper files remain.
- Next requested phase: check.fix for the two items under Handed to A.

## 2026-10-08 check.review B after check.fix

Repair diff reviewed: `8d3a8b816253b2b1506ddd48fdc97c28487bc2d6` to
`125d2431fd2d17b0476d93fab460777be8de7327`.
Verdict: **fix**. No code changes or commits during this re-check.

### Earlier findings

- B-F1's missing real harness recording/replay is addressed. The new
  parent and worker transcripts show a real background Task worker,
  its background Bash `sleep 60 && echo TRIPPED` receipt, and a successful
  TaskStop for that actual worker id. The dispatch is opened with the
  real authority function, bound to the actual receipt identity, and
  resolved through the framework lookup. The stop CLI refuses mid-run,
  confirms after TaskStop, and the 90-second watch reports frozen outputs,
  no tripwire write and no consumer process. The live driver log records
  consumer removal and absence. Checked every committed stage-7 file
  against implementation/proof-criterion-2: all 13 are byte-identical.
  The consumer is absent now. The spine runs the real confirmation path
  with the recorded stop capture and output bytes.
- A-F1's known failed-fork and lease-refused receipt cases are addressed
  by the fork-outcome stamp and the stored harness-issued unbound ids.
  The real-hook tests and unbound-id stop test pass. Unknown records with
  no receipt remain conservatively blocking, as the plan note states.
  Quiet output alone would not justify exempting that unknown case.
- B-F2 and B-F3 remain repaired. The completion/expiry collision
  regressions still pass; the reviewed repair preserves the project's
  retirement-plan lookup. Neither was reopened.

### F4: New --force attestation bypass reports unconfirmed work as confirmed

Location: `.claude/workflow/scripts/stop-excluded-worker.ts:230-255`,
particularly the `if (!opts.force)` gate and unconditional
`confirmed: true` record.

Realistic source: the documented stop CLI exposes --force for operator
use. A completed dispatch without stop evidence, a stop capture or a DONE
log reaches the new unattested refusal. Re-running that same supported
command with --force now bypasses the evidence check. This route is
explicitly exercised by the newly added CLI test
`stop-excluded-worker.test.ts:289-297`, which ran green in this re-check:

```text
unattested completion refuses until forced
without --force: exit 1, STOP_EXCLUDED_UNATTESTED
with --force: exit 0, forced confirmation
```

Trace: parseArgs sets force, main passes it to
confirmDispatchTermination, that function skips findAttestation, polls
file metadata for a quiet interval, then writes the ordinary
ConfirmedTermination record with confirmed=true. Both terminationBlocking
and terminationBlockForPath exempt that record. The record carries no
forced/unconfirmed distinction.

Consequence today: the operator can release close and colliding-write
barriers without evidence that the worker ended. A quiet interval is not
termination confirmation, particularly for the sleeping background Bash
work the live proof itself demonstrates. This finding does not claim
that the recorded successful TaskStop left a process alive. It identifies
a supported CLI path that bypasses the required termination condition.

Criteria hit: binding close-rule Q2-2a, brief criterion 3 and plan D4
require confirmed termination before close or colliding writes. Criterion
2's worker/Bash safety is the reason for that barrier. The new plan note
allowing --force to bypass attestation does not satisfy or replace these
binding outcomes. Prior to this repair --force only bypassed excluded
attribution. Skipping the new mandatory attestation is introduced by this
repair, so it is within re-check scope.

Required repair: keep --force's existing attribution behavior if needed,
but require termination evidence even when forced. Change the new test's
forced-success expectation because it contradicts criterion 3, citing
that criterion in the Test-Change trailer. Prove an unattested completed
dispatch remains blocked with --force and acquires no termination record;
prove an attested dispatch can still confirm normally. Do not introduce
an override that releases this barrier without confirmed termination.

### N2: Directory membership is sampled only before the quiet interval

Concern/reproduction: windowTargets recursively enumerates existing files
once. confirmStill re-stats that fixed array after the wait, so a new file
created under a declared directory during the interval is never sampled.
The comment that new files fail stillness is therefore stronger than the
implementation. The added off-target test modifies an already-existing
notes.txt and cannot detect this case.

Deferred because this review has not established a real successful
TaskStop/completion source leaving such a late new-file writer. The real
TaskStop recording proves its background Bash is stopped. A handcrafted
writer alone would not meet the realistic-source bar. Promote to a Fix
if a supported harness stop/completion trace leaves an in-flight producer
creating new window files during confirmation. F4's evidence bypass is
independently blocking and must be repaired regardless.

### Verification and trailers

- Specific-concern rerun: `bun test --isolate
  ./.claude/hooks/tests/stop-excluded-worker.test.ts
  ./.claude/hooks/tests/unit-outcome-spine.test.ts`, exit 0: **34 pass,
  3 todo, 0 fail**, 126 assertions. Full output saved in
  `implementation/recheck-B.log`.
- Reviewed A's check.fix gate evidence: full selftest 2567 pass, 5 todo,
  0 fail; parity 23 pass; contracts and hooks/skills typechecks green;
  configured test_changed green at the original base. No source changed
  in this review, so no unrelated full-suite rerun.
- All six changed pinned hook/test files match checksums.json.
  `git diff --check 8d3a8b816..HEAD` passes and the worktree is clean.
- Read the changed stop-script usage contract and session-trace launch
  comments, plus the plan's two repair notes. No AREA.md changed in the
  repair diff, so the changed-area path-listing rule does not apply.
- Trailers in `8d3a8b816..HEAD`: `1b942ce9a` names the edited
  stop-excluded-worker.test.ts with B-F1/A-F1 and its changed evidence
  seed. `125d2431f` names the same stop test, unit-outcome-spine.test.ts,
  and the replaced/deleted stage-7 capture.sh, hook-state.json, meta.json,
  state.md, tick.log and proof.log. Checked these against the test-file
  path rule. The recording replacement and changed confirmation evidence
  are justified by B-F1 and criteria 2/8. All edited old matching files
  have trailers. F4 separately identifies the new unsupported expectation.
- No operator-only action or review blocker. The reusable-Nit learning
  requirement applies before a non-fix verdict, so N2 is recorded here
  pending repair/re-check without a learning write in this fix pass.

Requested next phase: check.repair for F4 only. Earlier repaired findings
are closed except for the mandatory-confirmation defect identified here.

## 2026-10-08 check.repair B: F4

Repair base: `125d2431fd2d17b0476d93fab460777be8de7327`.
Repair head: `6967dbea0`.

F4 is repaired with two commits:

- `fc26be958` corrects the forced-success test expectation, citing
  criterion 3 and F4 in its Test-Change trailer. The real CLI now must
  refuse unattested completion with --force, create no termination
  record, and leave both close and colliding writes blocked. Before the
  fix, `bun test --isolate
  ./.claude/hooks/tests/stop-excluded-worker.test.ts` returned exit 1,
  **15 pass, 1 fail**. The failure printed:

  ```text
  stdout=stop-excluded-worker: termination confirmed for task-c5 ... (forced: attestation bypassed)
  Expected: 1
  Received: 0
  ```

- `6967dbea0` makes findAttestation unconditional and removes force from
  ConfirmOptions, so the confirmation API has no bypass. CLI --force
  retains only its original excluded-attribution role. Updated the
  script's usage comment and removed its bypass-success message.
  The spine calls the reduced confirmation API with unchanged
  assertions; its Test-Change trailer cites F4/criterion 3. Updated only
  the two touched pinned test checksums.

After the fix, the stop and spine command returned exit 0, **34 pass,
3 todo, 0 fail**, 129 assertions. The corrected forced-refusal test passes
with no termination record and both barriers still blocking. Existing
attested stop/capture/unbound-receipt tests and the real recorded
termination replay also pass. Normal confirmation no longer receives or
branches on a force value.

The prior check.fix plan note permitting attestation bypass is superseded
by this repair and the binding criterion 3. B did not edit plan.md or
design.md. There are no Handed to A items and no operator-only actions.

### Remaining Nit and learning

N2 remains deferred with the same promotion threshold recorded in the
re-check: a real successful harness stop/completion leaving a late
new-file producer. The F4 repair does not change directory sampling.
Recorded its reusable mechanism in the registered checkout's
`learnings/LESSONS.md` and
`learnings/history/2026-10-08-excluded-worker-stop-directory-membership.md`.
Those files are left uncommitted for the operator as the skill requires.
No other learning or adjacent source change was made.

### Verification

Exact commands, logs and exit codes are saved under
`implementation/repair-B-F4/`, indexed by `results.json`.
The final full-check results are recorded below before the phase move.

The criterion-2 live recording was reused: no model-stage instructions
changed, and its normal attested confirmation path has the same behavior.
The spine replays it through the unconditional evidence gate. No new live
run or hand-patched recording was made. Criteria 1 and 3-7 are exercised
by the targeted criterion files; criterion 8 runs in the full selftest.

- Criterion files: exit 0, **50 pass, 3 todo, 0 fail**, 237 assertions.
- All configured checks (parity, contracts, test, test_changed, selftest)
  exit 0. test_changed uses base
  `af72f4f4e746dfa52c9b81c1da2358737ad86911`.
- Full selftest: **2567 pass, 5 todo, 0 fail**, 181 files, 17573 assertions,
  112.15 seconds. hooks:typecheck and skills:typecheck both exit 0.
- `git diff --check 125d2431f...HEAD` passes; worktree clean at
  `6967dbea0abf02ec7ba35064a6c39e4941dc790a`. No temporary helper files
  remain. No merge_checks ran.
- All Fixes are resolved. N2 remains nonblocking and its learning is
  recorded. Requested next phase: merge.

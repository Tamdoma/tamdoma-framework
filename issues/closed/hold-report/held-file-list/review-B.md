# Review B: held-file-list

Date: 2026-11-12
Phase: check.review, initial blind review
Base: `be597f3f52ada2bbd75a888b28b9884eb3e87676`
Reviewed head: `e08bb7c7fa98980008c0d2317529d89e48aa8c78`
Verdict: **fix**

## Findings

### F1 — Fix: removing printHolds leaves eleven retry-ownership tests red

Source: the existing real-git retry completion/checkpoint cases in
`.claude/hooks/tests/step-commit-retry-ownership.test.ts`, including T3a at
lines 343–351. They still capture stderr and require the hold path and reason
there. The diff removes that producer in `step-commit.ts` but migrates only
the baseline test file.

Consequence today: the existing retry-ownership suite fails 11 of 13 tests.
The passing commit/ownership assertions in those cases do not repair the
broken reporting assertions. These are existing regression tests and must
keep their ownership coverage while reading the new reporting surface.

Gap: plan D8, its post-write `step-commit*.test.ts` command, the brief's
removal of stderr-only hold reporting, and the review rule requiring affected
tests to move with a deliberately changed output contract. The implementation
report's corrected suite ran only `step-commit.test.ts` and
`step-commit-disposition.test.ts` (18 tests). It omitted the retry-ownership
file, so its claimed path correction does not preserve the planned cases.

Evidence on reviewed head:
`check b-review-retry-ownership: 1 implementation/check-b-review-retry-ownership-1794505230296-1463168.log`.
Read back with `akrogon log`. Result: 2 pass, 11 fail, each failure at a
stderr hold assertion. No known-red retry applies because removal of
`printHolds` directly causes these failures.

Repair: migrate these hold assertions to the live reader/output, retain the
existing commit and ownership assertions, then run all four
`./.claude/hooks/tests/step-commit*.test.ts` files. This changes existing test
expectations and therefore belongs to A under the check.repair exception.

### F2 — Fix: the first enumeration failure discards the remaining known roots

Location: `.claude/hooks/infrastructure/step-commit.ts:490–500`.

Source trace: the recorded `content-fixture-network-2026-q1-r2-b6` handoff in
`.claude/workflow/scripts/fixtures/pilot-trials/recordings/partial-finalize-repair.json`
has five work-item output paths. Its recording identifies revision
`9d098b9b3245705f020522a0e2f0b35a0a265d4c`, recorded 2026-10-16.
`resolveStepOutputs` produces five roots.
`commitSourcesFor(null, roots)` produces one baseline-missing source with
all five roots, as the inline/legacy completion route permits.
`commitVerifiedStepOutputs` in `posttool/skill-completion.ts:479–490` forwards
those sources to `commitStepOutputs`.

Reproduction: load that recorded handoff, obtain its actual roots through
those helpers, and use the existing C1 enumeration-failure scenario
(rename the temporary repository's `.git`). The result remains
`git-failure`, but state contains only `home.md`. The other four roots,
although already supplied by the caller, never enter `pendingRoots` because
the function returns inside the first enumeration. The finally block cannot
save them.

Consequence today: git failure during a multi-output completion silently
omits later unproven outputs from the persistent report. A direct completion
has no later phase sweep to restore that evidence.

Gap: brief writer requirement to retain every unproven root before
git-failure exits, criterion 1's git-failure reporting outcome, and plan D4.
Existing C1 enumeration coverage uses only one root and misses this defect.

Evidence on reviewed head:
`check b-review-multiple-roots: 1 implementation/check-b-review-multiple-roots-1794505279839-1465846.log`.
Read back with `akrogon log`. Expected five roots, stored one, omitted four.
The diagnostic used only an owned temporary git repository and removed it in
`finally`. No consumer repository was touched.

Repair: retain the complete normalized source-root evidence before an
enumeration can return, preserve the failed root's failure reason, and keep
commit candidacy and the returned outcome unchanged. Add a reproduction
test red before the product repair and green afterwards.

### F3 — Fix: required deliberate-break proof is missing

Source: design's standing-design application and plan lines 73, 108, 116 and
124 explicitly require implementation-time deliberate breaks for C3–C5:
remove strict-owned preservation, reduce liveness to existence, and remove
disabled guards.

Consequence today: the report claims all proof complete, but supplies only
ordinary green runs for these outcomes. The implementation log inventory,
report and kept `u1-c3`/`u1-c4` logs contain no deliberate-break reds.
The plan-time C5 red fails its enabled control, so it provides no evidence
that the disabled assertions reject a broken disabled guard. This is a
material verification gap under the explicit design proof contract.

Repair: perform and revert the three named breaks using the existing
planned C3/C4/C5 cases, keep the failing output through `akrogon run-check`,
and record the restored green runs and exact temporary changes. No new proof
machinery or live operation is needed.

## Verification and scope

- Read brief, design, plan, implementation report, skill references, reference
  index and the hooks/workflow area entry points. Reviewed the entire
  15-file diff, all call sites of the changed funnels, and the four output
  points. No AREA.md changed and no lesson line changed.
- Opened the changed behavior documentation:
  `admin-project-status/SKILL.md` Process and
  `workflow/orchestrator/invoke-contract.md` completion delivery. The command
  exists and the documented relay points match the wiring. No additional
  documented behavior changed.
- Read kept base reds for C1, C2 decide and C6 checkpoint. They fail on the
  missing persistent/output behavior. Read current held-files and baseline
  proofs: 10/10 and 13/13 green respectively, including the added tests after
  the latest test-file changes.
- Read implementation's kept typecheck, checkpoint, decision and
  step-commit-suite evidence. Read the current cheap log and its recorded
  successful timing. The earlier lint failure has a cause in this leaf and
  was repaired on the reviewed head. No known-red agreement is claimed.
- Refreshed decision/checkpoint evidence after the last shared-transform
  edit: `check b-current-decide-checkpoint: 0 implementation/check-b-current-decide-checkpoint-1794505327965-1467273.log`.
  Read back with `akrogon log`: 144 pass, 0 fail.
- Each review proof first ran the configured flock-protected frozen install.
  No product/test code changed, no commit made, worktree stayed clean.
  All diagnostic terminals were removed. No full checks or merge_checks were
  rerun because the existing green checks evidence is sufficient for those
  commands and the narrow review failures already establish F1/F2.

## Test-Change trailers

Target range: `be597f3f52ada2bbd75a888b28b9884eb3e87676..HEAD`.
Path matching checked against installed akrogon's `src/test-files.ts`.

- `0eaf99c714`: `Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts held-file-list: added criterion proofs per plan.md`
- `0eaf99c714`: `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts held-file-list: added C2 sweep proof per plan.md`
- `0eaf99c714`: `Test-Change: .claude/hooks/tests/step-commit-baseline.test.ts held-file-list: updated baseline expectations per plan.md`
- `15be2f9270`: `Test-Change: .claude/hooks/tests/step-commit-baseline.test.ts plan.md D5: the sweep writes every frozen file as 'commit pending at phase close' evidence; toBeUndefined() contradicted the plan and held-files.test.ts C2 auto-advance.`
- `e08bb7c7fa`: `Test-Change: .claude/hooks/tests/held-files.test.ts real output: biome lint/correctness noImplicitAnyLet — added StepCommitResult annotations; no expectation changed.`

Judgment: the added checkpoint/decision cases need no older expectation
source. The baseline stderr migrations implement the brief's explicit
reporting change. The later committed-file correction matches plan D5's
every-record evidence requirement. The final annotations change no
expectation and match the recorded lint diagnostic. All changed old test
files have their required trailers. F1 concerns an omitted affected test
file and incomplete suite coverage, not an invalid trailer.

## Operator actions

None. No grants, paid/model launches, or covered live operations occurred.
The implementation's no-grant statement matches the kept local proof runs.

## Nits

None.

## Requested phase

`check.repair` with verdict `fix`. The command's actual aggregate result is
recorded below after submission.

Submission: `akrogon phase held-file-list check.repair --slot B --verdict fix`
returned `moved check.repair` (exit 0).

## check.repair — 2026-11-12

Input head: `e08bb7c7fa98980008c0d2317529d89e48aa8c78`.
Repaired head: `2604dde0854b7a3ea3aa31954138298a31f5a467`.

Read both initial reviews. A has no Fixes. B's F2 is repaired. F1 and F3
remain assigned to A under the skill's repair exceptions. No design or plan
decision changed.

### F2 repaired

- Reproduction commit: `b171f653620bdeb518f7fe39356818a8873731fe`.
  Added exactly one regression case to `held-files.test.ts`, using the
  existing git-failure fixture pattern. It checks roots later in the same
  source and in a subsequent source, the unchanged git-failure outcome,
  the failed root's diagnostic, and later roots' original reasons.
  Its Test-Change trailer cites F2 and the recorded multi-output handoff.
- Product commit: `2604dde0854b7a3ea3aa31954138298a31f5a467`.
  Normalize and retain every unproven source before enumeration starts.
  The existing failure branch appends the failed root's detailed reason;
  the shared transform keeps the final reason and all sibling roots.
  Commit candidacy, return outcomes and git operations remain unchanged.
- Before repair:
  `check b-f2-enumeration-red: 1 implementation/check-b-f2-enumeration-red-1794505489883-1480411.log`.
  One test failed because the second and later source roots were absent.
- After repair:
  `check b-f2-enumeration-green: 0 implementation/check-b-f2-enumeration-green-1794505515535-1483514.log`.
  Same command, one pass with all five assertions.
- Both logs were read back with `akrogon log`. The failure is directly
  caused by F2, so no known-red disposition applies. Fixtures restore
  their temporary .git in finally and the harness removes its temporary
  project. No consumer repository was used.

### Planned proof reruns

The shared commit funnel changed, so every criterion proof was rerun.
The following runs are on committed head `2604dde085`, use the tests and
filters named in plan.md, and were all read back through `akrogon log`.
The original C1 cases were written by A and pass independently of B's added
regression, satisfying the planned-proof acceptance rule.

| Kept check line | Result |
| --- | --- |
| `check b-repair-c1: 0 implementation/check-b-repair-c1-1794505563517-1484385.log` | 4 pass, including the three original C1 cases |
| `check b-repair-c2-sweep: 0 implementation/check-b-repair-c2-sweep-1794505563707-1484506.log` | 2 pass |
| `check b-repair-c2-baseline: 0 implementation/check-b-repair-c2-baseline-1794505564020-1484599.log` | 5 pass |
| `check b-repair-c2-decide: 0 implementation/check-b-repair-c2-decide-1794505564210-1484760.log` | 1 pass |
| `check b-repair-c3: 0 implementation/check-b-repair-c3-1794505564395-1484832.log` | 1 pass |
| `check b-repair-c4: 0 implementation/check-b-repair-c4-1794505564599-1484916.log` | 1 pass |
| `check b-repair-c5: 0 implementation/check-b-repair-c5-1794505564777-1485020.log` | 1 pass |
| `check b-repair-c6-print: 0 implementation/check-b-repair-c6-print-1794505565000-1485102.log` | 2 pass |
| `check b-repair-c6-baseline: 0 implementation/check-b-repair-c6-baseline-1794505565383-1485223.log` | 13 pass |
| `check b-repair-c6-checkpoint: 0 implementation/check-b-repair-c6-checkpoint-1794505565824-1485463.log` | 1 pass |
| `check b-repair-typecheck: 0 implementation/check-b-repair-typecheck-1794505569334-1484314.log` | hooks:typecheck green |

The proof batch first ran the flock-protected configured setup:
`check b-repair-setup: 0 implementation/check-b-repair-setup-1794505563017-1484319.log`.
The reproduction runs each performed the same setup before their test.
No lockfile or dependency change resulted.

No configured checks or merge_checks ran in this pass. This handoff is to
check.fix, which runs no verify under the skill. F1's known red suite remains
open for A, and ordinary C3–C5 greens do not close F3's missing deliberate-break
captures. Worktree is clean. No temp scripts, diagnostic terminals, grants,
paid/model operations, or operator actions remain.

### Handed to A

- F1: correction of existing test expectations is A-only. Migrate the eleven stderr assertions in `step-commit-retry-ownership.test.ts` to the live reader, preserve ownership assertions, and run the planned `bun test ./.claude/hooks/tests/step-commit*.test.ts` across all four files. Its red evidence is already kept in the initial review.
- F3: C3–C5 lack only proof captures using existing `bun test` cases and `akrogon run-check`, so the criterion-proof capture exception routes this to A. Temporarily remove held_files preservation, reduce liveness to existence, and remove disabled guards, keeping each named red and restored green with every temporary edit reverted.

Requested move: `akrogon phase held-file-list check.fix --slot B`.

Actual result: `moved check.fix` (exit 0).

## check.review re-check — 2026-11-12

Base: `be597f3f52ada2bbd75a888b28b9884eb3e87676`.
Prior reviewed head: `e08bb7c7fa98980008c0d2317529d89e48aa8c78`.
B repair head: `2604dde0854b7a3ea3aa31954138298a31f5a467`.
Reviewed head: `ee56902b25443fecdbceacfdf2300057f65a4b4e`.
Verdict: **ready**.

### Scope and findings

Reviewed only the repair since the prior reviewed head: B's reproduction and
root-retention fix, plus A's `ee56902b25` test migration. A records a fetch
with no rebase and the same base. Independently computed the range-diff:
`check b-recheck-range-diff: 0 implementation/check-b-recheck-range-diff-1794505905814-1528381.log`.
Read back with `akrogon log`: all six original commits match unchanged and
exactly the three repair commits were added. No upstream commits or conflict
resolutions entered the review.

- F1 resolved: all eleven hold assertions now inspect the persistent path
  and reason. The earlier commit, bytes, ownership and checkpoint assertions
  remain intact. The entire planned four-file suite now runs.
- F2 resolved: every normalized unproven source is retained before enumeration
  can fail, and the failed root's diagnostic replaces its original reason.
  The new regression covers later roots within and across sources. The
  previously recorded red/green reproduction and planned C1 proofs remain
  valid because A changed no product code or proof inputs.
- F3 resolved: the three named deliberate-break runs fail on their intended
  behavior, the combined restored run passes, and the repair diff confirms
  every temporary product edit was reverted.

No new defects or Nits. No operator actions remain. No documented behavior
changed in the repair. Reopened the status skill and invoke-contract reporting
description, which still match the command and output wiring. No AREA.md or
lesson file changed.

### Evidence read back

- `check cf-retry-ownership: 0 implementation/check-cf-retry-ownership-1794505745526-1508723.log`: 13 pass.
- `check cf-step-commit-glob: 0 implementation/check-cf-step-commit-glob-1794505753431-1509179.log`: 44 pass across all four planned files, after the final test change and on committed head `ee56902b25`.
- `check db1-strict-preserve: 1 implementation/check-db1-strict-preserve-1794505775577-1510492.log`: C3 loses the entry after the stale snapshot write.
- `check db2-exists-liveness: 1 implementation/check-db2-exists-liveness-1794505779294-1510702.log`: C4 incorrectly drops a staged-only file.
- `check db3-disabled-guards: 1 implementation/check-db3-disabled-guards-1794505784733-1510900.log`: C5 returns held under disabled configuration.
- `check db-restored-c345: 0 implementation/check-db-restored-c345-1794505787167-1511060.log`: C3, C4 and C5 pass after restoration.
- Current configured check: `check cheap: 0 implementation/check-cheap-1794505809501-1511214.log`. Its log identifies reviewed head `ee56902b25443fecdbceacfdf2300057f65a4b4e`, and the check.fix timing records exit 0. The report records the green verify receipt for that head. No known-red cover is needed.

B's earlier criterion-proof table remains current for unchanged proof inputs.
No test/check rerun was needed during this re-check. Worktree stayed clean,
no commit was made, and no covered, live or paid operation was launched.

### Additional Test-Change trailers

The five original trailers remain covered by the initial judgment. The
repair adds these two, both in the final trailer block:

- `b171f65362`: `Test-Change: .claude/hooks/tests/held-files.test.ts review-B F2: recorded partial-finalize-repair.json handoff content-fixture-network-2026-q1-r2-b6 supplies multiple output roots; add a red regression for roots omitted after the first git failure.`
- `ee56902b25`: `Test-Change: .claude/hooks/tests/step-commit-retry-ownership.test.ts brief: stderr-only printHolds removed; hold reporting moved to held_files (review-B F1: expectations contradicted by the removed producer).`

The first adds the required F2 reproduction. The second cites the brief's
explicit reporting change while retaining the existing ownership checks.
Both satisfy the test-path rule and their cited sources.

Requested move: `akrogon phase held-file-list merge --slot B --verdict ready`.

Actual result: `moved merge` (exit 0).




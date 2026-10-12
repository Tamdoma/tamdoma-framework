# Review B: motion-probe-lane

Date: 2026-10-11
Phase: check.review
Base: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`
Reviewed head: `f325a605ce63b8e601bab248aa8471db6e42fbc0`
Verdict: **fix**

## Fixes

### F1. The keep decision has no timing evidence for the rebased core schedule

Source: the real `bun run framework:verify:core` invocation in final
`package.json:165` now runs `test:playback-probe` beside the other lanes.
The report's Rebase section says all six deciding measurements used base
`349c15739585da00e78163c615d080cc279e940f`, before playback-probe became
a core member. Inspection of `implementation/logs/core-before-{1,2,3}.log`
and `core-after-{1,2,3}.log` confirms six direct lane completion lines
before and seven after, with zero playback-probe mentions in every log.
The reviewed schedule has eight direct members.

Consequence today: the move is kept without establishing that it shortens
the longest lane in the schedule that will merge. Another concurrent
browser lane changes the workload and contention. The report's claim that
the unchanged mechanism preserves the timing comparison is an inference,
not the full-core measurement required by brief criterion 2 and standing
design proof C. This is incomplete verification of that criterion, not a
claim that the new schedule is slower.

Required correction: run three full-core measurements per side on the
refreshed revision, retaining playback-probe on both sides and changing
only motion-probe membership. Use the same checkout, dependencies and
release-history refs, with no other heavy workload during the measurements.
Record full lane times, terminal outcomes and medians, then keep or restore
scheduling according to D4. This requires A's live measurement pass, not a
new test or runner.

## Verification evidence

- Read brief, plan, design, implementation report and worker brief before
  inspecting the two-file diff. Debate artifacts are absent as expected
  for `debate: no`. No peer review was read.
- Product diff matches D1 exactly: motion-probe becomes a direct core
  member and leaves rest-a. Playback-probe remains a direct member.
  No motion-probe inputs or runner code change.
- The changed `heavyLanes` expectation uses the existing direct-member,
  duplicate-reachability and union checks. It catches both missing motion
  membership and a second invocation left in rest-a. Plan records the
  deliberate red before the manifest edit. Saved selftest logs show the
  final lane assertion passing with 3670 pass and 0 fail.
- Independently extracted direct lane completion lines from all six
  measurement logs. Longest before: 252.58, 244.61, 254.59 seconds.
  Longest after: 237.26, 232.84, 238.57 seconds. Medians and the 15.32-second
  reduction are correct for the old schedule. All six logs contain one
  successful motion comparison and no nonzero lane exit messages.
- `probe-before.log` and `probe-after.log` both end with the successful
  comparison of probe records against Playwright observations on four
  pages. Each after core log contains exactly one direct motion-probe
  completion, with no motion-probe rest-a member.
- Reviewed saved check logs for parity, contracts, test, test_changed,
  selftest and cheap against the report's commands. Setup output is present,
  parity reports 23 pass / 0 fail, selftest reports 3670 pass / 0 fail,
  contracts reports `contracts: ok`, and no failure signals appear in the
  final check logs. No planned test was skipped or filtered by this diff.
  Existing green checks were not rerun. No merge_checks command was run.
- Opened `docs/reference-index.md`, `.claude/docs/getting-started.md` and
  `.claude/docs/architecture.md` verification sections. No documented
  behavior changed. No AREA.md, lesson removal or merge-check script is
  changed in this diff.
- Motion runner installs fixtures and scratch outside the checkout and
  disposes them on success. The product change reuses Bun's existing
  parallel runner without new machinery.

## Test-Change trailers

`485e6c8c7f0c7026c13dba89cfa0c8054284f81b`:

> Test-Change: .claude/hooks/tests/verify-aliases.test.ts brief what-line (test:motion-probe leaves rest-a and runs as its own core member); heavyLanes gains test:motion-probe and the lane test retitled to seven, no other expectation changed

The path matches `src/test-files.ts`. The brief explicitly requests the
membership change, so the expectation update has a valid source. The
trailer’s title description predates rebase, while the final diff changes
only membership and preserves the base's count-free title. No other old
test file changed and no other Test-Change trailer exists in base..HEAD.

## Nits and operator actions

None.

## check.repair — 2026-10-11

Reviewed both initial reviews for head
`f325a605ce63b8e601bab248aa8471db6e42fbc0`. A records no Fixes. B's F1 is
the only Fix. The head is unchanged and the worktree is clean.

### Handed to A

- F1: requires six live full-core timing runs on the refreshed schedule,
  followed by the criterion-2 keep/revert decision. The check-issue skill
  assigns required live runs to A. Existing proof machinery is present;
  the missing evidence is for the final workload, not missing machinery.

No Fix can be repaired by B in this pass. No code, test, plan or design was
changed, and no commit was created. Existing green checks remain the
evidence for the unchanged head. Full criterion-2 verification remains
open for A. No operator action is open.

## check.review after check.fix — 2026-10-11

Base: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`
Prior and reviewed head: `f325a605ce63b8e601bab248aa8471db6e42fbc0`
Verdict: **ready**

F1 is resolved by the new full-core measurement evidence. There is no
repair code diff, no branch refresh in check.fix and no new Test-Change
trailer. The worktree is clean. Re-check scope is A's new report, plan
implementation notes, worker brief 2 and `implementation/logs-r2/`.

Independently extracted every top-level lane completion from the six
completed logs. Each before log has seven direct lanes including
playback-probe; each after log has eight including playback-probe and
motion-probe. Only the motion scheduling differs, as recorded in the
worker brief and report. The saved lane times match the report table.

Before longest lanes: 320.95, 265.18, 286.39 seconds.
After longest lanes: 255.90, 253.28, 270.74 seconds.
Median: 286.39 → 255.90 seconds, a 30.49-second reduction.
Keeping the move satisfies criterion 2 and D4 on the refreshed schedule.

Each completed core log contains one successful motion comparison and no
failing test or nonzero lane exit. Both standalone probe logs also end in
the successful four-page comparison. This preserves criterion 3, while
the unchanged membership assertions and final after logs preserve
criterion 1.

The two retained invalid logs show playback-probe exiting 1 with no
successful lane completion. They are correctly excluded from the timing
table under the planned complete-Done-set rule. Both sides exhibit this
sibling-lane failure, and the immediate replacement run on each side is
green. No new repair code introduced it. This observation does not reopen
F1 or establish a defect introduced by the repair.

Checked the new parity/contracts check logs and the report's post-repair
proof. Earlier test/test_changed/selftest evidence remains valid on the
identical head. No skipped planned test or changed runner configuration.
No additional rerun or merge_checks command was needed for this
evidence-only repair. No red merge replay is applicable.

No new blocking finding, held Nit or operator action. The report's older
measurement sections are superseded by its dated check.fix section.

## merge — 2026-10-11

Attempt: `3f2c2e78-509c-4f1b-8560-848678768705`
Batch base: `1a9e863f6d84de5ee199fee475bbeac2a75be6f8`
Tested top: `f325a605ce63b8e601bab248aa8471db6e42fbc0`
Applied stack has no carried members. No fetch, rebase or commit made.
All six checks are covered by merge_checks.verify.

Command:

```sh
TMPDIR=/tmp AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Terminal result: exit 0. Saved log:
`implementation/check-verify-1791742073881-917704.log`.
Fast stage: 345.9 seconds, exit 0. Core stage: 265.6 seconds, exit 0.
No failing test markers in the saved log. Removed the run-created
untracked Python bytecode directory under backlink-portfolio scripts;
worktree status is clean afterward. No comparison or advisory failure.

`merged --check --attempt 3f2c2e78-509c-4f1b-8560-848678768705`
returned `ok`. The subsequent merged call returned `moved merged` and
`deployed 1a9e863f6d84..f325a605ce63`. No issue-complete or epic-complete
line was emitted, so no completion broadcast is due.

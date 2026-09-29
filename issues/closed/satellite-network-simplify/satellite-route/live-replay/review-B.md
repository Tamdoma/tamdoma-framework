# Review: live-replay (slot B)

Blind review: I did not read `review-A.md`. I verified every claim below by
running the code or reading the diff, not by trusting the report.

## Verdict: needs-fix

The code is complete, correct, and fully tested. No code change is required.
The leaf still fails acceptance because its core deliverable — the labelled
proof run — never reached the pending gate. C2/C4/C8 are NOT MET, C3/C7 are
mechanism-proven but unbound, and the report marks them so honestly. The
proof override waived single-revision, not the run itself: it requires
"run-18's tree resumed through to the pending human gate", which never
happened (R11 stopped before review re-ran). The operator stop-order halted
work; it did not waive acceptance. Merging now would accept the leaf without
the proof the chart requires before switching (design Q1/B).

## Criterion check (my verification, not the report's)

- C1 run lib + trap: MET. Dirty-refusal, HEAD archive, frozen install,
  env strip (`ANTHROPIC_API_KEY` only as stripped var, never required),
  trap scoped to script spawns (N6). Exercised by 18 runs; trap zero hits.
- C2 stops at pending gate: NOT MET. No run reached it (nearest R11, one
  finding short, review never re-ran after #19/#20).
- C3 fault loop: MECHANISM PROVEN, UNBOUND. Code matches design exactly
  (exactly-one gate assertion, one-file repair holding only the fault page,
  finalize rerun, accepted gate); live twice (R6/R7). No receipt binds it.
- C4 receipt binding: NOT MET. `find .temp/satellite-live-replay -name
  receipt.json` returns nothing. Format + checker consumption proven on temp
  evidence only.
- C5 checker exits 0 iff holds: MET. 23/23 (1 positive + 22 negatives);
  `model-mismatch` comes verbatim from `checkChildTier` per design.
- C6 negatives: MET. 22/22 fixtures exit non-zero with expected names.
- C7 E2E: MECHANISM PROVEN, UNBOUND. Spec unchanged since the R4 pass
  (5/5 green, 5 traces on real render output); formal leg at the labelled
  revision pending.
- C8 same-HEAD components: NOT MET. No single HEAD ran everything.
- C9 runbook + frozen + labelled run: PARTIAL. Runbook lines, package
  script, frozen-install path committed and exercised; the run pending.
- C10 typecheck + verify: MET. Typecheck clean; I ran full `hooks:verify`
  at HEAD: 1947 + 17 tests, 0 fail, all stages PASS. Closes the report's
  "rerun owed".
- Design delegations #12–#20: all match their verbatim scope with a test
  each (suffix match, 4-word gate, pool truth + spread, 1.6.0/1.6.1/1.6.2
  freezes, measured offsets, viewport-first capture, P2 single-slot and
  chrome tolerance, scrolled-verdict removal). Frozen dirs untouched after
  their freeze commit (0 post-freeze touches each). session-trace split is
  behavior-identical for old callers (sync wrapper awaits the same tail).

## Required fixes (the proof chain; none is a code defect)

- REQ1: Resolve #21 first. Byte-identical 4+ word chrome bodies across
  sites WILL trip the #14 repeat gate at build, so any resumed run fails
  until the operator picks a direction (instruction uniqueness vs check
  scope) and content-batch lands it. The report already routes this.
- REQ2: Resume the run-18 tree through to pending `network-human-gate`,
  rerunning only affected stages per the proof override. Proves C2 and
  exercises #19/#20 live for the first time.
- REQ3: Checker exit 0 on the live receipt with all traces present. Binds
  C3/C4/C5-live/C7-formal in one step.
- REQ4: Report the C8 same-HEAD component list and close C9/C10 in
  `implementation/report.md` (C10 evidence: this review's verify run).

Note: REQ1 needs the outstanding operator direction call; REQ2–REQ3 need
live-run authorization (the implement-pass rehearsal stop is still in
effect) plus subscription spend. check.fix cannot proceed without both.

## Suggested (non-blocking)

- SUG1 (cosmetic): `session-trace.ts` `launchSkillSessionAsync` IIFE body
  keeps the old indent level. No behavior impact.

## Test report (run by me at HEAD `b5d232e`)

- `satellite-replay-consumer.test.ts`: 7/7; `check-satellite-live-replay.test.ts`:
  23/23; `satellite-live-replay-batch-phase.test.ts`: 11/11 → 41/41 leaf tests.
- Fix tests: chrome-repeat, variant-assignment, render-page,
  variant-geometry, satellite-site-capture, page-measure: all green
  (69 + 5 across runs, 0 fail).
- `verify-rendered-review.test.ts` (audit suite incl. #12/#16/#20): 5/5.
- `bun run hooks:typecheck`: clean. `bun run hooks:verify`: 1947 + 17, 0 fail.
- Worktree clean; 22/22 negative fixtures present; no receipt exists (C4).

## Files reviewed

`plan.md`, `design.md`, `implementation/report.md` (full), all 27
`live-replay:` commits (scoped by message; base..HEAD is polluted by main
merges), the consumer lib, trap, run script C3 section, checker failure
table, E2E spec, runbook lines, and the #12/#14/#18/#19/session-trace diffs.

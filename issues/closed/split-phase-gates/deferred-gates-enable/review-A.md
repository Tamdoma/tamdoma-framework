# Review A: deferred-gates-enable

Base: `0892ca8e2e395504a1bafdbf727d74a50714faa8`
Reviewed head: `7d7b27ce61070d904311346a6f87ff3d2185361d`
Verdict: `nits`

## Scope judged

Whole diff (`AKROGON_BASE..HEAD`, 5 commits) against plan decisions
D1-D8, the U1-U3 checklist, brief C1-C4, design exclusions, the report,
and live contracts. No AREA.md in the diff. No peer review read (blind).

## Verification evidence

- Reran `bun test --isolate
  ./.claude/hooks/tests/deferred-gates-enable.test.ts` on the reviewed
  head: 16 pass, 0 fail, 65 expects.
- Report's suite evidence re-verified at implement time and consistent:
  live-list 14 pass, replay 5 pass, verification-gates green, full
  selftest 2687 pass / 0 fail, parity exit 0, contracts exit 0.
- Confirmed `verification-gates.json` diff is exactly the four
  `"enabled": false` deletions; no hook, verifier, route, SKILL.md,
  package.json, or subroutine edit (plan D2, design exclusions).
- Confirmed the three `checksums.json` entries equal the files' true
  sha256; unrelated base drift correctly left out.
- Opened `post-build-gate.md` (unchanged): its gate-list procedure and
  generic `enabled`-flag rule describe and cover the flip; the line-290
  sentence stays true. No doc enumerates these gates as off, so no
  documented behavior changed and no doc edit is owed.
- Confirmed no consumer enumerates the fixtures root generically (all
  `hooks/tests/fixtures` readers outside `hooks/tests/` use named paths),
  so the new fixture dir cannot trip merge-time scans.
- Worktree clean at review; zero `issues/` paths on the branch.

## Criterion judgment

- C1: the four real scripts pass through `completeDispatch` (direct
  build-verify, entry-wise live gate entries, fresh published record)
  and through a faithful mechanical run of the doc procedure (live
  list, file order, `${dist_root}` from `built_root`, `process.execPath`
  spawn per gate). Multi-route launch rides on the live-list full-set
  tests, which now include the four. Proven.
- C2: each negative asserts its named functional finding through the
  hook (pending gate id + output) and 3-green/1-red isolation through
  direct runs. The arch break (Check 10 truncation pattern) is the
  content-loss mechanism the brief's "lost content" names. Proven, with
  deliberate-break red evidence for new behavior.
- C3: all-green with the broken stale decoy present (hook), failure
  following the published build when it breaks (hook), and named
  `DIST_ROOT_FOREIGN_BUILD` for all four when pointed at the stale
  build. The decoy sits at the default `dist/` join path while the
  published build is `build/`, which also catches dist-fallback reads.
  Proven.
- C4: static composition-before-architecture index plus the live-list
  exact-order full-file runs (the same gate run). Proven.

Existing-test changes carry brief-C1 citations that hold: the live-list
stub handoff must bind the schema plan input the enabled gate requires,
and the replay recording predates the enablement (re-recording needs a
live Sonnet run unavailable to this leaf).

## Findings

### Nits

- N1: `gate-route-binding-replay.test.ts` hardcodes the four deferred
  scripts out of its exact-order match, so the next enabled-set change
  breaks it again. Reproduction: this leaf's enablement red it (5th
  case). Deferred because re-recording needs a live
  `claude-sonnet-5-5` run and the current repair preserves the
  recording's regression value over the other 11 gates in order.
  Promotes to Fix when another gate add/remove/enable flips that case
  red; the durable repair is snapshotting the record-time gate list
  into the recording and matching against the snapshot.

## Fixes

None.

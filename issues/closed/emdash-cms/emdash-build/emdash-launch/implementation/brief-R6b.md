# Brief R6b: require the go-live project input (B-F10 completion)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur6` (all paths below are relative to it).

## 1. Goal

Close the omission hole in the R6 fix: the crawl/cache/purge proofs must be
unable to pass by omitting `projectRoot` (same bar as B-F8 for first-boot).

## 2. Numbered acceptance criteria

1. `verifyGoLive` with missing or empty `projectRoot` halts with a named
   `CodedError` (`GO_LIVE_NO_PROJECT`) before any domain proof runs; the
   file-header failure-code list names it. No silent skip path remains.
2. The go-live CLI requires `--project` (USAGE exit 2 when missing).
3. All 17 pre-existing `go-live-checks.test.ts` cases pass a scratch
   `projectRoot` plus passing stubs for the new calls (no weakened assertions);
   the 4 R6 cases stay green; a new case proves missing `projectRoot` halts.
4. R1's `route-cli.test.ts` go-live cases pass `--project` and stay green
   (update them in this unit; they live in your worktree at the R1-pick state).

## 3. Read-first list

- This brief; `scripts/verify-go-live.ts` (R6 state in this worktree);
  `test/go-live-checks.test.ts` (stub helpers to extend); `test/route-cli.test.ts`
  (go-live CLI cases); `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-go-live.ts`, `test/go-live-checks.test.ts`,
`test/route-cli.test.ts` (go-live cases only), `subroutines/launch/go-live-checks.md`
(if the command line needs no change, leave it).
Lands first: R1 (already on the lane; this worktree predates the pick — merging
is A's job, keep your diff confined to owned paths).
Prior state: R6 implemented the three proofs with optional `projectRoot`; this
turn makes it required end to end. Do not touch other behavior or tests.

## 5. Do-not, reasons and exceptions

- Do not weaken any existing assertion to fit (extend stubs instead). No exception.
- Do not reintroduce any skip-without-finding path. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: weakened tests hide regressions; silent skips void proofs.
  Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. Dependencies already installed; verify with one direct test run (AC all).
1. Require the input in module + CLI (AC 1, 2).
2. Update all affected tests + add the halt case (AC 3, 4); green.
3. Run section 7 command; amend NOTHING — commit as a new commit on top of the
   R6 commit (`emdash-launch R6b: require go-live project input`); return the id.

Advisory size: about 3 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with pasted green runs of `go-live-checks.test.ts`,
`route-cli.test.ts`, and the section 7 output, plus the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

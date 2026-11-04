# Implementation report: forked-final-reply

Serial-solo run (every wave held one unit). Base `7720675756` (origin/main,
unchanged by refresh — branch was already current); head `9299173af4`.

## Changed files

- `.claude/hooks/scripts/recheck-completion.ts` — the fix. `legacyTerminalEvidence`
  now accepts `inspection.terminal.shape === 'final-reply'` on the no-ledger
  route only when `resolveHandbackOffer` resolves `not-offered`; returns a
  shape-carrying terminal (`evidence`, `lastMessage`) and marks every
  post-inspection refusal with `terminalShape` so `replayDeferred` keeps its
  handback-only reason. `replayForkAttempt`/`replayForkCompletion` take
  `terminal.evidence` and pass `terminal.lastMessage` into the completer's
  fork evidence; `replayDeferred` refuses any non-`'handback'` shape with the
  pre-leaf reason. New file-local `terminalReplyText` re-reads the terminal
  entry's text at `inspection.terminal.index` (no shared type extended).
  Header comment names the final-reply terminal.
- `.claude/hooks/tests/lost-receipt-replay.test.ts` — planning commit
  `0403671fc3`: 7 forked-final-reply criterion cases + `test-ffr-rendered`
  blueprint, `test-rendered-satellite-batch` fixture skill, review-manifest /
  site-review / no-ledger seed helpers. `Test-Change` trailer on that commit.

## Implementation notes

- `trailer-c4b` caught a deviation from the first draft: post-inspection
  refusals need `terminalShape` marking so the deferred route keeps the exact
  pre-leaf reason for every refusal the inspection produced (offered,
  unknown, ended, null-terminal, empty-reply). Refusals before inspection
  (no source, open launches) keep their own reason, as before.
- Fixture note (from planning, stands): `evaluateAttempt` resolves
  `inputs.manifest_path` in the child process's spec root; the seeded
  handoff carries `writeReviewManifest`'s own `/.spec/…` ref.

## Proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1+2 (forked-final-reply cases) | `akrogon run-check --name ffr-criteria -- bun test --timeout=240000 ./.claude/hooks/tests/lost-receipt-replay.test.ts -t "forked-final-reply"` | pre-commit edit | `check ffr-criteria: 0` — 7/7 green |
| 3 (replay suite) | `akrogon run-check --name ffr-regression2 -- bun test --timeout=240000 ./.claude/hooks/tests/lost-receipt-replay.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/pruned-child-replay.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` | pre-commit edit | `check ffr-regression2: 0` — 108/108 (~41s) |
| 1+2+3 on committed head | same command set as ffr-final | `9299173af4` | `check ffr-final: 0` — 108/108 (~41s) |
| configured checks | `akrogon verify` | `9299173af4` | `verify leaf 9299173af4…: green` |

Wall time for minutes-sized commands: each 4-file `bun test` run ≈ 41 s;
`akrogon verify` ≈ several minutes, all sub-commands green.

## Red evidence (planning, recorded in plan.md)

Intended red `check ffr-red-final` (`unresolved: worker transcript does not
end on its own successful handback`); violation reds `ffr-viol-offered`,
`ffr-viol-unknown2`, `ffr-viol-ended3`, `ffr-viol-launch`,
`ffr-viol-lastmsg` (EFFORT_UNVERIFIED), `ffr-viol-deferred` (trailer-c4b
`incomplete-transcript`) — all temp edits discarded before the test commit.

## Limitations

None. No credentials required; no slow or live runs; no operator action.

## check.fix round 1 (2026-11-03)

Handed to A: F1 only (B check.repair; B's verdict was ready, no other
findings). B's assessment is correct and verified in this pass:
`resolveHandbackOffer` returns `unknown` for any unparseable or non-object
nonblank line (effort-evidence.ts:727-739), and `legacyTerminalEvidence`
refuses `unknown` before the indexed reply read. Every transcript reaching
`terminalReplyText` is fully parsed, so its raw non-empty line index equals
the parsed-entries index the inspector records. F1's consequence cannot
occur; repairing it as stated would require weakening the locked
unknown-offer refusal, which is outside this leaf. F1 is withdrawn as
disproven by B's proof (`check b-repair-f1-proof: 0`).

One honest residue fixed: the `terminalReplyText` comment claimed the index
counts non-empty lines, which is the misjudgment that produced F1. The
comment now names the real invariant — index counts parsed entries;
alignment is guaranteed by the offer gate upstream. Commit `3cc2506a7`,
comment only.

No plan correction needed: plan.md's D3 implementation note does not assert
the wrong indexing claim.

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1+2+3 | `bun test --timeout=240000 ./.claude/hooks/tests/lost-receipt-replay.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/pruned-child-replay.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` | `3cc2506a7` | `check ffr-fix-final: 0` — 108/108 (~43s) |
| configured checks | `akrogon verify` | `3cc2506a7` | `verify leaf 3cc2506a7…: green` |

Prior reviewed base `7720675756`, prior reviewed head `9299173af4`; handed
off base `7720675756`, handed-off head `3cc2506a7` (diff is the comment
change only).

## check.fix round 2 (2026-11-03) — merge handoff M3

Branch state on entry: worktree clean at `26fb14ce` (command-applied rebase
onto `5d509bb6`; `git range-diff` per review-B.md shows the three leaf
commits unchanged). No edits made this pass.

Rejected runs recorded in review-B.md:
- `057ecca6` on top `26fb14ce`: `bun run framework:verify` exit 1 — M1
  (ffmpeg download flake in capture-failure-mode), M2 (design-prep 5 s
  timeout). Both green on retry `1ab2d44c`.
- `1ab2d44c` exit 1 — M3 `test:variant-parity` fixture
  `fail-fallback-never-runs` red; known-red judged `fail` (base green).
- Rejected base `5d509bb6`, rejected head `26fb14ce`, failing output in the
  kept logs B cites.

Reproducing command (B's narrow command): `akrogon run-check --name
ffr-merge-parity-repro -- bun run test:variant-parity` on `26fb14ce` →
`check ffr-merge-parity-repro: 0`, all fixtures PASS including
`fail-fallback-never-runs`. The narrow rerun is green → no repair; M3 was a
third unrelated flake (runner/browser timing), consistent with M1/M2's
disposition.

Proof on the rebased head:

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1+2+3 | 4-file replay suite | `26fb14ce` | `check ffr-merge-replays: 0` — 108/108 (~52s) |
| configured checks | `akrogon verify` | `26fb14ce` | `verify leaf 26fb14ce…: green` |

Rejected/handed-off base `5d509bb6`, handed-off head `26fb14ce` (same tree
as the rejected top).

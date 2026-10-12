# Implementation report: checkout-sensor

Base: `7100f918cd8bcc3af89b92d063aec9e89bac4ecf` · Head: `93fb5c6ac` · Branch: `checkout-sensor` · Mode: subagents (2 units, 2 waves)

## Changed files

- `.claude/hooks/scripts/checkout-guard-shared.ts` (new, U1 `18e970d78`) — built-ins-only module exporting `describeChildFailure`, `runGuardedChild`, `sweepGuardLanes`, `snapshotIgnoredEntries` (+ private `isScratchExcluded`/`walkIgnoredDir`/`SCRATCH_EXCLUDED_SEGMENTS` moved verbatim).
- `.claude/hooks/scripts/run-with-root-state-guard.ts` (U1) — calls the shared functions; sentinel snapshot, `describeViolation`, `--`/`--check-scratch` parsing, paths/consumer imports, output strings and exit logic unchanged.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` (U1 `18e970d78` + A `d3845bc37`) — `sandboxGuard` rewrites the new `'./checkout-guard-shared'` specifier; the destructive-child fixture copies the shared module beside the guard (M1 repair).
- `.claude/hooks/scripts/run-with-checkout-guard.ts` (new, U2 `7f5311437`) — `detectRepoRoot()` root, lane sweep, porcelain `-z` snapshot (tracked: sha256 content hash per changed-path, `deleted` marker; untracked: `??` rows `-uall`, rename's second NUL consumed; `.spec`: filesystem walk; ignored: `snapshotIgnoredEntries`), before/after diff, `[checkout-guard]` diagnostics, git-read failure throws with command/cwd/exit/stderr, sentinel-style child exit handling.
- `package.json` (U2) — `hooks:selftest` → `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests`.
- `.claude/hooks/tests/run-with-checkout-guard.test.ts` (plan commit `e00699877` + A correction `93fb5c6ac`) — `.spec` case paths via `repo.root` after the hermeticity classifier red; no expectation weakened.
- No docs needed updating (plan: none affected; verified — AREA.md names commands not wrapper scripts).

## Wave outcomes

- U1 `0704329bc` → cherry-picked `18e970d78`. One mismatch (M1): destructive fixture didn't copy the new shared module; brief criterion 3 was too narrow — brief revised (one `copyFileSync` permitted), A repaired at `d3845bc37`, suite 35/35 green.
- U2 `0e2dc150` → cherry-picked `7f5311437`. All 10 planned tests green, root-state-guard 35/35 green, typecheck clean, worker test_changed exit 0. No mismatches.

## Commands run (A)

| Command | Result | Wall time |
|---|---|---|
| `bun test run-with-checkout-guard.test.ts` (post-land) | 10 pass / 0 fail | 1.1s |
| `bun test run-with-root-state-guard.test.ts` | 35 pass / 0 fail | 2.2s |
| `bun run hooks:typecheck` (workers) | clean | seconds |
| checks `parity` | exit 0, 23 pass | ~3s |
| checks `contracts` | exit 0 (24 pre-existing `outputs_written` warnings in test-audit-backlink-portfolio fixtures) | ~10s |
| checks `test` | exit 0 | ~15s |
| checks `test_changed` | exit 0 | ~15s |
| checks `cheap` | exit 0 | ~2m |
| checks `selftest` first (`selftest-first.log`) | exit 1: 3645 pass / 3 fail | 7m24s real |
| single-file retry (`selftest-retry.log`) | exit 1: 17 pass / 3 fail (first logged retry) | 139.65s |
| `akrogon base-run --base 7100f918c… -- bun test capture-failure-mode + hermeticity` (`base-fdc1fea1…log`) | exit 1: 18 pass / 2 fail | ~62s suite |
| checks `selftest` final on `93fb5c6ac` (`selftest-final.log`) | exit 1: 3646 pass / 2 fail — only the 2 known-reds | 394.69s test time |

## Criterion → proof

1. Tracked change fails naming path (incl. pre-modified): `a child write to a tracked file…`, `a second write to an already modified…`, `a deleted tracked file…` — green.
2. New untracked file fails naming path (incl. inside new dir): `a new untracked file fails…` — green, `fresh/nested/deep.txt` named.
3. New `.spec/` file fails naming path: `a new file under .spec/…` — green.
4. Clean run passes child exit; pre-existing drift not blamed; ignored write fails: `a clean child exit…`, `pre-existing drift…`, `a new ignored file fails…` — green.
5. Failed git read fails naming command + error: `a failed git read on the checkout…` — green (non-git root, `git status` ENOENT fatal surfaced).
Design verification `hooks:selftest` passes on the leaf head under the new guard: ran; the only failures are the 2 known-red fixture copies — the guard itself reported zero checkout violations (no `[checkout-guard]` lines in `selftest-final.log`).

## Red disposition

`compare-selftest.md`: 2 known-red units (`capture-stage-4-pitch --case accept` ×2 — missing `issues/chart/...` fixture in every worktree incl. base-run sparse checkout), 1 unit was `new` and is now fixed by `93fb5c6ac`, plus 5 plan-phase reds that did not reproduce (inconsistent). Comparison record passed via `--compare` on phase move.

## Known limitations

- Ignored-file and `.spec` deletions are unobservable by design (creation-only rules).
- `snapshotIgnoredEntries` swallows git errors (empty set); the git-failure criterion is carried by the tracked/untracked porcelain reads, which throw.
- 2 known-red units keep `selftest` exit 1; unrelated to this leaf (fixture copied from `issues/` which no worktree materializes).

## Unverified criteria

None — every done-criterion has a green proof; the `selftest` check's only reds are known-red per the comparison record.

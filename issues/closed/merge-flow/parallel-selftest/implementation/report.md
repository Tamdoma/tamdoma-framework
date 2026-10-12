# Implementation Report — parallel-selftest

## Delivered

`hooks:selftest` now runs `bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests` under the checkout guard, with the committed timings file ordering the suite. Three consecutive configured-check runs pass (104.9s, 133.4s, 93.4s wall). No test edits assertions; isolation fixes only.

## Verdict: KEEP

Controlled before/after measurement, re-recorded under check.fix after review F1 found the first baseline unverifiable:

- Baseline revision `6c1869090`, a detached-worktree commit whose entire diff vs reviewed head `af9dc7daf` is exactly the measurement treatment: `hooks:selftest` sequential again (revert of wiring `1dda0b16e` + guard-test expectation `577acd5ee`), no committed timings file, and no `parallel-selftest-exit.test.ts` (that proof cannot run against the sequential line; it is added back by the wiring diff, not by measurement noise). Isolation fixes are identical on both sides, so test-count parity holds: baseline suite = 3670 tests/249 files is the expected one-file delta vs the 3672/250 on the parallel side.
- Baseline run (log `implementation/baseline-verify-6c1869090.log`, same machine, private TMPDIR `/tmp/ps-base-run.4XaQ`, pinned `node_modules/.bin/bun`, complete both stages): `fast` 381.7s + `core` 255.6s = **637s**.
- After run on reviewed head `af9dc7daf` (log `implementation/review-B-parallel-verify.log`, `verify-stage` lines, complete): `fast` **124.4s** + `core` **290.7s** = **~415s**.
- Fast stage ~3.1× faster; overall verify ~1.5× faster. Keep condition (faster before/after, same machine, equivalent tree apart from the named wiring diff) met.
- Reconstruction recipe (recorded for audit): `git worktree add <dir> af9dc7daf && git revert --no-commit 577acd5ee 1dda0b16e 445a5a7b5 && git commit`.

Criterion 2: `parallel-selftest-exit.test.ts` is green — forced-failure case exits non-zero, committed timings parse, the flag is on the script line (asserted by `run-with-checkout-guard.test.ts` updated expectation).

## Commits (chronological)

- `445a5a7b5` new proof test (red first, committed before product code)
- `94adebb8b` step-commit: run batch-lane/inject-context inside the copied fixture tree (live `.claude` race)
- `ce59a3f16` prereq-fails: in-child preload deny instead of live stage-1 rename
- `622af70a9` validate-handoff-schema: private repo root for SKILL.md swaps
- `6ece95cba` batch-scripts: private `.claude` copy for the lane run
- `a2a57f2ef` handoff-fit: copied validator closure
- `997f724a4` csp-spine: stage-5 roots pinned to scratch
- `986a7171a` unit-outcome-consumers: spawned argv under scratch repo root
- `f9643b629` scratch-writer-isolation: TMPDIR parent at /tmp (sun_path limit)
- `e3ba14c8b` csp-spine: drop double-dispose afterAll
- `45e94c544` batch-size-fit: fat-library fixture inside the copied tree
- `1dda0b16e` wiring: `--parallel=8 --timings` + committed timings + docs
- `577acd5ee` checkout-guard test expectation tracks the new script line
- `ab1b7da90` run-fixtures: mirror `cast-satellite-status-report/data/` into scratch
- `68ea710cc` inject-context: missing-subroutine case on a private copy

All test edits carry `Test-Change:` trailers citing the parallel-run observation.

## Notes

- N=8 chosen over 32: per-file timings showed the makespan is bound by the slowest file (`scratch-writer-isolation` ~98s); raising N to 12 bought ~4s in a trial and 32 gained ~24s at much higher contention, so the conservative `cores/4`-scale value was kept.
- One flake (`capture-review` case, session-trace exit-0 misread) was classified `inconsistent` after a green sequential counterpart run — probe bug in un-owned `.claude/workflow/scripts/lib/session-trace.ts` (`/proc` stat loop can break before `proc.exitCode` populates); fix belongs to its owner. See `compare-selftest.md`.
- Sequential run never exposed the races because each mutator restored its target quickly; parallel scheduling widened every collision window.

## check.fix round 2 — merge-verify race repairs (F2)

Merge attempt `7246e583` on integrated base `f325a605` (top `fc096feb`) red: `page-line-missing` rewrote the live `write-batch/SKILL.md`, racing `context-page-cli`. Repairs on leaf head `22a415b3a`:

- `69a3b9b5d` `page-line-missing.test.ts`: mutation runs inside a private `.claude` copy (red-before: integrated selftest `(fail) inject-context: worker write-batch has 0 inject lines`; green-after: both contract + missing-file tests pass).
- `929ba83b0` `slot-render.test.ts`: `_test-slot-*` skill dirs created in a private copy — same class, found by the first replay (`merge-verify-rerun-red-slot-render.log`, `(fail) each scan root is walked exactly once` / ENOENT on `_test-slot-zero/SKILL.md`).
- `22a415b3a` `verify-variant-parity.ts` (product script): `--self-test` artifact root moved from checkout `.temp/` to `os.tmpdir()` mkdtemp — it polluted the live checkout while parallel `hooks:selftest` guards ran (`capture-verify` gained `homepage-variant-process`; `verify-offer-tracking` tripped the same watcher).

Required replay evidence — rejected run: base `f325a605`, top `fc096feb` (B's `merge-verify-console.log`); rerun: base `f325a605`, head `50bccfcb5` (leaf range + three fixes replayed on the same base, tree-equal apart from upstream's own commits), `framework:verify` **green** — `fast` 89.9s + `core` 242.3s, log `implementation/merge-verify-rerun-green.log`.

## check.fix round 3 — repeated F2 repairs

B's re-check found the same mechanism still reachable in three more places (plus one probe bug):

- `b87236b1f` `prereq-fails-repair.test.ts`: the recording-absence proof now runs in a private `git init` root — it had been `rmSync`-ing the live `variant-count-proofs` recordings dir while capture-failure-mode checkout assertions ran.
- `6b996f8a7` `deliverable-notice.test.ts` + `deliverable-verification.test.ts`: module-load `mkdtemp` moved from `process.cwd()/.tmp` to `os.tmpdir()` — an empty `.tmp/` dir showed up as `?? .tmp/` and tripped `dirty-worktree` refusals in capture cases.
- `c007b8f35` `session-trace.ts` (product): the `/proc` liveness poll now waits up to 5s for `proc.exitCode` after the child is gone, instead of misreading a reaped child as exit 0 — the third observed flake of that bug, which kept breaking criterion-1 sequences.
- `d789cff75` `run-fixtures.ts`: the two drift swaps now run `runDryRun` inside a fully private copied module graph (`cast-drift-`), fixing the residual live `data/` writes the earlier mirror didn't cover.

Required evidence (round 3):
- Three consecutive configured selftests on head `d789cff75`: green — `implementation/selftest-post-f2-{1,2,3}.log` (100.1s / 131.5s / 92.0s).
- Integrated replay: base `f325a605`, head `f9082debe` (leaf range + round-2/3 fixes). `framework:verify` first attempt red on `test:playback-probe` CDP `Runtime.evaluate` timeout — a load flake with no shared-state cause (`implementation/merge-verify-run9-playback-flake.log`; the lane alone passes in isolation). Retry of the same command on the same tree: **green** — fast 90.5s + core 244.8s, `implementation/merge-verify-rerun-green-2.log`. Per the comparison protocol the unit is `inconsistent`.

## Residual risks

- New shared-state writers can still be added by future tests; the checkout guard catches live-tree writes, in-temp collisions would need a new sweep.
- `session-trace.ts` probe bug (above) may flake `capture-review`/`driver` cases under load.

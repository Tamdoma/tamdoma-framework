# Review A: recording-consumers

Base `35bd4ce02db82187c70f687f8e65d9fcc378eecf`, reviewed head `83c3750ec`.
Reviewed: full diff `base..HEAD` (33 files, ~3000 insertions), plan.md incl. implementation notes, design.md, implementation/report.md.

Docs: no AREA.md or doc file in the diff; plan's doc-checklist says none needed (verified — no doc describes the old rsync/keep-consumer behavior; header comments updated in-file).

## Verdict: fix

## Fixes

### F1 — `fail()` calls `process.exit(1)` inside `try`, skipping `consumer.dispose()` in `finally` (10 files)

Realistic source: real user action — any mid-run failure in a converted driver (e.g., `capture: worker did not write …`, `checkChildTier failed`, a flaky `claude -p` session). These scripts call `fail()` for ordinary error exits dozens of times.

Consequence today: `process.exit` inside the `try` bypasses `finally`, so `consumer.dispose()` never runs. The lane's consumer folder still holds the full built tree (hundreds of MB) when the driver exits — violates done-criterion 1 ("on success or failure, its lane's consumer folder holds no files") for the failure half of every affected driver. The crash sweep reclaims it later, but the contract (and the leaf's dispose-in-finally mechanism) is broken on exactly the path it was added for.

Files (each `fail` exits via `process.exit(1)` inside a `try` region that wraps `consumer.dispose()`):
- `.claude/workflow/scripts/run-shape-inline-trace.ts` — `fail` :141-144, calls inside try at :281,:285,:296,:304,:307,:311.
- `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts` — `fail` exits (:44); `try`/`finally dispose` at :157+.
- `.claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts` — :47; three `syncConsumer()`+try sites.
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` — :71.
- `.claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts` — :44.
- `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts` — :63.
- `.claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts` — :55.
- `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` — :65; top-level try at :492.
- `.claude/hooks/tests/fixtures/video-intake/scripts/record.ts` — :73.
- `.claude/hooks/tests/fixtures/writer-proof/scripts/capture-writer-proof.ts` — :45.

Repair: make each `fail()` throw (as `composition-spine/capture.ts` and `run-excluded-worker-proof.ts` already do — `composition-spine` was converted correctly in this same leaf, this is the shared-function fix), and add a top-level `try/catch` where the dispatch needs one to preserve printed failure text (`csp-spine` etc. have bare top-level `await stageN(); else fail(...)` — a thrown error becomes an unhandled rejection; wrap like `composition-spine`'s `if (import.meta.main) { try { … } catch { console.error; process.exit(1) } }`).

Test note: the defect is mechanical and consistent across all ten files; a per-driver failing-run test is impractical (live sessions). Evidence after repair: `grep -n "function fail" -A 3` shows `throw` in all ten, plus one scripted check that a `throw` in `main` reaches `finally` (e.g., run `capture.ts --stage bogus` against a scratch ROOT and assert the consumer dir is empty — or code-review per file since the pattern is identical).

## Nits

- N1 `schema-spine/capture.ts` retains `consumerBusy()` (`pgrep` idle-wait, ~:250) and `requireConsumerIntact()` (~:263) — foreign-session detection written for lock-free rebuilds; under the held lane flock a foreign builder can't wipe the consumer, so the 60s idle wait can only fire on a pre-lock orphan `claude -p` leftover. Deferred: it only costs a wait, and removing it needs a live-rerun to prove no regression. Promote if a future run shows spurious "consumer stayed busy" failures.
- N2 `run-variant-count-proofs.ts` keeps a filtered porcelain pre-check (:824-834) that the builder's `DirtyWorktreeError` now duplicates (stricter — no `recordings/`/`.temp/` filter). Deferred: it produces a friendlier message and exits 2 before building; promote only if operators hit confusing dirty-tree errors for staging outputs.
- N3 `run-excluded-worker-proof.ts` calls `consumer.dispose()` inside `try` (:374) *and* in `finally` — harmless (idempotent), slightly redundant. Cosmetic.
- N4 `sweepAbandonedLanes` leaks its `tryLaneLock` fd if `emptyDirContents` throws mid-sweep (no try/finally inside the loop). Consequence today: fd released at process exit anyway; the error propagates correctly. Cosmetic.

## Operator actions (non-gating)

- First run on a lane without a `~/.claude.json` trust entry fails with `ConsumerTrustError` (read-only check, per design). Verified existing entries cover all current main-checkout lanes except `excluded-worker-stop` and `consumer-csp-spine` (which exist only under other worktrees). Operator action when first needed: run `claude` once at the named path and accept the trust dialog, then rerun. Does not gate any done-criterion in this pass (all criteria carry automated proof).

## Evidence

- `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts ./.claude/hooks/tests/recording-driver-inputs.test.ts` — 9/9 pass (report).
- `bun run hooks:selftest` — 3512/3512 pass (report log `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/selftest2.log`).
- `bun run hooks:parity` 23/23, `bun run contracts:verify` ok, `hooks:typecheck` clean (report).
- `git archive HEAD ':!issues' | tar -t | grep -c '^issues/'` → 0 (re-verified live).
- Greps verified by reviewer: all 17 drivers call `dispose()`; zero `--no-rebuild`/`--keep-consumer`/`acceptConsumerTrust` leftovers; `fail()`-exits-inside-try confirmed at the cited lines in all 10 F1 files.

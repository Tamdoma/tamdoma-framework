# Implementation report: recording-consumers

Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf` (AKROGON_BASE)
Committed head: `83c3750ec` on branch `recording-consumers`
Mode: delegated (`implement: subagents`), 7 units in 3 waves, all commits cherry-picked onto the lane.

## Changed files and reasons

Wave 1 — builder (U1, worker commit `a866c771f` → lane `c63e03afc`):
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `git archive HEAD ':!issues'`; process-lifetime mutex replaced by releasable `LaneLock` (`acquireLaneLock` blocking, `tryLaneLock` `LOCK_EX|LOCK_NB`); `sweepAbandonedLanes(parentDir)` iterates `*.flock` files, empties free lanes, skips held ones; called at builder start; post-lock build wrapped so failure empties the dir and releases the lock; `AcceptanceConsumer` gains `dispose()` (empties dir, releases lock, idempotent).
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — fixture commits `issues/note.txt`; 5 new cases (issues/ exclusion, dispose idempotency + builder-start sweep, trust before/after dispose, failed-install cleanup, direct sweep incl. held-lock skip).

Wave 2:
- `.claude/hooks/scripts/run-with-root-state-guard.ts` (U2, `b0f2d771` → `2021b139e`, amended `83c3750ec`) — `sweepAbandonedLanes` before `spawnSync`, scoped to `<CLAUDE_PROJECT_DIR>/.temp/proof-34b` with `dirname(CONSUMER_ROOT)` fallback (see fix below).
- `run-context-acceptance.ts`, `record-composition-spine.ts`, `record-mockup-bundle.ts`, `record-mockup-video.ts` (U3, `d6fe2d72` → `9e156b787`) — `dispose()` in `finally`; `--no-rebuild` removed; `record-composition-spine` splits `ensureConsumer` into `buildConsumer()` + `rematerializeConsumer()` (a second build under the held lane flock would self-deadlock); `fail()` throws so `finally` runs.
- `run-variant-count-proofs.ts`, `check-variant-count-proofs.ts`, `run-shape-inline-trace.ts`, `run-excluded-worker-proof.ts` (U4, `d75c56e1` → `38c3ba5d7`) — `--keep-consumer` + pgrep busy-wait removed; `dispose()` in `finally`; excluded-worker replaced its `cp -a` `buildConsumer` with the builder (also removed `PROOF_ALLOW_DIRTY` and `acceptConsumerTrust`); `CLAWBACK_DIR` conditional kept (now a no-op, per plan R4).

Wave 3:
- Ten `run-*-proof.ts` drivers (U5, `7f0284a9` → `3b6c2580e`) — `dispose()` in `finally`, `process.exit` → `exitCode`/`return` where needed so `finally` runs; `run-internal-gate-function-proof.ts` `consumerStageValid` deleted (consumer reuse contradicts dispose-always; `runStageValid` output caching kept).
- `composition-spine/scripts/capture.ts` + new `.claude/hooks/tests/recording-driver-inputs.test.ts` (U6a, `e375d948` → `d52c57f0d`) — builder + `finally` dispose per stage; stage-10 staging exported (`stage10Inputs`, `seedStage10Consumer` copies staged inputs into the consumer's recordings path since the archive is committed-HEAD only); `import.meta.main` guard; `fail()` throws.
- Nine fixture drivers (U6b, `27b982eb` → `0c29cdf3a`) — csp-spine, declared-surfaces, finished-site-review, gate-route-binding, image-slot-assignment, motion-probe-judgment, schema-spine, video-intake, writer-proof: rsync/`cp -a` + `acceptConsumerTrust` + install replaced by `createAcceptanceConsumer` + `finally` dispose; lane-scratch wipes kept.

A's direct lane fixes:
- `8316f3db3` — `run-excluded-worker-proof.ts` `fail()` (18 call sites inside `try`) called `process.exit(1)`, skipping `finally`; now throws with top-level `proof:` catch. `record-composition-spine.ts` `buildConsumer` disposes if `rematerializeConsumer()` throws.
- `83c3750ec` — root-state-guard: the copied-into-fixture module resolved `dirname(CONSUMER_ROOT)` = the **real** `.temp/proof-34b`, so sandboxed test runs would have emptied live lanes (their `.flock` files are free); sweep now targets `<CLAUDE_PROJECT_DIR>/.temp/proof-34b` and falls back to `dirname(CONSUMER_ROOT)` when unset (real invocations). Guard test fixture copies `context-acceptance-consumer.ts` into the fake root and gains a planted-free-lane sweep assertion.

## Commands run (results pasted)

Setup + checks (`flock` variants as configured):
- `bun install --frozen-lockfile` — 619 packages, 2.31s.
- `bun test ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts ./.claude/hooks/tests/recording-driver-inputs.test.ts` — **9 pass, 0 fail** (~2s).
- `checks.parity` (`bun run hooks:parity`) — **23 pass, 0 fail** (1.3s).
- `checks.contracts` (`bun run contracts:verify`) — **ok** (pre-existing warnings in test-audit-backlink-portfolio docs only, 0.5s).
- `checks.test` (parity + contracts) — **green** (3.1s).
- `checks.test_changed` with `AKROGON_BASE` — **green** (3.3s).
- `checks.selftest` (`bun run hooks:selftest`) — **3512 pass, 0 fail**, 234 files, **197.4s** (~3.3 min). First run had 1 failure: `root-state-guard > destructive child` (fixture couldn't resolve the new import); fixed by the `83c3750ec` commit, rerun green.
- `bun run hooks:typecheck` — clean.
- `git archive HEAD ':!issues' | tar -t | grep -c '^issues/'` — **0** entries.
- Greps: zero `no-rebuild`/`keep-consumer` hits, zero `acceptConsumerTrust` in proof-34b drivers, every driver calls `dispose()`.

Logs: `/tmp/akrogon-1000/recording-consumers-ae8dc99fbced/selftest2.log` (green run), `selftest.log` (first red run, root-state-guard fixture).

## Done-criterion → evidence

1. Consumer empty after any driver run — `dispose()` in `finally` in all 17 drivers + disposer test case; failure paths verified by `fail()`→throw fixes.
2. No `issues/` in consumer — archive test case + `git archive ... | grep -c issues/` = 0.
3. Stage inputs resolve under recordings dir — `recording-driver-inputs.test.ts` (2 cases: staged inputs under `recordings/`, seed copy targets consumer `REC_REL/stage-10/inputs`).
4. Removal only under held flock — lock tests (serialization, kill-releases, held-lock sweep skip, `dispose` releases).
5. Trust on same path — `checkConsumerTrust` before/after dispose test; all lane paths unchanged.
6. Failed build → empty + lock released — bun-shim-fail test case.
7. Crash leftover swept by next builder or guard run — sweep test cases (free emptied, held skipped) + guard sweep case in `run-with-root-state-guard.test.ts`.

## Known limitations / notes for review

- Live `claude -p` drivers were not executed (forbidden by sub-briefs; operator exercises them). Static + test evidence covers the criteria.
- First run on a lane lacking trust entry now fails closed with `ConsumerTrustError` (read-only trust, per design — the old `acceptConsumerTrust` auto-approve is gone). `excluded-worker-stop` lane: `.flock` exists but no `.claude.json` entry was confirmed; first run may need one operator trust approval there.
- All former-rsync drivers require a committed worktree (`DirtyWorktreeError` otherwise) — the design's committed-HEAD rule. writer-proof `--extract` likewise needs writer outputs committed (consumer-relative `spec_path` into recordings).
- `run-internal-gate-function-proof.ts` `consumer-build` manifest now always records a fresh build (was skipped when cached); `runStageValid` output caching unchanged.
- `hooks:selftest` deletes `.claude/skills/test-bsf-scripts-batch/SKILL.md` in the worktree as a side effect (observed twice; restored both times — it is not part of the diff). Not caused by this leaf's diff.
- `check-variant-count-proofs.ts` `CLAWBACK_DIR` copy is now a permanent no-op (conditional kept intentionally, plan R4).

## Unverified criteria

None beyond live-run exercise noted above; all 7 criteria carry automated proof.

## Lessons

None added (no reusable mechanism beyond repo-known patterns; the selftest SKILL.md deletion is a suite side effect worth an issue seed if it recurs outside this leaf).

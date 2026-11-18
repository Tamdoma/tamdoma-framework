# Review A — blind-capture-consumer

Base: `35456f79a5c7041873f12370771a4e7d79734ca3`. Reviewed head: `808cc87182` (report/verify receipts on `754dae3a26`; `808cc87182` is the trailers-only commit, no code change).

## Evidence

- `git diff 35456f79a5...808cc87182` read in full: 7 commits — test proofs, `consumer-exclusions.ts` + both builders, `seedTechPack` driver-side, `seedFamilyConsumer`/`seedStage6Consumer`, 17-file strip-list deletion + `LANDING_FIXTURE_SOURCE` repoint, cadence-test correction, lesson retirement, trailer commit.
- `akrogon verify` receipt on `754dae3a26`: green; report `check-<name>-*.log` files match the committed runs (13/13, 10/10, 1/1, 4/4, 12/12 green; chart-grep clean).
- Spot-verified on the head: `git archive HEAD -- . ':(exclude)<each dir>'` drops the named trees; `bunfig.toml` preload `.claude/hooks/tests/harness/spec-sandbox-preload.ts` is kept (not under `fixtures/`); `init-preload.ts` kept; all `git archive` consumer builders in the repo go through the two patched libs (`schema-spine` and all `capture-*` drivers call `createAcceptanceConsumer`; replay/cadence/live drivers call `createReplayConsumer`).
- Old-vs-new coverage: every path the deleted lists (`REPLAY_TEST_RELS`, `LOCAL_TEST_RELS`, `SPINE_TEST_RELS`, `STRIP_RELS` ×7, `TRIAL_MACHINERY`, `CAPTURE_MACHINERY`) removed is covered by the new dirs + `**/*.test.*` glob + verbatim rels — `pilot-trials`/`satellite-update-replay` fixtures sit under `.claude/workflow/scripts/fixtures`; `satellite-live-replay-batch-phase.test.ts` etc. by the glob. New exclusions are a superset; nothing kept is newly dropped.
- `grep` for `REPLAY_TEST_RELS|TRIAL_MACHINERY|CAPTURE_MACHINERY|STRIP_RELS|LOCAL_TEST_RELS|SPINE_TEST_RELS`: zero hits. `issues/chart` in `.claude/`: only comments and test assertion-message/data strings, no `.ts` input path. No `capture-child-reads-replay-test` line in `LESSONS.md`; `Applied 2026-11-18` record appended to the history file.
- Lesson-retire rule met: the mechanism is stopped on every reachable path — the exclusion happens inside the archive call, before any session, for both consumer builders, so no caller can build an unexcluded consumer; removal exit, not a per-caller guard.

## Criterion check

1. Excluded classes absent, kept paths present: proven by the new `makeJudgeRepo`/`EXCLUDED_JUDGE_RELS`/`KEPT_CONSUMER_RELS` cases in `satellite-replay-consumer.test.ts` and the expanded `context-acceptance-consumer-lock.test.ts` case; deliberate break is the list itself (single source).
2. Replay refusal names the destination and leaves stale bytes (new test); acceptance rebuild drops a planted stale excluded file (new test). Existing lock/crash-recovery cases still pass.
3. Couplings: `offlineLedgerInitSpawn` resolves the kept init-preload inside a built consumer; `seedFixtureNetwork` unchanged (reads `FRAMEWORK_ROOT`); `seedTechPack` materializes a real pack in a `.claude`-less scratch consumer (new test); `seedFamilyConsumer`/`seedStage6Consumer` land `FAMILY_REL` + stage-2 `REC_REL` inputs (new tests). All offline; no paid call.
4. No per-driver strip list remains; `run-satellite-cadence-capture.test.ts` reads `CONSUMER_EXCLUDED_*` and asserts repo membership (plus a verbatim machinery sub-list — appropriate as the drift guard).
5. `capture-shared.ts` names no `issues/chart/` path; `LANDING_FIXTURE_SOURCE` now points at the committed `landing-inputs/` tree; remaining hits are non-input text.
6. `LESSONS.md` line removed with the `Applied` record appended.

## Fix

None.

## Nit

- **N1 — destination-is-a-file in `createReplayConsumer`:** a path that is a file at `<evidence>/consumer` throws a raw `ENOTDIR`/`readdir` error rather than the named refusal. The criterion's scenario (leftover content) still names the path in the thrown error; only the error shape differs. Promoted to Fix only if a real caller hits it.
- **N2 — kept scripts importing excluded modules:** `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` imports `lib/satellite-trial.ts` and `write-satellite-publish-cadence/test/run-real-inputs.ts` imports `lib/satellite-trial.ts`'s `restoreSnapshot`; both are kept paths whose import now fails inside any consumer. For live-replay consumers this was already true (old `TRIAL_MACHINERY`/`CAPTURE_MACHINERY` deleted the same lib); for acceptance consumers it is new. No current capture driver invokes those scripts inside the consumer — a Nit; promoted if a real session does.
- **N3 — redundant runtime deletions left behind:** `image-slot-assignment/scripts/capture.ts` still `rmSync`s its replay tests + `FIXTURE_REL` and other drivers keep `.env*` sweeps; the archive exclusion makes the test/fixture deletes no-ops (the `.env` sweep was already separate). Dead-but-harmful-no lines, deferred cleanup, not a defect.
- **N4 — cadence test duplicates the verbatim machinery list** as a string next to `CONSUMER_EXCLUDED_RELS`; intentional drift guard for criterion 4, recorded as a deliberate duplication.

## Docs

No `AREA.md` in the diff. Changed behavior (consumer exclusion classes) is described by `consumer-exclusions.ts`'s header comment and the updated doc-comments in both builders and `capture-shared.ts`; no docs page describes the old per-driver strip lists, so no documented behavior is now wrong. `learnings/LESSONS.md` not used as review input.

## Verdict

ready

# Review A: capture-local-keeps-step-output

Base `b130ccd36b`. Reviewed head `e96735d43d`. Diff: `capture-local.ts`, `capture-failure-layouts.test.ts` (local case), new `capture-local-staging.test.ts`, `local/README.md`.

## Verification

- `akrogon run-check --name review-a-staging -- bun test ./.claude/hooks/tests/capture-local-staging.test.ts ./.claude/hooks/tests/capture-failure-layouts.test.ts` on `e96735d43d`: 10 pass (`implementation/check-review-a-staging-1795181967280-2984226.log`).
- `akrogon verify` receipt `93cc6207` green for the head tree (report).
- Criterion 1 red with the seam and base write order on `bcfe522222`: `implementation/check-c1-red-seam-1795181812856-2955937.log`, 3 fail for the expected reasons.

## Criteria

1. Met. The test runs the real `capture`, `writeRecording`, `recordSession` and `resumedState` with stand-in steps and checks `snapshots/`, `review/`, sessions, `scripts.json`, `hashes.json` and `meta.json`. (A,B) `review()` read at head: `reviewDir = path.join(stepOutputDir(state), 'review')`. Every recording-side write goes under it: `plants.json`, `before.json`, `before/`, `after/`, `log.md`, `check.json`, `diff.txt`, and the `git diff --no-index` cwd. The plants and `BEFORE_RECORD_REL` are consumer writes. Every file it writes goes through the stage.
2. Met. The prior recording stays byte-equal, and the failure folder holds the sessions plus the stage, including S3 output written before the throw.
3. Met. The resume keeps `saved.stage`, and the success path removes the recording for every `--from`. Steps before n are stand-ins that throw if run, and the test shows they never run.

Design exclusions held: no other driver, no recording, `capture-shared.ts` or write-content script changed. `main` passes `CASES` and `createReplayConsumer`, so a real run keeps the same paths. The survey's other `capture-*.ts` drivers are untouched.

Docs: `local/README.md` `## Restart boundaries` gains the staging line, and it is accurate against the code. The `## Recapture` and recording-layout lines still hold, because the recording layout is unchanged. No index pointer is affected. No `AREA.md` is in the diff.

Test changes: the `capture-failure-layouts.test.ts` local case swaps `recording` for the new `stage` field and adds one required path. Source: the design's ownership line and the stage copy in the failure path. No other expectation changed.

## Nits

- N1 A `run-state.json` written by the base driver has no `stage`. So `--from` on a case dir interrupted before this leaf would fail at `fs.cpSync(undefined, ...)` after the steps ran. No such case dir is known to exist: the re-record's runs ended with cleanup. It would become a Fix with a live interrupted base-era case dir that the re-record must resume.
- N2 This is pre-existing, from `6b3455b5a`'s order. On the success path, an error inside `writeRecording` after `rmSync(captureCase.recording)` leaves the recording removed and writes no failure evidence, because it is outside the catch. Writing to a temp sibling and renaming would close it. It would become a Fix with a real run where `recordSession` or `claude --version` failed after all steps passed. Deferred because no such run is known and the brief scopes the step-output loss.

Verdict: nits

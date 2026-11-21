# Plan: capture-local-keeps-step-output

Base: `b130ccd36b`. Worktree: `/home/ivan/.akrogon/worktrees/framework/capture-local-keeps-step-output`. Logs below are under this leaf's `implementation/`.

## Read first

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts` (`snapshot` :209, `review` :503, `writePages` :405, `freshState` :594, `resumedState` :601, `writeRecording` :618, `capture` :648, `main` :675)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (`recordSession` :185, `cleanup` :222, `applySessionEnv` :105)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` `createReplayConsumer` :183 (git archive, `bun install`, `~/.claude.json` trust: the reason the test needs a stand-in consumer)
- `.claude/hooks/tests/capture-failure-layouts.test.ts` :199 (local case builds a `RunState` literal)
- `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md` `## Restart boundaries`, `## Recapture`
- `issues/chart/capture-local-wipe/forks/driver-survey.md` (only capture-local.ts changes)
- `docs/reference-index.md` has no capture-driver entry. `learnings/LESSONS.md` has no lesson on this mechanism (gap, nothing cited).

## Decisions

- D1 Stage folder. `RunState` drops `recording` and gains `stage: string`, set by `freshState` to `<evidenceDir>/stage` and created there. It sits in the case dir beside `consumer/` and `run-state.json`, so `freshState`'s existing `rmSync(evidenceDir)` clears it, `cleanup` removes it, and an interrupted run leaves it intact. `resumedState` takes `saved.stage` unchanged.
- D2 One destination function. `export const stepOutputDir = (state: RunState): string => state.stage`. `snapshot()` (exported) writes under it, `review()` sets `reviewDir = path.join(stepOutputDir(state), 'review')`, and `writePages` passes `caseDir: stepOutputDir(state)` to `runSlots` (unused there, but it must not name the recording). Nothing else in a step writes outside the consumer.
- D3 Recording write. `writeRecording(dir, state, ...)` copies `state.stage` into `dir` (`fs.cpSync(state.stage, dir, { recursive: true })`) after removing old `NN-` session folders and before writing sessions, `scripts.json`, `snapshots/hashes.json` and `meta.json`. The success path of `capture()` removes the committed recording for every `--from` (the `from === 1` guard goes) and then calls `writeRecording(captureCase.recording, ...)`. So a resumed run commits no prior-recording file it did not write (criterion 3).
- D4 Failure evidence. The catch keeps `writeRecording(failureDir(run.evidenceRoot, caseName), ...)`; through D3 that now includes the stage. Nothing touches the committed recording before the loop ends, so a thrown or killed run leaves it as it was.
- D5 Test seam (design open question: the stand-in consumer). `capture` is exported and takes one `CaptureRun` object: `{ cases, createConsumer, evidenceRoot, evidenceDir, from, command, caseName }`. `freshState` calls `createConsumer(evidenceDir)`. `main` passes `CASES`, `createReplayConsumer`, its evidence root (the module `let EVIDENCE_ROOT` becomes a `main` local) and today's values, so a real run is unchanged. The recording folder reaches `capture` as `cases[caseName].recording`, the one place it is defined (design reading: "takes the case table ... and recording folder" is met through the table, not a second argument). The test's stand-in consumer is a bare `<evidenceDir>/consumer` folder with `env: {}`. Exported types: `RecordedStep`, `RunState`, `CaseName`, `CaptureCase`, `CaptureRun`.
- D6 Design open question: does the criterion 2 test show base fails it? Yes. With the seam and the base write order, the failed run rewrote the prior `snapshots/s1/` and added `review/` in the committed recording (`check-red-seam-only` log, criterion 2 `- Expected - 1 / + Received + 21`).
- D7 Commit order. Test commit (planning, done), then U1 seam commit with the base write order, then U2 staging commit. Criterion 1's "red with the seam in place" is observed on the U1 commit and recorded in `implementation/report.md`.
- D8 `capture-failure-layouts.test.ts` local case: replace `recording: join(scratch, 'recording-unused')` with `stage:` a scratch folder holding one file (for example `snapshots/s1/note.txt`), and add that file's path to `requiredRel`. Input and expectation only.

Brief and design agree. No credential is named and `akrogon status` shows no `Missing:` line. No live run, no paid call, no grant used.

## Waves (serial-solo)

Every unit owns `capture-local.ts`, so each wave holds one unit and A implements with no workers.

- Wave 1, U1 seam. Owns `capture-local.ts`. Needs: the test commit. Exports, `stepOutputDir` returning `state.recording`, `snapshot`/`review`/`writePages` through it, `CaptureRun`, `createConsumer` in `freshState`, `EVIDENCE_ROOT` into `main`. Write order unchanged. Commit, run the test, record red in `report.md`.
- Wave 2, U2 staging. Owns `capture-local.ts`, `capture-failure-layouts.test.ts` (local case only), `local/README.md`. Needs U1. D1, D3, D4, D8, doc line.

Docs: `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md` `## Restart boundaries` gets one line: steps write into `<case>-<pin>/stage/`, the recording is replaced whole from the stage and run state after the last step, a resumed run keeps the earlier steps' stage, and failure evidence holds the stage. No other agent or human doc is affected.

## Criteria, proof and observation

Test: `.claude/hooks/tests/capture-local-staging.test.ts` (committed). Command: `akrogon run-check --name staging -- bun test ./.claude/hooks/tests/capture-local-staging.test.ts`. Size: seconds. Rerun trigger: any change to `capture-local.ts`, `capture-shared.ts` `recordSession`, or `phase-capture.ts` `record`. No model stage: stand-in steps write fixed text, so there is no recording to replay.

The boundary is `capture()` in the test process, with stand-in steps that call `snapshot()` and `stepOutputDir()`, real `writeRecording`/`recordSession`/`resumedState`, a stub `claude` on `PATH`, and a scratch recording folder pre-filled as a prior capture.

### Criterion 1: fresh success keeps snapshots/ and review/

- Before: a prior recording with `01-old-session/`, `review/old-only.json`, old `snapshots/s1/note.txt`. After: the recording holds `snapshots/s1..s3/note.txt`, `review/s1..s3.json`, `01..03-s<n>-fake/` session files, `scripts.json`, `snapshots/hashes.json` (exact keys), `meta.json`, and none of the prior files. Catches: the 15 `ENOENT` replays after the success wipe.
- Base (no seam): red, `Export named 'capture' not found` (`check-red-base-1795181637966-2919746.log`).
- Seam with base write order: red, `snapshot s1 ... Expected: "new s1\n" Received: undefined`; the recording held only session folders, `meta.json`, `scripts.json`, `snapshots/hashes.json` (`check-red-seam-only-1795181665313-2926670.log`).
- Temporary full fix: green, 3 pass (`check-green-temp-fix-1795181688524-2931346.log`). Discarded before the test commit.
- Condition: a fresh run must not commit a stale stage left in the case dir. Decision D1 (stage in the case dir, cleared by `freshState`). Case: the test pre-plants `<evidenceDir>/stage/snapshots/stale/note.txt`. Break (drop `freshState`'s `rmSync(evidenceDir)`): red, `file the run did not write: snapshots/stale/note.txt` (`check-break-fresh-keeps-stage-1795181703943-2936501.log`).
- (A,B) B reads `review()` at head and records whether every write (`plants.json`, `before.json`, `before/`, `after/`, `log.md`, `check.json`, `diff.txt`, the `git diff` cwd) goes under `stepOutputDir(state)`. The consumer writes (plants into pages, `BEFORE_RECORD_REL`) stay in the consumer.

### Criterion 2: a throw at S3 keeps the prior recording and stages into failure evidence

- Before/after: the prior recording's file map is byte-equal before and after; exactly one `failure-local-*` under the evidence root holds `01..03` session folders and `snapshots/s1..s3/note.txt`, `review/s1..s3.json` (S3 output staged before the throw). Catches: a failed run overwriting the checkout's recording, and failure evidence losing step output.
- Seam with base write order: red, `committed recording changed by a failed run` (D6).
- Condition: no write to the committed recording before the loop ends. Decision D2 (every step writes under `stepOutputDir`). Case: this test's byte-equal check, red when `stepOutputDir` points at the recording (seam-only log above). A killed run cannot be run in-process; traced reason it cannot break: after D2/D3 the only writes to `captureCase.recording` are the `rmSync` and `writeRecording` after the loop, which a kill before the loop end never reaches.
- Condition: failure evidence holds the stage. Decision D3/D4. Break (skip the stage copy in `writeRecording`): red on criteria 1, 2 and 3, `staged snapshot s1 in ...` (`check-break-failure-drops-stage-1795181704965-2937118.log`).

### Criterion 3: resume --from S3 finds earlier staged output and commits no prior file

- Before: an interrupted run (S1, S2 done, S3 throws after partial output; failure dir removed; `run-state.json` and consumer intact), plus the prior recording. After `--from 3` with S1/S2 replaced by steps that throw if run: the recording holds `first s1`, `first s2`, `resumed s3`, the three review files, `01..03` sessions, exact `hashes.json`, and neither `01-old-session/` nor `review/old-only.json`. Catches: a resume that loses earlier step output or keeps stale recording files.
- Seam with base write order: red, `prior-recording file the run did not write: review/old-only.json` (seam-only log).
- Condition: resume must not clear the stage. Decision D1 (`resumedState` keeps `saved.stage`). Break (clear stage on resume): red, `staged s1 from the interrupted run` (`check-break-resume-clears-stage-1795181704297-2936736.log`).
- Condition: success replaces the recording whole for any `--from`. Decision D3. Break (restore `if (from === 1)`): red, `review/old-only.json` (`check-break-resume-keeps-prior-1795181704629-2936931.log`).
- Condition: a partial S3 stage from the interrupted run must not survive into the resumed S3. Traced reason it cannot break: `snapshot()` removes its destination before writing, and `review()` removes `reviewDir` before writing; the test's `resumed s3` expectation also covers the snapshot path.

### Other checks at implement end

- `akrogon run-check --name layouts -- bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts` (D8, local case green with the staged file).
- `bun run hooks:typecheck` (the temporary fix showed `capture-failure-layouts.test.ts(208,11) ... 'recording' does not exist in type 'RunState'` until D8 lands).
- The configured `cheap` check.

## Open limitation

The real driver's paid seven-session run is not exercised here. It is proven by local-recording-tie-rerecord's grant N3 after this leaf merges.

## Implementation notes

- 2026-11-20 — F1. Build the complete recording beside its destination and publish it in one filesystem operation to preserve the prior recording on write failure or interruption, as required by the brief's What section and the design's Kept property.
- 2026-11-20 — F2. Check that the case directory holds its stage before accepting a resume and preserve an incompatible checkpoint. This enforces the brief's resume contract and the design's Resume decision before launching sessions.

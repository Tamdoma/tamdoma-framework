# Capture wipe after run drops step snapshots

## Case

In leaf local-recording-tie-rerecord, implement A ran `capture-local.ts --case local --evidence-root <dir>` under a paid grant. All seven sessions completed and the script exited 0 (`recorded .claude/hooks/tests/fixtures/client-voice-spine/local/recording`). The written recording held only `NN-*` session dirs, `meta.json`, `scripts.json` and `snapshots/hashes.json`. `snapshots/s1`..`s7` and `review/` were gone.

## Evidence

- `capture-local.ts:213-214` (`snap`) and `:506` (S6 `reviewDir`) write into `state.recording` during the steps.
- `capture-local.ts:669`: `if (from === 1) fs.rmSync(state.recording, { recursive: true, force: true })` runs after all steps, then `writeRecording` (:618) writes only sessions, `scripts.json`, `hashes.json` and `meta.json`.
- Introduced by 6b3455b5a (2026-10-11), after the last good recording (2026-10-09), so no replay saw the gap.
- The replays on the new recording: 180 pass, 15 fail, all `ENOENT` on `snapshots/` or `review/plants.json` (leaf `implementation/check-c2-replays-1795180811006-2690312.log`).
- An earlier failed run of the same driver left its in-run snapshot writes in the checkout, which shows the writes go to the committed dir.

## Learning

When a cleanup step moves from before a run to after it, every write the run makes into the cleaned path has to move too, or be rewritten after the cleanup. A paid capture driver that is only exercised on success by a paid run needs a $0 dry run of its success path that checks the committed layout.

Applied 2026-11-20 by 602d05e735 (capture-local-keeps-step-output): steps write through stepOutputDir into a staging dir and the recording is published whole after the last step (exchangeRecording, 233b106871), guarded by .claude/hooks/tests/capture-local-staging.test.ts fake runs on success, failure and resume.

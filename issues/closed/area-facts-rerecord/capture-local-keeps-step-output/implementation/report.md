# Report: capture-local-keeps-step-output

Mode: serial-solo (every wave holds one unit). A implemented with no workers. Base `b130ccd36b` (refresh found `origin/main` unchanged, no branch move). Head `e96735d43d` (code head `602d05e735` plus a trailer-only commit citing `capture-local.ts` and `local/README.md`, which the `src/test-files.ts` path rule counts as test files; `akrogon verify` reused receipt `93cc6207` for the same tree).

Commits:
- `23a960c2e4` test: `capture-local-staging.test.ts` (planning).
- `bcfe522222` U1 seam: `capture(run: CaptureRun)` exported with case table, `createConsumer`, `evidenceRoot`; `EVIDENCE_ROOT` moved into `main`; `stepOutputDir`, `snapshot` and the `RunState`/`CaseName`/`CaptureCase`/`RecordedStep` types exported; `snapshot`, `review` and `writePages` write through `stepOutputDir`. Write order as on base.
- `602d05e735` U2 staging: `RunState.recording` replaced by `stage` (`<evidenceDir>/stage`, made by `freshState`, kept by `resumedState`); `writeRecording` copies the stage into its folder; the success path removes the committed recording for every `--from` and writes it from `cases[caseName].recording`. `capture-failure-layouts.test.ts` local case input and expectation (D8, `Test-Change:` trailer). `local/README.md` `## Restart boundaries` line.

No grant, paid call or live run. No credential named; no `Missing:` line.

## Criteria

| Criterion | Proof | Commit | Result |
|---|---|---|---|
| 1 fresh success keeps `snapshots/`, `review/` and run files | `akrogon run-check --name staging -- bun test ./.claude/hooks/tests/capture-local-staging.test.ts` | `602d05e735` | 3 pass, `check-staging-1795181843*.log` |
| 1 red with seam and base write order | same test, `--name c1-red-seam` | `bcfe522222` | 3 fail: `snapshot s1 ... Received: undefined`, `committed recording changed by a failed run`, `prior-recording file the run did not write: review/old-only.json` (`check-c1-red-seam-1795181812856-2955937.log`) |
| 2 throw at S3 keeps prior recording, stage in failure evidence | same test | `602d05e735` | pass |
| 3 resume `--from S3` keeps earlier stage, no prior file | same test | `602d05e735` | pass |

Condition breaks shown red at planning are in `plan.md`.

(A,B) `review()` at head: every write goes under `reviewDir = path.join(stepOutputDir(state), 'review')`, namely `plants.json`, `before.json`, `before/`, `after/`, `log.md`, `check.json` and `diff.txt`, plus the `git diff --no-index` cwd. The plants and `BEFORE_RECORD_REL` stay in the consumer. A's read: everything goes through the stage. B records its own read.

## Other checks

- `akrogon run-check --name layouts -- bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts` on `602d05e735`: 7 pass.
- `bun run hooks:typecheck` on `bcfe522222` and `602d05e735`: exit 0.
- `akrogon verify` on `602d05e735`: `verify cheap: 0`, `verify leaf 602d05e735...: green`, wall 26s.

## Limitations

The real seven-session paid capture is not run here. local-recording-tie-rerecord's grant N3 proves it after merge. The committed `local/recording/` and `sab-recording/` are unchanged.

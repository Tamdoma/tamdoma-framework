# Plan: upgrade-replay

Direct synthesis (debate: no). Source: brief + locked design in this folder, fork `issues/chart/test-paths-with-spaces/forks/upgrade-replay.md`.

## Decisions

- D1: The injected `runner` in `upgrade.test.ts` answers both calls through `replayRecording` on the EmDash pin (`dev-cf-workers-deploy/data/wrangler-emdash-version.txt`). `runner.text` returns the `ReplayResult` verbatim (recorded JSON stdout). `exportToFile` names case `p3-d1-export` (its argv pattern is shared with `p3-d1-export-fts5`, so the name is required), lets replay write the recorded `files/export.sql` to the argv `--output` path, and throws `d1 export failed: <recorded stderr>` on a non-zero recorded exit, matching the real runner's throwing contract (`run-upgrade.ts:483-490`).
- D2: Variations apply on top of replay results via `RunHarnessOptions`, never by editing recordings: `runnerTextArgv` rewrites the argv sent (unrecorded-argv leg), `runnerTextInject` mutates the settled result (JSON-escape leg), `exportCase` selects the recorded export scenario (failing-export leg). Production `parseBookmark` and its text fallback stay untouched.
- D3: The expected bookmark is the recorded literal `00000000-0000000c-00005106-b147a60fb1808596d3f1658db38619a0` (`p3-d1-time-travel-info/stdout.txt`). Rollback output, `record.recovery.bookmark`, and the uploaded `d1.sql` bytes (read live from the recording at assert time) are all checked against the recordings.
- D4: Failing export uses the recorded `p3-d1-export-fts5` case (exit 1, "cannot export databases with virtual tables"). Unknown argv appends `--unrecorded-flag` to the sent argv, so `replayRecording` throws `recording-missing`. Both legs assert the thrown message and the `record.error` entry `cmdRun` saves (`UPGRADE_STEP_FAILED` + message).
- D5: Call tracking stays and extends: `runnerTextCalls` keeps the sent argv, new `exportCalls` holds export argv, new `uploads` records `{key, body}` per `uploadBackupObject` call. The never-restore assertion over `runnerTextCalls`/`gitCalls`/`spawnCalls` is unchanged.

## Read-first paths

- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` — harness `:280-460`, rollback test `:775-800`, new section 9.5.
- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` — `runner` shape `:478-495`, `runnerText`/`parseBookmark` `:657-676`, `recoveryPoint` `:738-753`, rollback instructions `:1154-1170`, error record `:1443-1454`.
- `.claude/skills/_shared/scripts/recording-replay.ts` — `replayRecording` `:68-173` (case naming, file_targets, `recording-missing`/`recording-pin-stale` errors).
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/` — `cases.json`, `p3-d1-time-travel-info/stdout.txt`, `p3-d1-export/files/export.sql`, `p3-d1-export-fts5/{case,stderr}`.
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` — prior-art replay wiring for the EmDash pin (pattern only; wrong interface for this leaf, design taken 4).

## Interfaces used

`replayRecording({ pinFile, argv, case?, fileContents?, repoRoot? }) -> ReplayResult` (`_shared/scripts/recording-replay.ts:68`); `UpgradeRunnerResult` (`run-upgrade.ts:483`); `UpgradeDeps.runner.text/exportToFile` (`run-upgrade.ts:129`).

## Checklist (waves)

Wave 1 — U1 (only unit; serial-solo, A implements):

- Path: `.claude/skills/dev-build-emdash/test/upgrade.test.ts`
- [ ] `runner.text`/`exportToFile` answer via `replayRecording` on `EMDASH_PIN`; `exportToFile` names `p3-d1-export` and throws on recorded non-zero exit.
- [ ] `RunCalls` gains `exportCalls` and `uploads`; `uploadBackupObject` records `{key, body}`; `runnerTextCalls` unchanged.
- [ ] `RunHarnessOptions` gains `runnerTextArgv`, `runnerTextInject`, `exportCase`.
- [ ] Rollback expectation uses `RECORDED_BOOKMARK`.
- [ ] New tests: recovery-point bookmark + uploaded SQL bytes; JSON-escape decode; `recording-missing` on unrecorded argv; `d1 export` failure on `p3-d1-export-fts5`.
- No `run-upgrade.ts`, recording, or fixture edits.
- Shared test resource: none (temp dirs only). Depends on: nothing.
- Docs affected: none.

## Criterion proofs

- C1 (bookmark + uploaded SQL): test `recovery point saves the recorded bookmark and the uploaded export holds the recorded SQL`. Asserts `record.recovery.bookmark` equals the recorded literal, `runnerTextCalls` is exactly the time-travel argv, and the uploaded `*/d1.sql` body equals `p3-d1-export/files/export.sql` byte-for-byte. Command: `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts -t 'recovery point saves the recorded bookmark'` via `akrogon run-check`. Size: seconds. Rerun trigger: runner wiring or `recoveryPoint` changes. Red evidence: `check-upgrade-replay-red-c1` log (received `bk-1`).
- C2 (rollback names recorded bookmark): existing test `rollback prints the manual restore command and never executes time-travel restore`, expectation now `RECORDED_BOOKMARK`. Same command with `-t 'rollback prints the manual restore command'`. Size: seconds. Rerun trigger: `rollbackSequence` or bookmark source changes. Red evidence: `check-upgrade-replay-red-c2` log (line not found, output held `bk-1`).
- C3 (JSON branch proven): test `JSON-escaped recorded bookmark decodes through the JSON branch`. Inject escapes every `-` as `\u002d` inside valid JSON text; the text regex cannot match escaped dashes, so deleting the `parseJsonSafe` branch of `parseBookmark` makes this fail. Size: seconds. Rerun trigger: `parseBookmark` changes. Red evidence: `check-upgrade-replay-red-c3` log (received `bk-1`); deliberate-break proof added 2026-10-18 under `## Implementation notes` — `check-upgrade-replay-break-c3` (received `00000000` with the JSON branch removed, source restored after the run).
- C4a (unrecorded argv): test `an unrecorded wrangler argv fails the upgrade with recording-missing`. Asserts thrown message and `record.error` (`UPGRADE_STEP_FAILED`, `recording-missing`) plus no `d1.sql` upload. `-t 'unrecorded wrangler argv'`. Size: seconds. Rerun trigger: runner/replay error paths. Red evidence: `check-upgrade-replay-red-c4a` log (halted `UPGRADE_BUMP_NO_CHANGE` instead).
- C4b (failing export): test `a failing export fails the upgrade naming d1 export`. Recorded `p3-d1-export-fts5` exits 1; `exportToFile` throws naming `d1 export`; `record.error` carries it; no `d1.sql` upload. `-t 'a failing export'`. Size: seconds. Rerun trigger: `exportToFile` error path or recovery sequence order. Red evidence: `check-upgrade-replay-red-c4b` log.
- C5 (time-travel restore never executed): unchanged assertions in the rollback test over `runnerTextCalls`/`gitCalls`/`spawnCalls`. Green in `check-upgrade-replay-suite` (30 pass, 0 fail).

Suite proof at stage B: `check-upgrade-replay-suite` final run, 30 pass / 0 fail.

## Implementation notes

- 2026-10-18 (check.fix F1): criterion 3's deliberate-break evidence is a temporary uncommitted removal of `parseBookmark`'s `parseJsonSafe`/`isRecord` block in `run-upgrade.ts`, the escape test run red via `akrogon run-check --name upgrade-replay-break-c3`, then `git checkout HEAD --` restore; the committed diff keeps the production parser and fallback unchanged. The red shape is a wrong bookmark (`00000000`), not `UPGRADE_RECOVERY_FAILED` — the text regex yields a truncated prefix on the escaped string.

## Notes

- `test:emdash-upgrade` (`bun test` on this file) is the leaf's own runner; the file is also inside `skills:typecheck`, covered by the configured `cheap` check at merge. No new whole-suite requirement is added.
- Brief vs design: none found; design is authoritative where it narrows scope (exclusions: `parseBookmark`, recordings).

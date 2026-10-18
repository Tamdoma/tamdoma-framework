# Implementation report: upgrade-replay

Serial-solo run (plan holds one unit, one file). No workers, no sub-briefs.

## Base and head

- Base (AKROGON_BASE): `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0` (origin/main at check.fix refresh)
- Committed head: `374be842e72cc3eb5cc2a1b17f913067c2df84c6`
- Refresh history:
  - implement: `4df23a318` → `e8668e9fc` (2 incoming, landing-census only), prior head `caf8eff7b` → `c71de8a17`, clean.
  - check.fix F1 pass: `e8668e9fc` → `162fa4a30` (18 incoming, gate-12/phase-capture work, no overlap with leaf paths; `git diff e8668e9fc..162fa4a30 --name-only` grepped empty for the leaf's exercised files, recordings, lockfile), reviewed head `c71de8a17` → `374be842e`, clean. Prior reviewed base `e8668e9fc`, prior reviewed head `c71de8a17`.

## Changed files

- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` (+92/-5): injected `runner` answers via `replayRecording` on `EMDASH_PIN`; `exportToFile` names case `p3-d1-export`, lets replay write recorded `files/export.sql`, throws `d1 export failed: <stderr>` on recorded non-zero exit. `RunCalls` gains `exportCalls` and `uploads` (captures `{key, body}`); `uploadBackupObject` records uploads. `RunHarnessOptions` gains `runnerTextArgv`, `runnerTextInject`, `exportCase`. Rollback expectation now `RECORDED_BOOKMARK`. New section 9.5 with four tests: recovery-point bookmark + uploaded SQL bytes, JSON-escape decode, `recording-missing` on unrecorded argv, `d1 export` failure via `p3-d1-export-fts5`.
- Commit `374be842e` carries `Test-Change:` trailer (changed expectations cited to the leaf design; added cases named).

## check.fix F1 (2026-10-18): criterion 3 deliberate-break capture

B's F1: criterion 3 requires evidence that removing JSON parsing from `parseBookmark` makes the escape test fail; the earlier red log only showed the old runner's `bk-1`.

Repair (no committed code change — temporary mutation, restored):

- Mutation: in `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` `parseBookmark`, deleted the `parseJsonSafe`/`isRecord` block so only the text regex remains. Worktree-only, reverted with `git checkout HEAD --` after the run; the committed `parseBookmark`, fallback and recordings are unchanged.
- Red run on `374be842e` + mutation: `akrogon run-check --name upgrade-replay-break-c3 -- bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts -t 'JSON-escaped recorded bookmark decodes through the JSON branch'` → `check upgrade-replay-break-c3: 1`. Failure: `record.recovery.bookmark` received `"00000000"`, expected the recorded bookmark — the text regex truncates at the first `\u002d`, proving the test fails when the JSON branch is absent.
- Green run after restore on `374be842e`: `check upgrade-replay-suite: 0` (30 pass / 0 fail).

## Commands run

- `akrogon run-check --name upgrade-replay-suite -- bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` on `374be842e` (restored source): `check upgrade-replay-suite: 0` — 30 pass / 0 fail. Earlier green on `c71de8a17` superseded by this run after refresh.
- `akrogon run-check --name upgrade-replay-break-c3` on `374be842e` + uncommitted parseBookmark mutation: `check upgrade-replay-break-c3: 1` — intended red, output above.
- `akrogon verify` on `374be842e`: `verify leaf 374be842e72cc3eb5cc2a1b17f913067c2df84c6: green` (cheap: `check-cheap-1792276624503-4156308.log`).
- `bunx biome lint .claude/skills/dev-build-emdash/test/upgrade.test.ts`: 2 warnings / 13 infos, identical to baseline.

## Criterion proofs

- C1 (recorded bookmark saved, uploaded export holds recorded SQL): `recovery point saves the recorded bookmark and the uploaded export holds the recorded SQL` — pass on `374be842e` in `check-upgrade-replay-suite`.
- C2 (rollback names recorded bookmark): `rollback prints the manual restore command and never executes time-travel restore` — pass on `374be842e`; output line checked for `00000000-0000000c-00005106-b147a60fb1808596d3f1658db38619a0`.
- C3 (JSON-escape yields decoded bookmark; removing JSON parsing makes it fail): `JSON-escaped recorded bookmark decodes through the JSON branch` — pass on `374be842e`; deliberate-break red in `check-upgrade-replay-break-c3` (received `00000000` with the JSON branch removed).
- C4a (unrecorded argv fails by name): `an unrecorded wrangler argv fails the upgrade with recording-missing` — pass; `record.error` = `UPGRADE_STEP_FAILED` + `recording-missing`, no `d1.sql` upload.
- C4b (failing export fails by name): `a failing export fails the upgrade naming d1 export` — pass; recorded `p3-d1-export-fts5` (exit 1) → throw naming `d1 export`, `record.error` carries it, no `d1.sql` upload.
- C5 (time-travel restore never executed): unchanged assertions over `gitCalls`/`runnerTextCalls`/`spawnCalls` — pass on `374be842e`.

Earlier red evidence per criterion: `check-upgrade-replay-red-c1`, `-c2`, `-c4a`, `-c4b` (old-runner red); C3's red is now `check-upgrade-replay-break-c3` (deliberate break of the production JSON branch), superseding `-red-c3`.

## Limitations

- Recorded replay only; no live Wrangler call (design: deterministic, committed recordings).
- `exportToFile` throws a plain `Error` on recorded non-zero exit, matching the real runner's throwing shape; `cmdRun` records it as `UPGRADE_STEP_FAILED`, asserted in tests.
- No env values, secrets or operator steps involved.

## Unverified criteria

None.

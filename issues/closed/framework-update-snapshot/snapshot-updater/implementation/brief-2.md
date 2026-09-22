# Brief 2: harness, runner log, deletions, package keys

## 1. Goal

Rebuild the fixture infrastructure, delete the old updater stages, and wire package keys. Covers plan D8 (harness plus log), D10, and checklist steps 2, 5, 6, 11. Runner from brief 1 is already landed; do not edit it.

## 2. Numbered acceptance criteria

1. `test/fixture-harness.ts` builds synthetic git repos in `os.tmpdir()`: a scratch consumer without `node_modules`, a local framework dir as fetch target, per-case overlays, plus one inventory helper (sha256 plus mode and symlink target; tracked, untracked, ignored enumerated separately with `-z`). Helpers assert: inventory unchanged outside owned, `git diff --quiet <release> -- <owned> ':(exclude).claude/installed-release'`, expected commit count, and zero tree change for refusals.
2. `test/run-fixtures.ts` keeps globbing `*.fixtures.ts` in sequence and writes a copy of output to `<os.tmpdir()>/factory-update-tests/<timestamp>.log`.
3. Skill folder contains exactly SKILL.md, scripts/run-factory-update.ts, scripts/schema-version-check.ts, scripts/analyze-schema-versions.ts, scripts/schema-producer-gate.ts, test/. No `test/replay-consumer.ts` exists.
4. `package.json` has `framework:update` running the new runner, keeps `test:factory-update` and `test:schema-version-bumps`, and `skills:typecheck` covers the surviving runner, the three schema files, the new run-fixtures, and the three existing non-factory entries.
5. `bun run skills:typecheck` and `bun run test:schema-version-bumps` pass.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (current pair setup to reshape, keep canonical URL constants and ssh-wrapper fetch trick if reusable)
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` (current glob runner)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (landed brief-1 interface: flags, exits, owned set)
- `package.json` keys `test:factory-update`, `skills:typecheck`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: existing `gitTry`/`git`/`runRunner` helpers and `LIVE_COPY` approach where still valid; prefer deletion over adaptation. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Rewrite `.claude/skills/admin-factory-update/test/fixture-harness.ts`: exports `RUNNER_PATH` (new runner), canonical URL constants, `git`/`gitTry`, `runRunner` (spawn `bun RUNNER_PATH` in consumer cwd, return exit code plus stdout plus stderr), `makeSyntheticPair` or equivalent (framework dir plus consumer dir sharing history, `tamdomasource` remote with canonical URL redirected to local dir, `DUMMY_ORIGIN`), `snapshotInventory` (map path to hash plus mode plus symlink target across tracked plus untracked plus ignored), `assertInventoryUnchangedOutsideOwned`, `assertOwnedMatchesRelease`, `assertZeroCommits`/`assertCommitCount`, `assertTreeUnchanged`. Consumer fixture repos must never be the live worktree. No `node_modules` in scratch consumers.
- Update `.claude/skills/admin-factory-update/test/run-fixtures.ts`: same glob plus fail propagation, plus tee stdout plus stderr to `<os.tmpdir()>/factory-update-tests/<timestamp>.log` (timestamp filesystem-safe, one log per run).
- Delete scripts: `risk-scan.ts`, `root-artifact-merge.ts`, `reconcile.ts`, `delta-scan.ts`, `run-delta-scan.ts`. Delete every old `test/*.fixtures.ts` (apply-commit-report, check-mode, composed, delta-scan, gates, merge-candidate, preflight, reconcile, reconcile-runner, remotes, resolve, risk-scan, root-artifacts, schema-version). Keep `release-publisher.ts` only if the new harness uses it, else delete. Keep `schema-version-check.ts`, `analyze-schema-versions.ts`, `schema-producer-gate.ts` untouched.
- Edit `package.json`: add `"framework:update": "bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts"`. Set `skills:typecheck` to `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun` plus `admin-factory-update/scripts/run-factory-update.ts`, `admin-factory-update/scripts/schema-version-check.ts`, `admin-factory-update/scripts/analyze-schema-versions.ts`, `admin-factory-update/scripts/schema-producer-gate.ts`, `admin-factory-update/test/run-fixtures.ts`, `_shared/libraries/repo-paths/scripts/verify-fixtures.ts`, `arch-create-wireframe/scripts/verify-section-traceability.ts`, `arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`.
- Runner interface from brief 1 (for harness `runRunner`): `bun <runner> [--check] [--overwrite] [<ref>]`, exits 0 done or no-op, 2 stopped, 1 error. Do not re-derive.

## 5. Do-not, reasons and exceptions

- Do not edit the runner or write new `*.fixtures.ts` files; briefs 1 and 3-5 own them. Reason: one unit per worker. Exception: none.
- Do not create `test/replay-consumer.ts`. Reason: reserved to update-replay-harness per design. Exception: none.
- Do not touch SKILL.md files, forwards, or `.claude/docs/`; brief 6 owns them. Reason: avoids worktree collisions. Exception: none.
- Do not weaken `skills:typecheck` strict flags or drop the three non-factory entries. Reason: red-baseline lesson; keep the shared gate intact. Exception: none.
- Do not change locked scope or interfaces; return a mismatch with evidence to the plan author instead of changing scope or an interface. Reason: briefs are contracts. Exception: a revised brief from B authorizing that change.
- Restated: deletions plus harness plus keys land here so fixture workers start green; scope changes need a revised brief from B.

## 6. Ordered steps

1. Read harness, run-fixtures, runner flags, package keys (criteria 1-4).
2. Rewrite `fixture-harness.ts` per section 4 (criterion 1). Inventory helper first, then pair builder, then assertions.
3. Update `run-fixtures.ts` with the timestamped log (criterion 2). Verify a dry run with zero fixture files still writes a log and exits 0.
4. Delete the scripts and old fixtures per section 4, verify folder listing (criterion 3).
5. Edit `package.json` keys per section 4 (criterion 4).
6. Run `bun run skills:typecheck` and `bun run test:schema-version-bumps` (criterion 5). If typecheck names only pre-existing errors in non-factory entries, reproduce them on base worktree before calling them pre-existing.

Advisory size: about 4 files plus deletions, under 16 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=5234db4668636cd438d31e14199d17a2cd65e601 bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted checks for this brief: `bun run skills:typecheck`, `bun run test:schema-version-bumps`, `ls` folder listing, one `bun test/run-fixtures.ts` dry run.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted typecheck, schema-gate, listing, and dry-run log-path output. No end-to-end artifact beyond the dry-run log path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

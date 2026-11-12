# Review A: updater-install

Base: `07d7438ba6c1b55e6f66fff9c77168d6f4f08ef2`. Reviewed head: `25b9ba5ad3f090dc8980720babc44c53b1b164c1`. Diff: `run-factory-update.ts` (runInstall) + test commit `cb0af2c1a` (root-registry.ts extension, three fixture files).

## Checks against plan/design/brief

- D1: `--ignore-scripts` dropped from `runInstall` only; `buildStagedLock`'s two `--lockfile-only` runs keep it (verified in file).
- D2: `rmSync` recursive+force before spawn, and again in both failure branches (spawn error, non-zero status incl. signal-kill null); `failBoth(... + RECOVERY_COMMAND, 1)` unchanged; `needsInstall` gate unchanged.
- D3: no change to staging, spawn env, bun pin, needsInstall — confirmed by diff.
- D4 registry: `pkgExtras` merged into packed manifest AND packument version (bin linking needs the packument entry — verified by probe during planning), `drop` un-serves tarballs leaving packuments, `add` re-serves cached bytes so lock integrity holds on retry.
- Done-criteria proofs all present and green on reviewed head: `impl-c12` (criteria 1–3), `impl-c4-equal`, `impl-c4-differs` (criterion 4 both cases). Red evidence and deliberate breaks recorded in `plan.md` (`c12-scripts:1`, `c2-break2:1`, `c3-break:1`, `c4-equal:1`, `c4-differs:1`, `c4-break-*:1`).
- Helper regression green: `helper-install`, `helper-root-lock`.
- `akrogon verify` green on `25b9ba5ad` (checks=cheap). Test commit precedes product commit.
- `Test-Change:` trailer present on `cb0af2c1a` for `root-registry.ts`.
- Report complete: files, commands, criteria→proof map, limitations. Wall-time rule: all proofs seconds-scale.
- Design exclusions respected: no change to `needsInstall`, lock staging, env, bun pin, wrangler. Q3 engines unchanged (`>=1.3.4`).
- Docs: no doc in repo names `--ignore-scripts` or the install step (grep over SKILL.md, docs/, README, .claude/README) — plan's "no doc affected" line verified. SKILL.md describes the updater contract, not install flags.
- Open questions all answered in plan; mutation-sequence read confirms only `captureMarker` between `runInstall` and `writeMarker` — nothing reads `node_modules`.
- AREA.md files in diff: none.
- Lessons: none removed/added; no lesson claim to check.

## Findings

Nit — `rmSync` throw path prints no recovery line. Reproduction: a consumer whose `node_modules` contains root-owned or otherwise unremovable entries → `rmSync(nm)` throws before the spawn; the top-level catch prints `Error: <em>...` and exits 1 without `RECOVERY_COMMAND`, while staged files still need the recovery restore. Deferred: requires an unusual consumer state (updater-created installs are user-owned); the criterion covers "install fails" (spawn error/non-zero), which the current code handles; evidence that would promote it: a real consumer run hitting EPERM on removal with staged files left unrestored.

No Fix items. No grants used; no count lines to audit (zero covered launches: all runs local via `akrogon run-check`; verify receipt recorded).

## Verdict

ready

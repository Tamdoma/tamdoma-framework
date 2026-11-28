# Report: wrangler-self-install

## Base and head

- Base (AKROGON_BASE after refresh): `587e44bbccc1b89bdb47ae66bb5316b9345f006f` — origin/main advanced during the pass from `0ac76d241f` to `587e44bbcc` (sibling leaf `no-auto-install` merged); leaf rebased cleanly onto it.
- Committed head: `d02482afab` on `wrangler-self-install` = `fadbd113a7` (committed red tests from plan.synthesis) + cherry-picked `0e402067cf` (worker commit).
- Worktree-store worker: `wrangler-self-install-u3` at `fadbd113a7`, removed after cherry-pick.

## Changed files and reasons

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — `WranglerInstallResult`/`WranglerInstaller` types, default `installWranglerTool` (rm `node_modules`, `spawnSync(process.execPath, ["install","--frozen-lockfile","--cwd",root])` with no `env` so the process environment reaches it, rm again on error/non-zero), and the new `assertWranglerVersion(expected, install)` flow per D1–D5: non-`ok` probe with `package.json` prints `installing wrangler <expected> into <root>`, runs one install, re-probes, and halts `WRANGLER_NOT_INSTALLED`/`WRANGLER_VERSION_MISMATCH` carrying redacted install output, probe stderr, expected/reported versions and the manual command; absent `package.json` runs no install and each halt names `<root>/package.json` with no `bun install` text. Callers unchanged.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — committed at planning: import, four installer-seam cases (criteria 2–3), three rewritten halt assertions for the no-manifest message, deleted real-install command test.
- `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` — committed at planning: criterion 4a rewritten to the self-install pass; 4b hand-run install dropped.

## Commands run and results

| Proof | Command | Commit | Result |
|---|---|---|---|
| u3 targeted | `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | `0e402067cf` (worktree) | `check u3-deploy-core: 0` — 81 pass (first run exit 1 on the no-manifest `failed` message, fixed; log `check-u3-deploy-core-1795517740371-3946846.log`) |
| post-pick rerun | same | `d02482afab` | `check a3-deploy-core: 0` — 81 pass, log `check-a3-deploy-core-1795517791118-3953365.log` |
| Criterion 1 | `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` | `d02482afab` | `check crit1-self-install: 0` — 65 passed; `tool-preflight-recovery-ok version=4.54.0` in log `check-crit1-self-install-1795517884631-3955847.log` — the updated consumer's first preflight self-installed from the shipped manifest/lock and exited 0, real registry install |
| Criterion 2 + 3 | `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | `d02482afab` | same run as post-pick: all four installer cases and three rewritten assertions green; plan-time red run `check-crit2-installer-halts-1795517465974-3892929.log` (7 expected fails on pre-change code) |
| Criterion 4 | `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | `d02482afab` | `check crit4-hash-identical-v2: 0` — 39 pass, hash-identical test unchanged and green; baseline `check-crit4-hash-identical-1795517490922-3900367.log` |
| Suite | `akrogon verify` | `d02482afab` | `verify leaf d02482afabae4e0d4b20855b4b979d39a7689b89: green` |

Wall time for minutes-sized commands: `crit1-self-install` ~7 minutes (the run-fixtures suite, incl. the real registry install inside the fixture); `crit4-hash-identical-v2` ~17 s; `akrogon verify` ~10 min. No paid sessions, no `.env` reads, no live Cloudflare calls (all wrangler runs in tests are shims or the fixture's real local install).

## Done-criteria linkage

1. Self-install over shipped manifest/lock, first preflight passes with no operator step — `crit1-self-install` log lines `installing wrangler 4.54.0 into <consumer>/.claude/tools/pages-wrangler` (inside child output) and `tool-preflight-recovery-ok version=4.54.0`.
2. Failed install / wrong version reach the installer, one halt with install output + versions + manual command — the three new `deploy-core.test.ts` cases, green after `d02482afab`, red at plan time (installer ignored, no parameter).
3. No `package.json` → zero installer calls, halt names the missing manifest — the `self-install-no-manifest` case plus the three rewritten preflight assertions.
4. Hash-identical update makes no wrangler call — existing `redeploy-reconcile.test.ts` test green unchanged.

## Known limitations and unverified criteria

- The default installer's real path is exercised end-to-end only by criterion 1's fixture (per design: the one real registry install); unit cases use the recording installer.
- A persistently broken wrangler reinstalls from Bun's cache on every rerun (C dissent, recorded in design).
- No install lock (locked decision 5).
- No unverified criteria.

## Implementation notes

- Worker fix inside U3: the first `u3-deploy-core` run showed the no-manifest `failed` halt lacked the package.json naming; corrected before the green run, inside the same unit commit.
- `no-auto-install` (`[install] auto = "disable"` in the new base's root `bunfig.toml`) does not interact: an explicit `bun install` is not an implicit auto-install, and the tool folder is its own package root. Criterion 1's fixture ran on the rebased base and is green.

## check.fix round 1 (review-B F1, F2; F3 repaired by B)

Prior reviewed base/head: `587e44bbccc1b89bdb47ae66bb5316b9345f006f` / `d02482afab`. Handed-off base/head: `11baee480afbcbcdc535427f77bc5485a6e7463e` (main advanced; branch rebased cleanly) / `d24fd0558f`.

- F1 (post-install halts omit expected pin and reported-version status): A extended the committed missing- and crashed-installer cases with `context.expected === "4.54.0"`, `context.actual === null` and `no version reported` message assertions, shown red on the reviewed head; worker U4 (commit `5888ba3412`, cherry-picked) added `expected`/`actual: null` context and the `expected wrangler <pin>; no version reported` text to the post-install `missing` and `failed` halts. No-manifest and mismatch arms unchanged.
- F2 (removal failure escapes as raw `EACCES`, skipping per-site failure recording): A added the reproduction case (read-only tool `node_modules`, real installer) shown red on the raw `EACCES` thrown from `installWranglerTool:113`; U4 wrapped both `rmSync` calls so a removal failure returns `{exitCode: 1, output: <error message>}` and the second-probe halt carries it. B's real-capture evidence: `check-review-b-real-cleanup-failure-1795518121744-4051064.log`.
- Commits: `232e0a2784` (test commit, `Test-Change:` trailer citing F1/F2 and B's evidence) then `d24fd0558f` (repair). Red run: `check fix-f1-f2-red: 1`, log `check-fix-f1-f2-red-1795518755538-131505.log` — exactly the three new assertions red.
- Post-repair proofs on `d24fd0558f`: `check crit2-installer-halts: 0` (83 pass, log `check-crit2-installer-halts-1795518837269-264138.log`); `check crit1-self-install-v2: 0` (65 fixtures, `tool-preflight-recovery-ok version=4.54.0`, ~7 min wall time, log `check-crit1-self-install-v2-1795518935611-265705.log`); `check crit4-hash-identical-v3: 0` (39 pass, log `check-crit4-hash-identical-v3-1795518955546-310754.log`); `akrogon verify` green on `d24fd0558f9bab7f8800c14ac1c6f404f2c39f95`.
- Worker worktree `wrangler-self-install-u4` removed after cherry-pick.

## check.fix round 2 (review-B F4)

Base/head unchanged from round 1's handoff: `11baee480afbcbcdc535427f77bc5485a6e7463e` / now `a0e9156894`.

- F4 (post-Bun cleanup catch discards Bun's captured output): A added the reproduction case — a real `bun install` driven by a trusted `file:` dep whose postinstall chmods `node_modules` read-only and exits 1, deterministic with no registry — shown red on `d24fd0558f` where the halt carried only `EACCES`; worker U5 (commit `5be84934037b356f18d0ab0ab178c69da1a82284`, cherry-picked as `a0e9156894`) made the second `rmSync` catch return `result.status ?? 1` with Bun's stdout+stderr plus the removal error.
- Commits: `12f9d6d8d1` (test commit, `Test-Change:` trailer citing F4 and its evidence) then `a0e9156894` (repair, +2/−1). Red run: `check fix-f4-red: 1`, log `check-fix-f4-red-1795519341334-389831.log` — only the new case red, halt carrying `EACCES` alone.
- Post-repair proofs on `a0e9156894`: `check crit2-installer-halts-v3: 0` (84 pass, log `check-crit2-installer-halts-v3-1795519428530-403205.log`); `check crit4-hash-identical-v4: 0` (39 pass, log `check-crit4-hash-identical-v4-1795519445029-404701.log`); `check crit1-self-install-v3: 0` (65 fixtures, `tool-preflight-recovery-ok version=4.54.0`, ~7 min, log `check-crit1-self-install-v3-1795519528616-412119.log`); `akrogon verify` green on `a0e9156894bc08bf42be4a0e1537ee9a7840d8ab`.
- Worker worktree `wrangler-self-install-u5` removed after cherry-pick.

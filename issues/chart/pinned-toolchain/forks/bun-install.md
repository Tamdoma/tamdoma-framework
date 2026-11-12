# Bun install in consumers

## Question

Q1. How does the updater's install treat install scripts? Today `runInstall` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` passes `--ignore-scripts`, so every package in `trustedDependencies` (bun, ffmpeg-static) lands unfinished in the consumer.

Q2. How is a consumer already left with an unfinished trusted package repaired? A later plain `bun install --frozen-lockfile` does not finish it; `--force` does; removing the package from the manifest prunes it.

Q3. What happens to the pinned `bun` devDependency (`1.4.2-canary.20261008.1`), its trust entry, its checks (`.claude/hooks/tests/bun-runtime-pin.test.ts` revision assertion, `.claude/hooks/scripts/verify-bun-pin.ts` as `bun:verify-pin`), and the `engines.bun` floor (`>=1.3.4`, enforced only by the updater)?

### Carries

- Intake: issues/chart/pinned-toolchain/INTAKE.md (#605).
- Opening map: issues/chart/pinned-toolchain/slots/map-merged.md.
- Signposts (A's picks): 3a fewer parts, guards for a removed part go with it and the leaf names what still catches the failure; 4a every change to what blocks is the operator's (needs row N4); 6a each leaf names and proves the path that carries its fix to an already built consumer; 7a.
- Operator 2026-11-12: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Related fork: forks/pages-wrangler.md (shares root `package.json` and `bun.lock`).

## Findings

Merged notes: slots/bun-install-merged.md (A,B,C,D). Rebuttals: slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md.

Research, tier better-than-training (code and observed behavior) and vendor docs:
- Bun lifecycle docs (https://bun.sh/docs/pm/lifecycle, https://bun.sh/docs/pm/cli/install, read 2026-11-12 by B, C, D): dependency scripts run only for `trustedDependencies`; `--ignore-scripts` disables all, trusted included; `NPM_CONFIG_IGNORE_SCRIPTS` sets the same (C observed; `--ignore-scripts=false` is rejected).
- Proof P1, A, 2026-11-12, scratch copy of root `package.json` and `bun.lock` at HEAD 07d7438ba6, system bun 1.4.4, no identity (npm registry, public): `bun install --frozen-lockfile --ignore-scripts` → 807 packages, `node_modules/bun/bin/bun.exe` 450 bytes, `node_modules/ffmpeg-static/ffmpeg` absent; then `bun install --frozen-lockfile` → "no changes", still absent; then `--force` → ffmpeg 79826272 bytes, bun.exe 89142912 bytes, 508 ms reported. Cleanup: scratch dir removed. Limits: same lock before and after; does not model the updater writing a new lock first.
- Proof P2, A, 2026-11-12, same scratch, updater order (HEAD lock installed with `--ignore-scripts`, then a manifest and lock with `bun` removed copied in, old node_modules kept): plain frozen → "no changes", `node_modules/bun` and `.bin/bun` remain, ffmpeg absent; `--force` → bun package and `.bin/bun` remain, ffmpeg present; `rm -rf node_modules` then frozen install → bun package gone, ffmpeg 79826272 bytes, 467 ms reported. Cleanup: removed. Limits: not the real updater binary; no cold-cache timing. Confirms D E2.
- Proof P3, A, 2026-11-12: upstream stall repro from `.claude/hooks/tests/bun-runtime-pin.test.ts` passes 3/3 on released bun 1.4.3 (scratch install with scripts, revision c6da4a4d) and on system bun 1.4.4 (38afee6c). D observed bun 1.4.2 fails the same test file by name in 2.02 s with `exitedDueToTimeout: true`, three runs. Limits: Linux only.
- Proof P4, A, 2026-11-12: `bun run` ignores `engines.bun` (scratch, `>=9.0.0`, ran on 1.4.4); B observed the same with `>=99.0.0`. The updater refuses on `engines.bun` (`root-files.ts` `planLock`).
- Proof P5, A, 2026-11-12: existing fixtures `bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts` (release-runner-handoff-ok, guard-ok, legacy-ok) and `root-package-keep.fixtures.ts` (package-keep-ok: a release that "adds and retires deps"; group-move ok and stop ok) pass at HEAD. They show the incoming release's runner takes over in the same update and that added and retired release deps reach the consumer manifest. Limits: fixture registry, not a real consumer.
- Proof H1, A, 2026-11-12, for the end-to-end consumer criteria of drop-bun-pin and project-wrangler: existing `bun .claude/skills/admin-factory-update/test/transition-single.fixtures.ts` at 07d7438ba6, system bun 1.4.4, no identity → old-halted-ok, abort-adopt-ok, transition-single-ok, exit 0 in 4.0 s warm. It clones the live tree, builds a release with `publishRelease` and updates a consumer that installed its real manifest from the npm registry, so those criteria need no new machinery. Cleanup: fixture removes its temp root. Limits: old base 5234db466 with `--ignore-scripts`; not the leaves' release or the broken-bun start state.
- Proof F1, A, 2026-11-12, after leaf review D: scratch project with `ffmpeg-static ^5.3.0` trusted, `XDG_CACHE_HOME` and `HOME` set to empty scratch dirs, system bun 1.4.4, `bun install` → 20 packages in 3.44 s, `node_modules/ffmpeg-static/ffmpeg` 79826272 bytes, cache `ffmpeg-static-nodejs` created. Its install script downloads from github.com/eugeneware/ffmpeg-static releases, free, no identity. Cleanup: scratch removed. Limits: one download on this host; not a GitHub outage.
- Proof C1, A, 2026-11-12: existing `bun .claude/skills/admin-factory-update/test/check-mode.fixtures.ts` at 07d7438ba6 → check-clean-ok (a clean `--check` exits 0, zero commits), check-paused-merge-ok; root script `framework:update` runs `run-factory-update.ts`. Limits: fixture consumer.
- History: `--ignore-scripts` came into the real install with 2054847267 from the lockfile-only regeneration; the framework-update-snapshot leaf review (U10) asked for lifecycle behavior to be specified and got no answer. 4ecbcc8d93 pinned bun "Move to exact 1.4.3 when it ships"; 67cad2b484 added the trust entry so the postinstall would fetch the binary.

Disagreements kept: B would pin exact 1.4.3 and keep runtime-identity checks; B and C would raise `engines.bun` to `>=1.4.3` (operator's under N4); D withdrew its floor raise in rebuttal; C would remove `NPM_CONFIG_IGNORE_SCRIPTS` from the install spawn's environment; C would leave the ffprobe-static trust entry, D would remove it.

## Taken

A's picks, 2026-11-12, under full autopilot (operator's words in INTAKE.md). These are A's answers, not operator words. Round written in A's terminal; final shape slots/final-shape.md, focused checks slots/final-check-{B,C,D}.md.

- Q1: 1a. `runInstall` in `run-factory-update.ts` runs `bun install` without `--ignore-scripts`; the two `--lockfile-only` runs in `root-files.ts` `buildStagedLock` keep the flag. Reason (signpost 3a, fewer parts; 7a, one record): the release's `trustedDependencies` is already the one list of packages that must finish installing, and Bun runs only those (P1). Rejected: `bun pm trust` afterwards (runs nothing for trusted packages, C, D observed); running each package's script by hand (second install mechanism); clearing `NPM_CONFIG_IGNORE_SCRIPTS` in the spawn (no consumer is known to set it; C dissent kept).
- Q2: 2a. `runInstall` removes `<cwd>/node_modules`, then runs `bun install --frozen-lockfile`; `needsInstall` keeps gating it, so a no-change update stays instant. Reason (signpost 1a, removes the class "node_modules differs from the lock"; 6a, the same update repairs a built consumer): the only form observed to both remove a dropped package and finish an unfinished one (P2). Cost: one full install per lock-changing update, about 0.5 s warm on the real tree; a cold cache downloads, including ffmpeg-static's binary. Rejected: `--force` (keeps a dropped package, P2; B and C picked it before the observation); plain frozen install ("no changes"); per-package detect-and-delete (a rule per package). Binding: an install failure keeps today's recovery message and leaves the marker unwritten; the next run installs because node_modules is absent.
- Q3: 3a. Remove devDependency `bun` and the `bun` entry in `trustedDependencies`; delete `.claude/hooks/scripts/verify-bun-pin.ts`, its tests, the `bun:verify-pin` script and its place in `framework:verify:cheap`; drop the revision-prefix test in `.claude/hooks/tests/bun-runtime-pin.test.ts` and keep its stall repro test in `hooks:selftest`. Reason (signpost 3a, guards for a removed part go with it and the leaf names what still catches the failure): the pin's own exit condition shipped (P3); what still catches a stalling bun is the repro test, which fails by name in about 2 s on bun 1.4.2 (D observed). Rejected: exact 1.4.3 pin (B; keeps the project bun ahead of system bun and the postinstall dependency); keeping the canary.
- Correction after the focused check, A, 2026-11-12: the proposed rewiring of `bun:verify-pin` to run the repro file alone is withdrawn. B, C and D found its path ran no test without `./`, C found the name stale, and B found it changes what blocks the cheap lane, which is the operator's (signpost 4a). Removing the entry with the guard it served is the signpost 3a removal. D's concern stands as dissent: on an old bun the full selftest may stall before the repro's failure is read.
- `engines.bun` stays `>=1.3.4`. Raising it to `>=1.4.3` changes what blocks an update, which is the operator's (signpost 4a, N4), and the chart's outcome does not need it. Recorded for the operator under Off route. B and C dissent (C: the updater's engines refusal is the one guard every consumer update passes).
- ffprobe-static trust entry stays (C): it does nothing, and consumers keep merged trust names anyway (D E4).
- Path to built consumers (6a): a consumer whose `bun run` is already dead starts the fixing update once with `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts`; owner the operator, a human step that blocks no chart. The repair runs in the first release that carries `updater-install` together with a lock change (C): `drop-bun-pin` and `project-wrangler` both change `bun.lock`.
- Correction after leaf review (A,B,C,D), 2026-11-12: a failed bun install leaves an empty `node_modules` (D observed), and the failed update leaves the new manifest and lock staged, refused as dirty until the printed recovery command runs (B,C). So `runInstall` removes `node_modules` again on failure, and "the next run installs" holds after the recovery command, with the lock differing or `node_modules` absent.

Pitfalls avoided, binding for the leaves: the consumer proof starts from the real broken state (placeholder bun, no ffmpeg) asserted before the update (C,D); the updater's own fixtures that install with `--ignore-scripts` get the proof (D); whichever of `drop-bun-pin` and `project-wrangler` lands second regenerates `bun.lock` from the merged manifest rather than merging it by hand (C,D).

Drawing kept for Q2:

```text
2a (taken)
+-----------------------------+
| new manifest + lock written |
| rm -rf node_modules         |
| bun install --frozen-lockfile|
|  trusted scripts run        |
|  dropped packages gone      |
+-----------------------------+
```

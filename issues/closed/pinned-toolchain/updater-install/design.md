# Design: updater-install

## Binding decisions, verbatim

From issues/chart/pinned-toolchain/forks/bun-install.md, Taken:

A's picks, 2026-11-12, under full autopilot (operator's words in INTAKE.md). These are A's answers, not operator words. Round written in A's terminal; final shape slots/final-shape.md, focused checks slots/final-check-{B,C,D}.md.

- Q1: 1a. `runInstall` in `run-factory-update.ts` runs `bun install` without `--ignore-scripts`; the two `--lockfile-only` runs in `root-files.ts` `buildStagedLock` keep the flag. Reason (signpost 3a, fewer parts; 7a, one record): the release's `trustedDependencies` is already the one list of packages that must finish installing, and Bun runs only those (P1). Rejected: `bun pm trust` afterwards (runs nothing for trusted packages, C, D observed); running each package's script by hand (second install mechanism); clearing `NPM_CONFIG_IGNORE_SCRIPTS` in the spawn (no consumer is known to set it; C dissent kept).
- Q2: 2a. `runInstall` removes `<cwd>/node_modules`, then runs `bun install --frozen-lockfile`; `needsInstall` keeps gating it, so a no-change update stays instant. Reason (signpost 1a, removes the class "node_modules differs from the lock"; 6a, the same update repairs a built consumer): the only form observed to both remove a dropped package and finish an unfinished one (P2). Cost: one full install per lock-changing update, about 0.5 s warm on the real tree; a cold cache downloads, including ffmpeg-static's binary. Rejected: `--force` (keeps a dropped package, P2; B and C picked it before the observation); plain frozen install ("no changes"); per-package detect-and-delete (a rule per package). Binding: an install failure keeps today's recovery message and leaves the marker unwritten; the next run installs because node_modules is absent.
- `engines.bun` stays `>=1.3.4`. Raising it to `>=1.4.3` changes what blocks an update, which is the operator's (signpost 4a, N4), and the chart's outcome does not need it. Recorded for the operator under Off route. B and C dissent (C: the updater's engines refusal is the one guard every consumer update passes).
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



Excluded here, owned elsewhere: Q3 (the bun pin, its checks, the trust entry) belongs to `drop-bun-pin`; all of forks/pages-wrangler.md belongs to `project-wrangler`.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: each criterion is proven by the cheapest test at the updater's real boundary, the runner run against a fixture consumer through the existing harness (`.claude/skills/admin-factory-update/test/fixture-harness.ts`, `root-registry.ts`, `release-publisher.ts`); a package whose install script writes a marker file is test input, not machinery. Criterion 1 is the bug fix: its test fails before the change (the marker stays absent under `--ignore-scripts`) and passes after. Criteria 2 to 4 each show one deliberate break turning red (an install that keeps `node_modules`, an install on every update, a marker written after a failed install). Its criteria run on the harness's fixture registry; no outside call and no grant. (A,D)

## Leaf architecture

Owned surfaces: `runInstall` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`; tests under `.claude/skills/admin-factory-update/test/`.

Interface: `runInstall(cwd)` removes `<cwd>/node_modules` (recursive, a symlink removed as a link), then spawns `bun install --frozen-lockfile` in `cwd` with inherited stdio; on a spawn error or non-zero status it removes `<cwd>/node_modules` again, because a failed bun install leaves an empty `node_modules` behind (D observed, bun 1.4.4, 2026-11-12), then keeps today's `failBoth(... + RECOVERY_COMMAND, 1)`. (A,D)

Consumers of the changed state:
- A failed install leaves the new manifest and lock staged; the next run refuses them as dirty until the printed `RECOVERY_COMMAND` restores them from HEAD (B,C, `install.fixtures.ts` failure case runs that command). After it, `needsInstall` returns true either because the staged lock differs from HEAD again or because `node_modules` is absent (the removal on failure); together these give criterion 4 in both cases. (A,B,C,D)
- The marker write and commit that follow `runInstall` in the runner's mutation sequence run only after it returns; criterion 4 relies on that order. Open for the plan: confirm no step between `runInstall` and the marker write reads `node_modules`.
- The incoming release's runner takes over in the same update (`runReleaseRunner`, proof P5), so the new `runInstall` acts in the update that carries it.
- `buildStagedLock` in `root-files.ts` keeps `--ignore-scripts` on its `--lockfile-only` runs; excluded (Off route).
- Open for the plan: whether `root-registry.ts` can serve a package with an install script and a `trustedDependencies` entry, or the fixture needs a local tarball; and which existing fixture files install consumers with `--ignore-scripts` as setup (`replay-consumer.ts`, `root-lock.fixtures.ts`, `transition-single.fixtures.ts`) and stay as setup.
- Open for the plan: whether the updater can run with `cwd` inside the framework source checkout itself, where removing `node_modules` would hit the developer's own tree; if it can, name what already refuses or guards that case.

Exclusions: no change to `needsInstall`, the lock staging, the environment of the install spawn, the bun pin or wrangler.

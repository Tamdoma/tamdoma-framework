# Fork bun-install, merged notes

A merged slots/bun-install-{B,C,D}.md with A's own view, 2026-11-12. Tags name the slots whose own notes state the line.

## Q1. Install scripts in the updater's install

- Drop `--ignore-scripts` from `runInstall` only; keep it on the two `--lockfile-only` runs in `buildStagedLock` (A,B,C,D). Reason: the release already declares which packages need scripts (`trustedDependencies`); bun runs only those and the root's own scripts; the release manifest has no root lifecycle script (D checked). Cost: a lock-changing update needs the network for ffmpeg-static's download on a cold cache (C); a consumer's own root scripts and trusted names run, as in any plain install (B,C,D).
- Rejected: `bun pm trust` afterwards, observed "0 scripts ran" for already trusted packages (C,D); running each package's script by hand, a second install mechanism (A,B,C,D); replacing ffmpeg-static (D).
- Pitfall: `NPM_CONFIG_IGNORE_SCRIPTS` or a consumer `bunfig.toml`/`.npmrc` can still disable scripts (B,C). C: the install spawn controls that variable; B: show the conflict rather than override consumer policy.
- Pitfall: the updater's own fixtures install with `--ignore-scripts` and would keep passing against old behavior (D); the proof belongs in that test set.
- Not asked: does any doc tell a human to run `bun install --ignore-scripts` (C).

## Q2. Repair of a consumer already left unfinished

- Delete the root `node_modules`, then `bun install --frozen-lockfile` (D; A verified). Reason: the only observed form that both removes a dropped package and finishes an unfinished one; node_modules then equals the lock. Cost: full install per lock-changing update, 0.47-0.5 s warm on the real 807-package tree (A,D).
- `--force` (A map, B, C): rejected after observation. With the updater's order (new manifest and lock written first, old node_modules in place), `--force` finishes ffmpeg-static but leaves the dropped `node_modules/bun` and `.bin/bun` in place, so `bun run` still fails (D E2; A reproduced 2026-11-12 on the real lock with bun removed: `[--force] bun pkg: node_modules/bun bin: node_modules/.bin/bun ffmpeg: 79826272`; `[rm node_modules] bun pkg: gone ffmpeg: 79826272`).
- Rejected: plain frozen install, "no changes" (A,B,C,D); detect-and-delete unfinished packages, a per-package rule (B,C); separate operator step or doctor (B,C).
- Keep the `needsInstall` gate so no-change updates stay instant (C lean; A).
- Pitfall: install fails after node_modules is deleted (offline). `needsInstall` is true when node_modules is absent, so the next run installs again; the failure message names the command (D).
- Pitfall: the proof could pass from a healthy start; the scratch consumer starts from the real broken state (placeholder bun, no ffmpeg), asserted before the update (C,D).
- Pitfall: a consumer whose `bun run` is already dead cannot start `bun run framework:update`; it starts the updater once with `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts` (A,B,D). Owner the operator, for live consumers.

## Q3. The bun pin, its checks and the floor

- Remove the `bun` devDependency and its trust entry, delete `verify-bun-pin.ts` and the `bun:verify-pin` entry in `framework:verify:cheap` (C) or rewrite it as a `Bun.version` vs `engines.bun` check (D), drop the revision-prefix test, keep the stall repro test (A,C,D). Reason: the pin's own exit condition shipped (released 1.4.3 passes the repro, A observed); hooks never ran on it (D); a project bun ahead of system bun is what made a skipped script fatal (A,C,D).
- Exact `1.4.3` stable pin with stable identity checks (B). Reason: keeps exact runtime control; the floor is only checked by the updater. Rejected by A,C,D: keeps the shadowing and the postinstall dependency.
- Floor: raise `engines.bun` to `>=1.4.3` (C,D), a change to what blocks an update, operator's under N4 (B,C,D). A: keep the floor; the repro test fails by name inside selftest (its inner `spawnSync` has a 2 s timeout, so a stall shows as `exitedDueToTimeout: true`, not a hang) and is the detector for the only thing the pin guarded.
- `ffprobe-static` trust entry: no script, does nothing; remove (D) or leave (C). Consumers keep merged trust names anyway (D E4, `planPackage`).
- Pitfall: D notes a `1.4.3-canary` build fails `>=1.4.3` under semver.
- Not asked: does any consumer path run `bun test --isolate` (D); who catches the next bad bun (C).

## Where slots differ

- Q2: `--force` (B,C) vs delete node_modules (D, A after reproducing D's observation).
- Q3: remove (A,C,D) vs exact stable pin (B); floor raise (C,D) vs keep (A).

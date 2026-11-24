# tool-install merged notes (2026-11-24)

## Q1 options
- (a) the pages runner installs its own tool folder (A,B,C). Reason: today's halt text is the whole fix, `bun install --frozen-lockfile --cwd <root>`, with no decision in it; installing at the one reader removes the manual step, while (b), (c), (d) move or refill elsewhere and the stock can drain again before deploy (B,C). Covers fresh clone, updater that stopped early, pin bump, re-entered walk, shutdown and decommission routes, all through `assertWranglerVersion` (B,C). Ships in the runner, so no updater delay, the reason design 2a rejected an updater install (A,B,C). Only deploying consumers pay the download (A,B,C).
  - Lives in the pages skill's `assertWranglerVersion`, not the shared `wrangler-bin.ts`; the workers runner calls the same resolver with a client site folder that is not the framework's to install (B).
  - `run-network.ts` calls it once before the reconcile loop on a real run, so a tool fault gives one halt and no per-site failed `09-deploy` ledger entries, and it covers `reconcilePendingSite`, which calls wrangler unprobed (B).
  - Install triggers: missing and mismatch (A,B,C); `failed` too (B: an interrupted install leaves a binary that fails `--version`) vs never on `failed` (C: could clobber a test shim or mask an environment defect).
  - Remove `<root>/node_modules` before the install and again on failure, as the updater's `runInstall` does (A,C). A wanted one shared install function with the updater; the updater's three files import only Node built-ins (B), so the updater keeps its own.
  - One printed line before the install naming the folder and version (B).
  - After a failed second probe the halt carries the install output, expected and reported versions (A,B,C).
- (b) updater installs `.claude/tools/*`: rejected; charges non-deployers, misses a fresh clone at the current release (the updater exits "Already at X" before its install step), exits before it on `--check` and the local-edit stop (A,B,C).
- (c) foundation-init probe: rejected; `entry_phases` omits it so re-entered walks skip it, far from use, still a manual halt, cross-skill coupling (A,B,C).
- (d) purchase preflight probe: rejected; still a halt, purchase knows a deploy tool, lands in `runPurchase` owned by open leaf preflight-before-spend (A,B,C). B: with (a) the case it guards shrinks to a registry outage at deploy, fixed by a rerun.
- (e) install-or-pass at `network-human-gate` (B, not picked: second call site, gains only the outage case).

## Evidence
- Inspected `wrangler-runner.ts`, `wrangler-bin.ts`, `run-network.ts`, preflight `runPreflight`, `deploy-core.ts` `readActiveDeployment`, blueprint order and `entry_phases`, `run-factory-update.ts` no-op exit (A,B,C).
- The replay harness already runs this exact install for this folder (`run-satellite-update-replay.ts`) (B,C).
- `deploy-core.test.ts` has a missing-binary halt test and a real install of the 4.54.0 pin test (B,C).
- `bun install` works with `[install] auto = "disable"` present (B,C probes, Bun 1.4.5).
- No deploy lock found under `dev-cf-pages-deploy/scripts` (A grep).

## Pitfalls
- Install fails after the spend (registry down): one halt with install output, no site ledger entry; a rerun finishes (B). Remains.
- Tests reaching a real download: the installer is passed in; the missing-binary test passes a failing one; the existing real-install test becomes the self-install proof (B). C: or install only when `package.json` and `bun.lock` exist at the root.
- Pin homes drift (`data/wrangler-version.txt` vs tool `package.json`/`bun.lock`): the install succeeds and the second probe reports mismatch every run; the halt names both versions (B). B asks what ties them.
- Two deploys installing at once: C proposes an O_EXCL lock; B asks for a probe. No pages deploy lock exists.
- `project-wrangler.fixtures.ts` asserts design 2a's halt; it is rewritten to the self-install property (C).
- Dry run never probes; not a defect under (a) (B).

## Differ
- Install on `failed` (B) vs not (C). Concurrency lock (C) vs probe (B). Test seam: passed-in installer (B) vs manifest-presence guard (C).

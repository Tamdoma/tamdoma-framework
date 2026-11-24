# Blind notes, slot B: tool-install (#803, deploy half)

Code read at HEAD cd021adb3d on 2026-11-24. No Cloudflare call, no `.env` read, no tracked file changed, nothing installed into the repository, no other slot's notes opened.

## Q1. Where is the `.claude/tools/pages-wrangler` install guaranteed?

### 1. Pick: (a), with three corrections

The pages runner installs its own tool folder when the probe is not `ok`, probes again, and halts only when the second probe is not `ok`.

- C1. The install lives in the pages skill's `assertWranglerVersion`, not in the shared `wrangler-bin.ts`. The workers runner calls the same resolver with a client site folder as root. That folder is not the framework's to install.
- C2. `run-network.ts` calls it once before the reconcile loop on a real run. Today the first probe sits inside each site's preflight. A missing binary writes one failed `09-deploy` ledger entry per site and ends `NETWORK_INCOMPLETE`. A tool fault is not a site fault. One call before the loop gives one halt and no site entries. It also covers `reconcilePendingSite`, which calls wrangler with no probe.
- C3. Any status other than `ok` starts the one install, including `failed`. The fork lists only missing and wrong version. An interrupted install can leave a binary that exits non-zero on `--version`. The halt after a failed second probe carries the install output, the expected version and the reported version. It does not tell the operator to run the install again.

Reason:

- Today's halt text already holds the whole fix: `run bun install --frozen-lockfile --cwd <root>`. It contains no decision. The script can run that line itself. Option (a) removes the manual step. The other three options move the halt.
- It covers every way the install goes missing or stale: a fresh clone, an updater run that stopped early, a pin bump in a release, a re-entered walk, the shutdown and decommission routes. All of them pass `assertWranglerVersion`.
- It ships inside the runner, so it reaches a consumer whichever updater version applied the release. That delay was the reason design 2a rejected an updater install.
- Only a consumer that deploys pays the download.
- Product scripts already run `bun install` in six places, and the replay harness runs this exact command for this folder.

Cost: about 20 product lines in one file and one call in `run-network.ts`. Two existing tests change (P2). The first deploy on a machine downloads the tool once (179 MB per the fork's Carries, not measured by me).

Stocks and loops: the stock is "tool-folder install that matches the pin". It drains on a clone, on a `node_modules` removal and on every pin bump. The product has no inflow today. The only inflow is the operator typing the command after a halt. So each drain reaches the last phase, after the spend. Option (a) puts the inflow at the one reader of the stock, at the moment of the read. The stock cannot drain between the refill and the use. Options (b), (c) and (d) refill or check at another place and time, and the stock can drain again before deploy.

This reverses design 2a of `pages-wrangler-home`. 2a was A's pick under full autopilot, not operator words. #803 is its observed cost.

### 2. Rejected

- (b) the updater installs every `.claude/tools/*` folder. It charges consumers that never deploy. It misses a fresh clone at the current release, because the updater exits "Already at X, nothing to do." before its install step. It also exits before that step on `--check` and on the local-edit stop (exit 2). The runner still needs its probe and both halt codes, so nothing is removed.
- (c) a probe at `foundation-init`. `entry_phases` omits that phase, so a re-entered walk skips it. Sixteen phases and often days separate the probe from the use. The shutdown and decommission routes never pass it. It is still a halt with a manual step.
- (d) a probe in the purchase preflight. It is the only option that checks before the spend. It is still a halt. It makes the purchase skill know a deploy tool, and it lands in `runPurchase`, which the open leaf `preflight-before-spend` owns. With (a) the case it guards shrinks to a registry outage at deploy time. A rerun fixes that. The seed reports that the second deploy run finished all five sites.

### 3. Evidence

| Fact | Tier | Source, date |
|---|---|---|
| The deploy halted `NETWORK_INCOMPLETE` on all 5 sites after the domains were bought. The worker ran the install, and the second run deployed all 5. `framework:update` had run the same day. | operator-reported in the seed, unverified | INTAKE.md `## Source: Tamdoma/tamdoma-framework#803`, `## Observation` and `## Urgency` |
| `assertWranglerVersion` halts `WRANGLER_NOT_INSTALLED` with the full install command in the message, and `WRANGLER_VERSION_MISMATCH` for `failed` and `mismatch`. It never installs. | better-than-training (inspected) | `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` `assertWranglerVersion`, 2026-11-24 |
| The shared resolver spawns only `<bin> --version`. Statuses are `ok`, `missing`, `failed`, `mismatch`. | better-than-training, Explore lookup | `.claude/skills/_shared/libraries/wrangler-bin.ts` `resolveWrangler`, 2026-11-24 |
| The workers runner calls the same resolver with `projectRoot` | better-than-training (inspected) | `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`, the `resolveWrangler` call, 2026-11-24 |
| The probe runs in each site's preflight, only when the run is not a dry run. No probe exists before the site loop. | better-than-training (inspected) | `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` `runPreflight`; `scripts/run-network.ts`, the reconcile loop and the site loop, 2026-11-24 |
| `readActiveDeployment` in the reconcile path calls `run.wrangler.json`. The runner spawns `wranglerBin(wranglerRoot())` directly. | better-than-training (inspected). What a missing binary does there is not traced. | `scripts/deploy-core.ts` `readActiveDeployment`; `wrangler-runner.ts` `createWranglerRunner`, 2026-11-24 |
| The updater's install step handles the root only and sits after the no-op exit | better-than-training (inspected) | `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, the "Already at" exit and the `needsInstall(cwd)` call, 2026-11-24 |
| `--check` and the local-edit stop also exit before the install step | better-than-training, Explore lookup, not spot-checked | same file, 2026-11-24 |
| The only code that installs the tool folder is the replay harness, with this exact command | better-than-training, Explore lookup | `.claude/workflow/scripts/run-satellite-update-replay.ts`, the `Bun.spawnSync(['bun', 'install', '--frozen-lockfile', '--cwd', toolRoot]` call, 2026-11-24 |
| `entry_phases` omits `foundation-init`. Purchase is phase 15 and deploy is phase 16. | better-than-training, Explore lookup | `.claude/workspaces/seo/blueprints/satellite-network-v2.md` frontmatter and phase list, 2026-11-24 |
| Six product scripts run `bun install` themselves | better-than-training, Explore lookup, not spot-checked | `run-factory-update.ts` `runInstall`, `dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`, `dev-build-emdash/scripts/run-upgrade.ts` and `write-profile.ts`, `admin-emdash-fleet/scripts/run-restore-drill.ts`, `admin-client-handover/scripts/run-client-handover.ts`, 2026-11-24 |
| Design 2a: "no second install path", picked by A under autopilot, with C and D dissenting | better-than-training (inspected) | `issues/closed/pages-wrangler-home/pages-wrangler-home/design.md`, 2026-11-24 |
| A test expects the missing-binary halt on a fixture, and another test runs the real install of the 4.54.0 pin | better-than-training (inspected) | `dev-cf-pages-deploy/test/deploy-core.test.ts`, tests "preflight halts WRANGLER_NOT_INSTALLED naming the project-local path" and "the named install command installs the real 4.54.0 pin from another directory", 2026-11-24 |
| The pin sits in `data/wrangler-version.txt` (4.54.0) and again in the tool folder's `package.json` and `bun.lock` | better-than-training (inspected) | both files, 2026-11-24 |
| The open leaf's purchase preflight names no wrangler check | better-than-training, Explore lookup | `issues/open/satellite-spend-shown/purchase-preflight/preflight-before-spend/brief.md`, 2026-11-24 |
| `bun install` still works with `[install] auto = "disable"` in the folder's `bunfig.toml` | better-than-training (my probe, Bun 1.4.5) | scratch probe, 2026-11-24 |

### 4. Pitfalls

- P1. The install fails after the spend (no network, registry down). This remains. The domains stay bought and a rerun finishes the deploy. Removed in part by C2 and C3. Done-criterion: a failed install ends the run with one halt that holds the install output and writes no site ledger entry.
- P2. Tests start a real download. The missing-binary test would now reach the install. Removed by a part of the option: the install is a dependency the test passes in, and that test passes one that fails. The existing real-install test becomes the proof of the self-install. No new network test.
- P3. The lock and `wrangler-version.txt` drift apart. The install then succeeds and the second probe still reports `mismatch` on every run. Removed by C3, which names both versions, and by the question in part 5.
- P4. The operator sees a silent pause during the download. Removed by a part of the option: one printed line before the install that names the folder and the version (signpost 7a).
- P5. A dry run still never probes. Under (a) this is not a defect, because the real run installs. Record it in the leaf.
- P6. Two deploy processes install into the same folder at once. I did not check whether a lock stops two pages deploys from running together. Removed by a probe before handoff.

### 5. Missing questions and options

- Q1. What ties the two homes of the pin together? I did not look for a check. Under signpost 1a the leaf should name one, or record the gap.
- Q2. Does the door want the per-site failed ledger entries for a tool fault? The fork does not ask. C2 says no.
- Missed option (e): run the same install-or-pass call at `network-human-gate`, the last step every walk passes before the spend. I do not pick it. It adds a second call site in another skill, and its only gain is the registry-outage case in P1.
- No option needs a hook (signpost 4a).

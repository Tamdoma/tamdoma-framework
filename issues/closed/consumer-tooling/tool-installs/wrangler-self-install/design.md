# Design: wrangler-self-install

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`


A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.


### tool-install (forks/tool-install.md), heading `## Taken`


A's pick under full autopilot (signposts: A), 2026-11-24. Not operator words.

Q1: (a), inside the pages skill's `assertWranglerVersion`, not the shared resolver. Binding decisions:
1. Any probe status other than `ok` runs one install when the tool folder holds a `package.json`: print one line naming the folder and the pinned version, remove `<root>/node_modules`, run `bun install --frozen-lockfile --cwd <root>` with `process.execPath` as the Bun binary, remove `node_modules` again if the install fails, probe again. A second non-ok probe halts `WRANGLER_NOT_INSTALLED` (missing) or `WRANGLER_VERSION_MISMATCH` (failed or wrong version) carrying the install output and probe stderr through `redact`, the expected and the reported version, and the manual command for an offline retry.
2. When the tool folder holds no `package.json`, no install runs and the halt names the missing `package.json` instead of the install command.
3. The installer is a parameter of `assertWranglerVersion` whose default is the real install.
4. `run-network.ts` calls `assertWranglerVersion` once before the reconcile loop on a non-dry run, so a tool fault is one halt and writes no per-site failed ledger entry.
5. No install lock.
6. The updater keeps its own `runInstall` (it inherits stdio and exits the process; the runner captures output).
Reason: today's halt text is the whole fix with no decision in it, so the one reader of the stock refills it at the moment of use; this covers fresh clones, an updater that stopped early, pin bumps, re-entered walks and the shutdown routes, ships inside the runner so no updater delay, and only deploying consumers pay the download. Design 2a of pages-wrangler-home (A's pick under autopilot, C and D dissenting) is superseded; #803 is its observed cost.
Rejected: (b) charges non-deployers and misses three updater exits; (c) skipped by re-entry, far from use, still a manual halt; (d) still a halt, couples purchase to a deploy tool, and lands in `runPurchase` owned by open leaf preflight-before-spend; (e) a call at network-human-gate (second call site for the registry-outage case only); an install lock (adds a stale-lock state to guard a rare race that the next run repairs, lease is one per checkout).
Standing dissent (C): never install on `failed` (a persistent environment defect becomes a reinstall from cache on every rerun); add an O_EXCL install lock (a hand-started second deploy could remove `node_modules` under a live wrangler).
Proof decisions: own test of the failed-install halt through the installer parameter; `project-wrangler.fixtures.ts` criterion 4a proves the self-install over the shipped manifest and lock (the one real network install) and 4b (the hand-run command) goes; `deploy-core.test.ts` "the named install command installs the real 4.54.0 pin from another directory" is deleted under signpost 5a.


Correction after the leaf review (2026-11-24, A, autopilot; slots/leaf-review-{B,C}.md): decision 4 is withdrawn. A network-level probe adds a `wrangler --version` call to a hash-identical update, which the skill promises makes no wrangler call (`SKILL.md` network route; `test/redeploy-reconcile.test.ts` "hash-identical update publishes the snapshot and closes without any wrangler call") (C). With decision 1 the per-site preflight repairs the tool folder at the first site that needs wrangler, so the extra call guarded only a registry outage, where each affected site keeps its failed ledger entry carrying the install output and the next run retries. Rejected: probing only when some site will call wrangler (C (b): a second definition of which sites call wrangler). The installer inherits the process environment, as the updater's `runInstall` does, so proxy and registry variables reach it (B W4).

### Excluded

list-mode belongs to leaf list-crawl. root-install belongs to leaf no-auto-install; this leaf relies on none of its decisions.

### Standing design

/home/ivan/.akrogon/releases/1f563e7d7ee7834202bea770f4d4aa66be954670/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criteria 2 and 3 are own tests through the installer parameter and the existing fixture tool folder (`test/_helpers/site-fixture.ts`), each shown red against one deliberate break; no test reaches the registry except criterion 1, which reuses the existing factory-update fixture that already performs the one real install. Two tests are deleted under signpost 5a (criterion 1). Criterion 4 is an existing test that pins a property this leaf must keep. No Cloudflare call, no paid launch, no `.env` read.

## Held disagreements

- not a decision, the decision stands. Against tool-install binding decision 1 (install on `failed` too): a persistent environment defect makes every rerun remove `node_modules` and reinstall from Bun's cache (C, slots/final-check-C.md). Answered by B (slots/forks-rebuttal-B.md T1): Bun's frozen install does not repair a damaged package without removal, and the halt still carries the stderr. State: unanswered by the operator.
- not a decision, the decision stands. Against binding decision 5 (no lock): two hand-started deploys from one checkout could remove `node_modules` under a live wrangler (C). Answered by B (T2): one orchestration lease per checkout, the race needs two non-ok probes, and the next run repairs it. State: unanswered by the operator.

## Leaf architecture

- Owned surfaces: `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (`assertWranglerVersion`), `test/deploy-core.test.ts`, `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts`.
- Interface: `assertWranglerVersion(expected, install = realInstall)`; the installer takes the root and returns exit code and captured output. Halt codes unchanged.
- Shared resolver: `.claude/skills/_shared/libraries/wrangler-bin.ts` (`resolveWrangler`, `wranglerRoot`, `pagesWranglerRoot`) is unchanged. The workers runner (`dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`) calls the resolver with a client site folder as root and is excluded: installing there would write a client's `node_modules`.
- Consumers of changed state: both pages preflights (`runPreflight`, `runShutdownPreflight` in `subroutines/validation/preflight/index.ts`) keep calling `assertWranglerVersion`; the first one with a non-ok probe installs, later sites probe `ok`. `run-network.ts` is unchanged: a halt after a failed install is captured per site by `captureSiteHalt` as today, now carrying the install output. `reconcilePendingSite` calls wrangler unprobed, as today. A hash-identical update calls neither preflight and stays wrangler-free.
- Replay harness: `workflow/scripts/run-satellite-update-replay.ts` installs the real tool folder in a consumer copy, then `installOfflineCloudflare` places a stub at `<tool root>/node_modules/.bin/wrangler` that answers `--version` with 4.54.0, so the probe is `ok` and nothing installs. Condition: that stub's probe must stay `ok`, or the self-install replaces it with the real wrangler (B W5).
- Environment: the probe passes `{ PATH }` only; the installer inherits the process environment, as `runInstall` does. The test "wrangler runs the tool-folder binary with a wrangler-free PATH" plants a decoy `bun` on PATH, hence `process.execPath`.
- Exclusions: the updater's `runInstall` in `admin-factory-update/scripts/run-factory-update.ts` (it inherits stdio and exits the process); any install lock; the purchase preflight (open leaf preflight-before-spend owns `runPurchase`); root `bunfig.toml` (leaf no-auto-install).
- Concurrency: no lock (binding decision 5); a hand-started race halts at worst once and the next run repairs it.
- Shared version reader: unchanged; the two private `requiredWranglerVersion` readers in `deploy-core.ts` and `shutdown-core.ts` are out of scope.

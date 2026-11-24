# Pages-wrangler tool install (#803, deploy half)

## Question

Q1. Where is the `.claude/tools/pages-wrangler` install guaranteed, so a satellite walk never learns it is missing after domains are bought?

- (a) The pages wrangler runner installs it itself: when its probe finds the binary missing or the wrong version, it runs `bun install --frozen-lockfile --cwd <tool folder>` once and probes again, halting `WRANGLER_NOT_INSTALLED` / `WRANGLER_VERSION_MISMATCH` with the install's output only if that fails.
- (b) `framework:update` installs every `.claude/tools/*` folder beside the root install.
- (c) A satellite phase-1 (foundation-init) preflight probes the tool binary and halts naming the install command.
- (d) The purchase route's run-start preflight probes the tool binary before the first registration POST.

### Carries

- Signposts 3a (one executable definition), 4a (hooks keep hard safety only), 7a (no commitment the operator did not see; purchase route runs its own preflight), 8a (new walks only).
- Prior decision, issues/closed/pages-wrangler-home (design 2a): no updater install step; the first pages preflight halts naming `bun install --frozen-lockfile --cwd <tool folder>`. Standing dissent then: C and D wanted the updater to install the tool folder.
- Prior decision, issues/chart/pinned-toolchain/forks/pages-wrangler.md: one shared resolver `_shared/libraries/wrangler-bin.ts`; pages pin 4.54.0 in `dev-cf-pages-deploy/data/wrangler-version.txt`.
- Open leaf issues/open/satellite-spend-shown/purchase-preflight/preflight-before-spend owns `runPurchase`'s run-start preflight (#853).
- Opening map G7: C recommended a phase-1 satellite preflight over an updater install (179 MB for non-satellite consumers); map pitfall 6: the pages-wrangler-home leaf created a folder nothing installs (B,C).
- Operator instruction (INTAKE.md), verbatim, scope every chart of this session.

## Findings

Blind notes slots/tool-install-{A,B,C}.md, merged, rebuttals, final shape and focused checks as in list-mode (2026-11-24).

- `assertWranglerVersion` (`dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`) halts `WRANGLER_NOT_INSTALLED` / `WRANGLER_VERSION_MISMATCH` naming `bun install --frozen-lockfile --cwd <root>` and never installs (A,B,C).
- The probe runs inside each site's preflight; `run-network.ts` captures each halt as a failed `09-deploy` ledger entry and ends `NETWORK_INCOMPLETE`; `reconcilePendingSite` calls wrangler unprobed (B).
- Blueprint order: network-build, reviews, human gate, per-site-domain-purchase, network-deploy; `entry_phases` omits foundation-init (A,B).
- The updater exits "Already at X" and on `--check` and the local-edit stop before its root-only install step (B, C).
- The workers runner calls the same shared resolver with a client site folder as root (B).
- `bun install --frozen-lockfile` with an unchanged lock prints "no changes" and does not restore a file deleted inside an installed package; only removing `node_modules` first repairs it (B probe, Bun 1.4.5, 2026-11-24).
- `bun install --cwd <folder>` with no `package.json` installs the nearest parent project, or fails at once when none exists above (B probe, 2026-11-24).
- The deploy test fixture's tool folder holds only `node_modules/.bin`, no `package.json` (`test/_helpers/site-fixture.ts`) (B,C).
- `deploy-core.test.ts` "wrangler runs the tool-folder binary with a wrangler-free PATH" plants a decoy `bun` on PATH; probe stderr passes through `redact` (B final check).
- No pages deploy lock exists under `dev-cf-pages-deploy/scripts` (A grep); the orchestration lease is one per checkout (`hooks/infrastructure/session-lease.ts`) (B).
- The replay harness already runs this install for this folder (`run-satellite-update-replay.ts`) (B,C).

## Charting proofs

- P-tool-1, operation: `bun install --frozen-lockfile --cwd .claude/tools/pages-wrangler` against the public npm registry. Record: issues/closed/pages-wrangler-home (charting probe P1 and its criterion 4, a real frozen install from the shipped manifest and lock reporting 4.54.0 under a wrangler-free PATH); `admin-factory-update/test/project-wrangler.fixtures.ts` C4 runs it in `framework:verify`. Identity: the local user, no credential. Version: wrangler 4.54.0 pin, Bun 1.4.5. Cleanup: fixture temp folders. Limits: proves the install from the shipped files, not a registry outage.
- P-tool-2, key part: `bun install` with a stale damaged `node_modules` does not repair without removal; with no `package.json` it installs the parent project. Record: B's scratch probes, Bun 1.4.5, 2026-11-24 (slots/forks-rebuttal-B.md T1, T3). Limits: Bun 1.4.5 only.
No paid call.

## Taken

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

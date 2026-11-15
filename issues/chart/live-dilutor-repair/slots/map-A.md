# Map A: live-dilutor-repair (#624)

HEAD 048383df93. Read-only. One free GET.

## Findings

- F1 Reproduces. `predeploy-dilutor-swap.ts` `main` writes `appendWithdrawal` before `loadSwapContext`, then plans ideas only over `ctx.neverDeployed`; deployed citing sites end in `not_covered`. The comment says the order is deliberate so the same run's eligibility subtraction includes the URL.
- F2 `dilutor-opener.ts` `loadSwapContext` splits sites with `deployedSiteIds` (`lib/deployed-set.ts`: a completed `09-deploy` phase-log row or a current snapshot). `recordSwapIdeas` adds only `baseline: 'none'` rows (create and append modes both iterate `ctx.neverDeployed`).
- F3 The cycle model already supports deployed entries with ideas: `lib/update-cycle.ts` `CycleSite` carries `baseline_revision`/`baseline_dist_tree_hash` for deployed sites; publish cadence (`run-drip-cadence.ts`) writes `dilutor_refresh` ideas into deployed entries; `prepare-briefs.ts` `resolveSiteIdeas` turns any open entry's `dilutor_refresh` into a `dilutor-choice` unit regardless of baseline kind.
- F4 `admin-satellite-republish/scripts/republish.ts` `republishSite` builds a deployed entry from `currentSnapshot` and checks it against the last completed `09-deploy` `output_hash` (not the current dist, "the operator may already have rebuilt"), appends into an open cycle or opens one, halts `REPUBLISH_CYCLE_BUSY` / `REPUBLISH_BASELINE_MISSING` / `REPUBLISH_BASELINE_MISMATCH`. Its entry has no ideas. This is the exact baseline a deployed swap entry needs.
- F5 `update-cycle.ts` `affectedSites`: with an open last cycle, content-review and build act only on sites holding an open entry. `prepare-briefs.ts` `planRun`: an open entry with no ideas and an existing `weave-manifest.json` emits no units. So re-entering at `content-review` with one deployed entry for site-8 re-weaves only site-8's citing pages (answers the report's open question about content-review scope, by code reading; not run).
- F6 `audit-core.ts` `checkDilutorLiveness` throws `DILUTOR_LIVENESS_UNVERIFIED` on any `challenge` or `unverified` row. Locked terminal by issues/chart/dilutor-liveness forks/liveness-agreement.md Taken Q4 (2026-10-21), with the cost stated: "a host that later blocks `Bun/x` stops network-build until its sources are replaced". The missing piece is that replacement on a deployed site.
- F7 `render-sites.ts` `renderSites` breaks the target loop on the first render or audit failure (`networkBuildFailed ... break`), so sites after site-8 never render and the network comparison never runs. A second challenged URL on a later site is found only one full content-review loop later.
- F8 Runbook `satellite-network/runbook.md` section Satellite Commands (predeploy paragraph) and the `verify-network` paragraph name "publish cadence" as the deployed remedy for `VERIFY_WITHDRAWN_DILUTOR_LINK`; publish cadence plans the whole network over five classes and refuses on an open cycle, so it is not a one-URL route.
- F9 Probe 2026-11-13T22:12:50Z, this host, Bun 1.4.4: `fetch('https://jaxpubliclibrary.org/about-library', {redirect:'manual', signal: AbortSignal.timeout(20000)})` (the audit's request shape) returned 403, `cf-mitigated: challenge`, `server: cloudflare`. The challenge is current, not a one-off.
- F10 No external API, CLI or paid call is needed by any option below: every path is local ledger, artifact and fixture work. The liveness GET is the audit's existing behavior and stays unchanged.

## Forks

- Q1 Route for one dead or challenged dilutor on a deployed site.
  - a (A recommends) The swap command covers deployed citing sites too: for each, it reuses the site's open entry or adds a deployed-baseline entry built by the same function `republishSite` uses (shared, not copied), and appends the same `dilutor_refresh` idea; the operator re-enters at `content-review`; deploy's live branch closes the entry. One command for every network state; publish cadence stops being named as the dilutor remedy. Removes the "withdrawal with no idea" bug as a side effect. Cost: the command's name says predeploy.
  - b Refuse on any deployed citing site before writing. Smallest, but the reported rebuild stays blocked.
  - c Skip liveness on a renderer-only rebuild when `dilutors.json` is unchanged since the last pass. Reopens the dilutor-liveness Q4 lock and is a change to what blocks (N4, operator); a dead link would stay live forever.
  - d Hand-add an idea through publish cadence. Network-wide, rejected by the operator in the report.
- Q2 Where deployed preconditions are checked. Recommend: all deployed-site refusals (snapshot missing, baseline mismatch, busy cycle) run before the withdrawal write, with the same code the ledger update uses (signpost 7a), so a halt leaves no withdrawal.
- Q3 Does `renderSites` keep breaking on the first failed site? a: render and audit every target, then halt `NETWORK_BUILD_FAILED` naming every failed site (one rerun finds every challenged URL); b: keep the break. Not a change to what blocks (same halts, same code). Cost of a: renders after a failure are wasted when the failure is upstream of all sites.
- Q4 Name: keep `predeploy-dilutor-swap.ts` or rename to `dilutor-swap.ts`. A leans rename with every reference in the same leaf, since a name that says "never deployed" is what kept operators from running it here.

## Pitfalls

- P1 A halt after the withdrawal leaves `verify-network` flagging a page no idea covers. Removed by Q2.
- P2 Baseline compared to the current dist would refuse after the renderer upgrade rebuilt site-8. Removed by reusing `republishSite`'s comparison to the last `09-deploy` output.
- P3 A deployed entry already open from republish or drip: append the idea into it, never a second entry (cycle model allows one entry per site per cycle).
- P4 Candidate exhaustion on deployed pages: same `PREDEPLOY_NO_CANDIDATES` path and refresh order; no new halt.
- P5 Two routes for the same job: once the swap covers deployed sites, runbook and `verify-network` remedy text must name it, or operators keep reaching for publish cadence.
- P6 Fix forward (6a): the carrying path is `framework:update` into the consumer, then the swap command and `content-review` entry on the live network; the leaf proves it on a fixture network with deployed snapshots.

## Split

One leaf (Q1, Q2, Q4) in the framework repo. Q3 could be a second independent leaf in the same issue (no dependency). No open leaf overlaps (`akrogon status`, 2026-11-13). No operator needs, grants or proofs beyond F9.

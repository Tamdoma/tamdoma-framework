# Map D: live-dilutor-repair

Slot D, blind. Framework HEAD 048383df93 (2026-11-13). Read-only. One free probe run (F7). No other slot's map read.

## Findings

Paths are under `.claude/`. "Opener" means `skills/write-satellite-content/scripts/dilutor-opener.ts`.

- F1 Withdrawal write order reproduces. `predeploy-dilutor-swap.ts` `main` calls `updateNetworkLedger(... appendWithdrawal ...)` before `loadSwapContext`. The new-idea loop runs over `ctx.neverDeployed` only. On a fully deployed network the run writes the withdrawal, plans nothing, and exits 0 through the `needsSwapWrite` early return with `not_covered: ctx.deployedSites`. The `PREDEPLOY_URL_NOT_BOUND` check does not stop it, because a URL in the eligibility file is in `ctx.boundUrls`.
- F2 Deployed split reproduces. Opener `loadSwapContext` splits `config.sites` with `deployedSiteIds` (`workspaces/seo/satellite-network/lib/deployed-set.ts`: completed `09-deploy` entry or a current snapshot). `collectPendingSwapIdeas`, `needsSwapWrite` and `recordSwapIdeas` iterate `ctx.neverDeployed` only. `recordSwapIdeas` adds entries with `baseline: 'none'` only, so it cannot write a deployed entry today.
- F3 A withdrawal on a deployed carrier has no working remedy. `verify-network.ts` `withdrawnRows` scans every site's pages, deployed peers included, and `main` halts `VERIFY_WITHDRAWN_DILUTOR_LINK` naming "publish cadence" for a deployed row. `run-drip-cadence.ts` `main` throws `UPDATE_CYCLE_OPEN` when the last cycle has an open site, and the producer's preflight refuses the same state. A live network mid-rebuild through `/satellite-republish` has an open cycle, so the named remedy refuses. This is worse than the report says: the withdrawal blocks verify and the only named route out is closed.
- F4 Challenge halt reproduces. `audit-core.ts` `fetchDilutorOnce` returns `kind: 'challenge'` on a `cf-mitigated` header containing `challenge`. `dilutorOutcome` maps it to `challenge`. `checkDilutorLiveness` throws `DILUTOR_LIVENESS_UNVERIFIED` for any `unverified` or `challenge` row. `dilutorRetryable` does not retry a challenge. The check reads only `04-content/dilutors.json`. It does not read the ledger, the deployed snapshot or any earlier evidence.
- F5 Loop break reproduces. `render-sites.ts` `renderSites` builds `targets = siteIds ?? affectedSites(ledger, config)`, then renders and audits one site at a time. A `runPerSite` throw records a failed entry, sets `networkBuildFailed` and runs `break`. Later sites are not rendered and the network comparison is skipped. Liveness therefore runs after the site's render and Lighthouse, not before the first write.
- F6 `admin-satellite-republish` cannot swap. `scripts/republish.ts` `republishSite` adds an open entry with the deployed snapshot baseline and `ideas: []`, or returns `already_open`. No documented or coded way adds a `dilutor_refresh` idea to that entry. It is the only code besides cadence that builds a deployed-baseline entry.
- F7 `write-satellite-publish-cadence` cannot do one URL on one site. The producer's default route is `phases/per-network`. The engine checks site-set equality with its own classification, so a proposal must cover every processed site. Its dilutor candidates must be in `00-network/citations.json` (`requireCitation`), not the per-page fit. It refuses an open cycle (F3). `dilutor_refresh` recency (`proposal-inputs.ts` `recencyForSite`) reads every cycle in the ledger, so an idea opened by any other route already counts toward cadence recency with no extra bookkeeping.
- F8 The content lane already runs a `dilutor_refresh` idea on a deployed-baseline entry. Cadence writes exactly that shape (`run-drip-cadence.ts` `cycleIdeas`), and `prepare-briefs.ts`, `verify-network.ts` `updateFindings` and finalize read ideas from `openCycleSite` with no deployed test. Only the opener excludes deployed sites.
- F9 The never-deployed scope was the size of report #362, not a decision against deployed sites. `issues/chart/satellite-frozen-content-repair/forks/dilutor-swap-baseline.md` Taken item 2 chose "an entry per never-deployed site" to keep `affectedSites` membership for unbuilt sites. Its rejected O3 was loosening cadence, not covering deployed sites in the opener.
- F10 Real reply, 2026-11-13T22:12:39Z, this host, Bun 1.4.4, the audit's exact request (`fetch(url, {redirect: 'manual', signal: AbortSignal.timeout(20000)})`, no headers): `https://jaxpubliclibrary.org/about-library` answered 403 with `cf-mitigated: challenge`, server `cloudflare`. The site root answered the same. In the same minute `curl` with its default identity got HTTP 200 for the same URL. The host blocks Bun's identity, not the page. The report's hand check agrees.
- F11 Membership risk. `affectedSites` returns every config site when the ledger has no cycle, and only open-entry sites once any cycle exists. A new cycle naming only site-8 would shrink a later `run-sites.ts --upgrade` from 15 sites to 1 unless the other sites hold open entries. The consumer repo is not on this machine, so the reported network's cycle state is unverified.

## Locks from closed charts

- K1 dilutor-liveness, `forks/liveness-agreement.md` Taken Q4 (2026-10-21) and the 2026-10-18 carry: `unverified` and `challenge` are terminal, no browser exit, no bypass. Its accepted cost reads "a host that later blocks stops network-build until its sources are replaced". The cost was weighed for sources that can be replaced. F1 to F3 show a live network cannot replace. Q1 also binds: the audit sends the runtime default identity, same as sourcing. Reopened by: Q2 option b and c below, and any second probe identity. Not reopened by: Q1 options.
- K2 dilutor-liveness Off route: a network-level probe-once cache was left as later work because it changes per-site evidence ownership. Not a lock. Q3 option a keeps per-site evidence.
- K3 swap-candidate-drain, `forks/withdrawn-urls.md` Taken 1a and corrections: one ledger list, `predeploy-dilutor-swap` is its only writer, written first in `main` so it survives every later halt, permanent. Correction 3a: "deployed-site exclusions are unchanged". Q1 option a keeps the writer and the survive-every-halt rule and changes only which sites get ideas. A refusal before the write (Q1 option c) narrows "survives every halt" for deployed networks and needs a restatement of 1a, not a reopening.
- K4 dilutor-overlap, `forks/dilutor-overlap.md` Taken Q3 3a, K1, K2, K3, K6: cap of 3 sites per URL through one projected tally, deployed carriers are keepers, rebalance covers never-deployed sites, deployed overlap repair goes through cadence. Constrains: deployed candidates must pass `maySiteTakeUrl` on the same tally. Rebalance stays never-deployed. No option reopens it.
- K5 dilutor-rebalance-fit, `forks/page-groups.md` Taken 1a, 2a, 3a: ideas are per page group with `slugs`, first fit, choice validity bound to the group. Constrains: a deployed idea uses the same `groupCitingPages` and `selectSwapCandidates`. No option reopens it.
- K6 satellite-frozen-content-repair, dilutor-swap-baseline Taken 5: no liveness probe in the opener, the build audit is the one barrier. Holds under every option.

## Forks

Q1 How does a deployed site get a swap for one URL?
- a (recommended) The existing opener covers deployed citing sites. A deployed citing site gets the same grouped `dilutor_refresh` idea on an open entry with its deployed baseline. The entry builder in `republish.ts` becomes the one shared function both use. A deployed site that cites nothing is not added. Never-deployed behavior is unchanged. This removes the split in F2, the dead end in F3 and the wrong remedy text.
- b A second command for live sites. Duplicates the opener and its tests.
- c Refuse before the write on a deployed network and leave cadence as the route. Keeps F3 and F7: no narrow repair exists.
- d Loosen cadence to one site. Rejected before (F9 O3), and cadence refuses open cycles.

Q2 Should a `challenge` on a link the live site already publishes block a rebuild?
- a (in-lock) Yes, unchanged. The operator runs the Q1 swap and withdraws a live, correct source for the whole network, forever (K3).
- b (recommended, operator decision, reopens K1 Q4 in part) On a site with a deployed baseline, a URL already in the deployed snapshot's `dilutors.json` that answers `challenge` or `unverified` is recorded with that outcome and does not halt. A URL new since the snapshot stays terminal. `dead` always halts. Reason: F10 shows the answer says nothing about the page, the link is already public, and each swap costs a content rerun, a human gate and a good source.
- c Skip liveness when `dilutors.json` is unchanged since the last passing audit. Also lets a dead link pass a rebuild. Wider than b for no gain.
- d Retry with a second honest identity. Reopens K1 Q1, which measured honest identities as arbitrary per host.

Q3 When does the build learn about liveness failures?
- a (recommended) One pre-pass in `renderSites` before the first site write runs the same `checkDilutorLiveness` over every target and halts naming every failing URL and site. The per-site check stays as the evidence owner. Cost: each URL is fetched twice per build.
- b Continue the loop after a per-site audit failure and report all failures at the end. Covers every check, but renders and audits sites that cannot ship in this run.
- c Unchanged. One failure per run, found after renders and Lighthouse.

Q4 Where does a deployed entry come from when the opener needs one (under Q1 a)?
- a (recommended) The opener adds it through the shared builder, one locked write, same refusals as republish (`REPUBLISH_BASELINE_MISSING`, `REPUBLISH_BASELINE_MISMATCH`).
- b The opener requires an existing open entry and tells the operator to run `/satellite-republish` first. Two steps, and a withdrawal can still land before the refusal unless the check moves ahead of the write.

Practitioner questions
- P1 Is the reported network's ledger cycle-free or does it hold an open republish cycle for all 15 sites (F11)? The answer decides create or append mode.
- P2 Is `00-network/dilutor-eligibility.json` current on a live network? `assertFitCurrent` halts `PLAN_FIT_STALE` when cadence has appended pages, and the remedy `finalize/dilutor-fit` is a model-judged step.
- P3 Does entry at `--at content-review` on a 15-site open cycle with one idea touch only site-8's citing pages? `prepare-briefs.ts` reads ideas per open site, so it should. The leaf proves it on a fixture.
- P4 After Q2 b, who notices a live link that stays challenged or dies? Today nobody between rebuilds. Cadence `dilutor_refreshes` is the paced route.

## Pitfalls

- R1 Q2 b or c lets a dead page behind a challenge stay published. Bounded under b: only links already live, only `challenge` and `unverified`.
- R2 Q1 a alone: withdrawal is permanent and network-wide (K3). Withdrawing a healthy URL forces every carrier to swap, up to 3 sites, and removes it from all later eligibility. Hosts that challenge Bun will keep appearing, so swap volume grows with the number of live networks.
- R3 Q1 a in create mode shrinks `affectedSites` to the citing sites (F11). A pending 15-site upgrade then builds one site unless the leaf states the order: republish the upgrade set first, or pass `--sites`.
- R4 Q1 c or Q4 b without moving the check ahead of the write leaves a withdrawal with no idea, then F3.
- R5 A deployed swap changes a live page outside cadence pacing. Recency is covered (F7). The human gate still applies through the normal walk.
- R6 Q3 a is a second caller of the liveness function. If it gets its own outcome rules it becomes a second liveness definition. It must call the same function and add none.
- R7 `REPUBLISH_BASELINE_MISMATCH` on a site whose snapshot disagrees with its last deploy blocks the swap for that site. The leaf names the way forward.
- R8 Remedy text in `verify-network.ts`, the runbook paragraph and the opener header all say "never-deployed" or "publish cadence". Left unchanged they send the operator to F3.

## Smallest change

Q1 a with Q4 a unblocks the reported rebuild inside every lock and removes the class "a live site cannot replace one dilutor". It does not remove the class "a host starts challenging the checker and blocks a live rebuild". Only Q2 b removes that one, and it is a change to what blocks, so it goes to the needs sheet as an N4 item with recommendation yes. Carry path to built networks (6a): `framework:update`, then the existing opener command on the live network.

## Split

- Leaf 1 deployed-dilutor-swap (Q1 a, Q4 a, remedy texts, runbook). Hand off now.
- Leaf 2 deployed-challenge-carry (Q2 b). Waits on the operator's N4 answer. No code dependency on leaf 1. A no drops it.
- Leaf 3 liveness-pre-pass (Q3 a). Independent. Touches `render-sites.ts`, which leaves 1 and 2 do not.
- Leaves 1 and 2 touch different files (`dilutor-opener.ts`, `predeploy-dilutor-swap.ts`, `republish.ts`, `verify-network.ts` against `audit-core.ts`).
- Open leaves (`akrogon status`, 2026-11-13): check-review, topic-theme-fit, form-delivery-other-deploys, portable-framework-tests. No file under `issues/open` names any of these files. `predeploy-topic-stock-refresh` is topic stock, still at plan.

## External operations

- No leaf adds an API, CLI or paid call.
- Existing outside call: the unauthenticated GET in `fetchDilutorOnce`. Proof for leaf 2 and 3: the F10 reply recorded as a fixture row (403, `cf-mitigated: challenge`), host anonymized per N6. Cost: free, already observed.
- Leaf 1 proof: a fixture network with one deployed site and a snapshot, run through the real order until the idea reaches `applied`, as the #362 leaf did. The choice unit and swap repair are model sessions in a real run. A recorded replay or the existing fixtures cover them, so no N1 spend is expected. If a new recording is needed it is one `claude -p` session, named before it runs.
- P2's `finalize/dilutor-fit` is a model-judged step the operator may hit on a live network. The leaf only names it as the remedy.

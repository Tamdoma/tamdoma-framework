# Implementation report: client-link-target

Slot A, phase=implement, inline mode. Base `cd2ae6b0abb26f05eb4670632c2843b747d59506`, committed head `aeea01d5023987b1b1029787079bda73d999b634`.

## Refresh

- Start: `origin/main` was `b78b98b7f90bf144537b7281d243db36fe5f5b68`, equal to the leaf base; prior head `71e172c3080b2a75367efa189e0ad44f56dde768` (planner test commit). No move.
- Before final proof: `origin/main` had moved to `cd2ae6b0abb26f05eb4670632c2843b747d59506`. Prior base `b78b98b7f90bf144537b7281d243db36fe5f5b68` -> new base `cd2ae6b0abb26f05eb4670632c2843b747d59506`; prior head `d995df91d4` (pre-rebase) -> new head `653bb94651`. Clean rebase, no conflicts. `AKROGON_BASE` refreshed to `cd2ae6b0ab...` per `akrogon config`.

## Commits

- `8095ddc806` feat: keep deployed link plan on update retarget (production code + docs)
- `653bb94651` test: retire peer-charge and link-plan drift cases for kept-plan retarget (Test-Change trailers for both test files)
- `aeea01d502` test-growth: reason file for the client-link-target census rise

## Changed files and reasons

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
  - Update run (`updateRun`): each affected site's link plan is read from the deployed snapshot tree (`keptLinkPlanPath`: snapshot `04-content/link-plan.json` when the snapshot tree holds one, else the site root's saved file) and kept verbatim except `client_url` and every `pages[].client_link.url`, which become `client_target_url ?? client.primary_site`. Dilutors stay the preserved live file. `planSitePlacements`, `assignSiteAnchors` and `allocateSiteLinks` are not called on an update run. (Criteria 1, 2)
  - Append block: emitted pages join `linkPlan.pages` only when the slug is not already recorded, matching the dilutors filter. (Criterion 1, appended-once)
  - `checkDrift`: `04-content/link-plan.json` leaves the comparison entirely (continue before the page-map branch and the whole-file compare). (Criterion 2)
  - Update-input refusal block: a site whose effective target (`client_target_url ?? client.primary_site`) is on another origin than the recorded link plan's `client_url` refuses `PLAN_UPDATE_INPUT_REFUSED` naming the site, before any mutation. (Criterion 3, gap G1 fixture: changed `primary_site` + target)
  - Dead peer charge removed (fresh plans cover every site): `usedByPeers`, `usedSoFar` parameter, `peerCapacity`, `PeerPlanState.drawnAnchors`, the link-plan read in `peerState`, the peer half of `placementInputs`, and `addSummary`. `assignSiteAnchors` keeps its placement rules over the affected set; halt recovery text drops "the affected set".
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  - `authoredClientLinkFindings` now collects authored client-host URLs (`authoredClientLinkUrls`) instead of counting by host. On the planned page (home homepage / rank `rank_topn_slug` page) the link must be the planned URL (`client_link.url ?? client_url ??` dossier fallback): zero planned links emit `client_link_missing`; any other client-host link, or a repeated planned link, emits `client_link_extra`. Non-planned pages and footer sites emit `client_link_extra` for any authored client-host link. (Criterion 4)
  - `checkPage` takes `clientUrl` from the site link plan (page `client_link.url ?? client_url ??` dossier website), as the ranked-list check already did, instead of manifest row then brief then dossier. An unrepaired old link reports `outbound_link_unplanned` into the same links repair. (Criterion 4)
- `.claude/skills/write-satellite-content/scripts/finding-records.ts`: `client_link_missing` remedy adds "When only the address changed, keep the page copy and point the same link at the planned address." (Criterion 4)
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`: `manifestEntry` reads `planPage?.client_link` only; a stale brief no longer drops or mis-targets the manifest client link. (Criterion 5)
- `.claude/skills/arch-plan-satellite-network/SKILL.md`: update-path claims rewritten (client-link origin refusal class; fresh-only placement/anchor assignment; kept recorded link plan with only URLs replaced; `PLAN_DRIFT` never compares the link plan).
- `.claude/skills/arch-plan-satellite-network/anchor-allocation.md`: fresh plans only; peer-charge lines removed.
- `.claude/workspaces/seo/satellite-network/runbook.md`: corrected the bound-network `client_target_url` sentence; new "Moving a live network's client link" section (change `client_target_url` per site on the deployed origin, republish each site into an open update entry, run the blueprint, reassemble the `client_link_missing` page keeping its copy; the next dilutor swap then halts `PLAN_FIT_STALE` until `finalize/dilutor-fit` reruns because the fit hashes the whole live config). (Criterion 6)
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (Test-Change trailer in `653bb94651`): deleted the four peer-charge tests (#631 shape, peers holding every desired branded, partial_match deficit with a peer home, spent peers leave the deficit) and the link-plan `PLAN_DRIFT` test, per design dead-code lines; the second-site `PLAN_DRIFT` atomicity test now doctors a schema page entry; remaining `assignSiteAnchors` calls drop the removed `usedSoFar` argument.
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts` (Test-Change trailer in `653bb94651`): AC6.1 fixture carries `client_link` in the plan pages, because finalize now reads the plan as its only client-link source; brief and body unchanged.
- `.claude/test-growth/client-link-target.md`: census reason for the +116-line rise in write-satellite-content tests (the two planned criterion steps plus the AC6.1 fixture rows).

## Proofs (criterion -> evidence)

All criterion commands ran through `akrogon run-check`; kept logs under this folder's `implementation/check-*` files.

- Criterion 1 (live retarget keeps deployed plan except urls, footer/home/rank; appended page once): `client-link-target: live retarget keeps deployed plan except urls on footer home and rank sites` and `client-link-target: page added by earlier update listed once after retarget` in `network-plan.test.ts`. Pass at head `653bb94651`.
- Criterion 2 (deployed words stay, no PLAN_DRIFT): `client-link-target: deployed link words stay on retarget with no PLAN_DRIFT`. Pass at `653bb94651`.
- Criterion 3 (another-origin move refuses before writes naming the site): `client-link-target: moving a deployed site link to another origin refuses before writes naming the site`. Pass at `653bb94651`.
- Criterion 4 (verify `client_link_missing` + one links repair; new-address and footer pages none): `client-link-target: verify reports the planned page still linking the old address` in `verify-network.test.ts`. Pass at `653bb94651`.
- Criterion 5 (finalize records new address over stale brief): `client-link-target: finalize records the planned new address over a stale brief` in `finalize-network.test.ts`. Pass at `653bb94651`.
- Criterion 6 (runbook): no test by plan gap G4. Evidence is the runbook diff for the reviewing seat to read; it names per-site `client_target_url`, republishing each site, running the blueprint, and the next dilutor swap asking for the fit step again.

## Commands run

- `akrogon run-check --name criteria-green -- sh -c '<the three -t client-link-target bun test runs from plan.md>'` at `653bb94651`: exit 0 in 3.0s. Log: `check criteria-green: 0 .../implementation/check-criteria-green-1796932349037-2190684.log`. Output excerpt: `4 pass` (network-plan), `1 pass` (verify), `1 pass` (finalize), `0 fail`.
- `akrogon run-check --name network-plan-full -- bun test --timeout=180000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` at `653bb94651`: exit 0, 37.2s wall. `102 pass, 0 fail, 3020 expect() calls`. Log: `check-network-plan-full-1796932389272-2191821.log`.
- `akrogon run-check --name verify-full -- bun test --timeout=180000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts` at `653bb94651`: exit 0, 3.8s wall. `169 pass, 0 fail`. Log: `check-verify-full-1796932393059-2197827.log`.
- `akrogon run-check --name finalize-full -- bun test --timeout=180000 ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` at `653bb94651`: exit 0, 1.1s wall. `17 pass, 0 fail`. Log: `check-finalize-full-1796932394182-2198435.log`.
- `akrogon run-check --name typecheck -- bun run skills:typecheck` at `653bb94651`: exit 0, 5.5s wall (`tsc --noEmit -p tsconfig.skills.json` clean). Log: `check-typecheck-1796932399710-2198678.log`.
- `akrogon verify` at `653bb94651` (11.1s wall): red on `check:test-census` only — `test census rose +116 line(s) since cd2ae6b0ab with no reason file under .claude/test-growth/ in this diff` for `.claude/skills/write-satellite-content`. Log: `check-cheap-1796932412734-2198995.log`. Fixed by the census reason file in `aeea01d502`.
- `akrogon verify` at `aeea01d502`: green, 10.9s wall. `verify cheap: 0 .../implementation/check-cheap-1796932441063-2200446.log`; `verify leaf aeea01d5023987b1b1029787079bda73d999b634: green`.
- Earlier direct runs during implementation (same test files, pre-rebase): network-plan full initially showed 2 fails in the recorded-contact tests because their partial snapshot trees hold no link plan; fixed by the per-file snapshot-or-site-root fallback in `keptLinkPlanPath`, after which those tests and all criteria passed. Verify full (169 pass) and finalize full (17 pass) were also run direct before the rebase.

## Known limitations / unverified

- Criterion 6 is verified by reading, not by a test (plan gap G4): the reviewing seat reads the runbook diff.
- A snapshot tree without `04-content/link-plan.json` falls back to the site root's saved plan (`keptLinkPlanPath`); real deployed snapshots are full trees, so this only affects partial fixture snapshots.
- No slow or live runs; no paid sessions; no merge_checks run (the command's land run owns them).

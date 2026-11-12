# Plan: predeploy-replan-route

## Route

One shared calculation: `planSites` computes the proposed state (persona staging + per-site staged bytes + the staged ledger); the run commits it; `--preview` prints the same result and writes nothing network-side. The live test routes first: not live → drop all `update_cycles` (keep `withdrawn_dilutors`), full fresh plan; live with cycles → today's update path; live without cycles or with any `deploy_pending.json` → `PLAN_NETWORK_LIVE` refusal before the failure handler's reach.

## Decisions

- D1. `networkLiveStatus(config, ledger, networkId, artifactRoot)` in `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` (beside `deployedSiteIds`). Returns `{ live, deployed, pendingDeploys }`: `deployed` = `deployedSiteIds` (completed `09-deploy` entry or current snapshot; `SNAPSHOT_INVALID` propagates), `pendingDeploys` = config sites holding `<artifactRoot>/<siteId>/09-deploy/deploy_pending.json` (constant `DEPLOY_PENDING_PATH` from `dev-cf-pages-deploy/scripts/libraries/paths`). `live = deployed.size > 0 || pendingDeploys.length > 0`. A present pending record is enough; its contents are never read.
- D2. `runPlan` order: ledger read → `networkLiveStatus` → `proposedLedger` (`live ? ledger : {...ledger, update_cycles: []}`) → existing `CONFIG_HASH_MISMATCH`/`LEDGER_CONFIG_HASH_INVALID` checks on the real ledger → `planSites(route, proposedLedger)`. `live && cycles === 0` or `pendingDeploys.length > 0` → `halt('PLAN_NETWORK_LIVE', ...)` thrown *outside* the try: no failed phase entry, no scratch, no `.plan-tmp`. Refusal detail names the evidence and, when a pending record exists, "a leftover 09-deploy/deploy_pending.json is cleared by the next network deploy run's reconciliation, never by replan". Refusal precedes `affectedSites`, persona staging and the `appendPlanEntries` catch.
- D3. `proposedLedger` drives everything downstream of the route: `affected` (`config.sites` on the fresh route), `planSites`'s `initialLedger`, `effectiveIdeas`/`ideasInput` and the eligibility-hash arm of `inputHash`, the `updateRun` flag (now a `route` parameter, not `cycles.length > 0`), `dilutor-eligibility` gating, and the forecast ledger. `config_hash` and `drawSeedHash` still read the real ledger — the drop never moves them. The drop is committed as one `updateNetworkLedger` mutation (`{...l, update_cycles: []}`) *after* the full calculation and *before* the first file rename.
- D4. `planSites` restructure (the shared calculation): pass 1 writes persona/persona-log to `stageDir/<siteId>/01-persona/...` instead of `<root>/...plan-tmp`; every other output stays an in-memory `StagedFile` (bytes already computed). Pass 2a (drift check) unchanged. The commit step becomes a caller-owned loop: `absPath.plan-tmp` → `rename`. `planSites` returns `{ stagedBySite, stagedLedger, nameDraws }`; `runPlan` commits drop → renames → choice-dir delete → entries; preview diffs and discards. `updateNetworkLedger` inside pass 1 (`applyIdeaDecisions`) becomes an injected `onLedger`: the run passes the real writer, preview passes an in-memory simulator.
- D5. Withdrawn links are a fresh-pick input: `proposedLedger.withdrawn_dilutors` URLs are filtered out of every slug's eligible set before `allocateEligibleDilutors` (in `derived()` where `eligibility.get(siteId)` is read). No allocator or contract change. The update path never reads the list — a live network's recorded pairs stay.
- D6. Preview spelling: `--preview` (valueless flag; `parseFlags` accepts flags without a value). `PlanCli.preview?: boolean`. `runPlan` returns the report text on preview (main prints the returned string either way). Report is plain text; per site: `name: old -> new`, `address: old -> new` (old = `siteAddress` on the real ledger, new = `siteAddress` on `proposedLedger`), `pages: +a -d ~c` listing slugs, `content redo: emits N units (paths), deletes M files (paths)` from `forecastContent`, links waiting on a fresh fit check, then `dropped records:` naming each cycle id, site, idea outcome, and choice file. `no change` when every section is empty. No `$` anywhere.
- D7. `<site>/04-content/update-choices/` is deleted by the fresh run (after renames, before entries), and the preview lists the files it deletes. Orphaned choice files cannot be re-read once their cycle is gone; deleting removes the class. `replan-walk` still proves no reader.
- D8. `forecastContent(networkId, { planRoot, ledger })`: `planRun`/`forecastContent` gain optional `ledger` overriding `readNetworkLedger` (schema-validated by the existing check). The preview calls it with the staged ledger (fresh: cycles dropped → every site `covered`; update: real ledger). No second copy of the emit/delete rule.
- D9. Interrupt simulation: `export function setPlanKillProbe(fn: ((point: string) => void) | null)` + `__planKillPoint('cycle-drop'|'rename:<siteId>'|'choices-delete'|'phase-entries')` calls at each commit boundary in `runPlan`. Test-only hook; production `main` never sets it.
- D10. `previewSiteDraws` becomes route-aware: `PreviewArgs.live?: boolean`; `live ??= await networkLiveStatus(...)`. `simLedger` keeps `update_cycles` only when `live`, so `updateMode`, `affected`, peer/kept scans and `emittedIdeas` follow the same route the run takes. `dilutor-fit --pages plan` then binds the post-drop page set on a never-deployed network — the refit producer needs no change.
- D11. "Links that wait on a fresh fit check": recompute `staleAxis(fitFile, expectedFit(proposedPages))` inside the calculation; when non-null (any page-set drift), every drawn page of the changed sites is listed `site/slug` as awaiting refit, and the run will halt `PLAN_FIT_STALE` on the same axis. When the binding is current the line prints `none`.
- D12. Refusal placement: the `PLAN_NETWORK_LIVE` halt is thrown by `runPlan` before `try { planSites }`. `SNAPSHOT_INVALID` from `networkLiveStatus` propagates the same way (existing error, never `not live`, no failed entry added by this leaf).
- D13. Doc: `.claude/skills/arch-plan-satellite-network/SKILL.md` gains the live-route rule, `PLAN_NETWORK_LIVE`, `--preview` usage, the withdrawn-input note, and the recovery text: "finish an interrupted replan by running it again before continuing; a `ledger.json.lock` left by a killed writer is removed by the operator after confirming no writer is active." No other doc changes.
- D14. Test anchoring: update-semantics tests built on cycles-without-deploy-evidence get live anchors — `markDeployed(siteId)` helper (appends a completed `09-deploy` phase entry) or `publishSnapshot` where the test already does; `site-draws-preview.test.ts` gets the same anchor for its three `openUpdateCycle` arms. `CycleSiteFixture` gains `baseline: 'none'` support for predeploy entries.
- D15. New tests landed in `network-plan.test.ts` under `describe('predeploy replan route', ...)`; each test is prefixed `replan c<n>:` and runs through `akrogon run-check --name replan-c<n>`. Early records are made only by repo code: the real `predeploy-dilutor-swap` `main` via `runMain` (withdrawal + `baseline:'none'` cycle + pending ideas), `addOpenCycleSite`/`appendCycleIdeas`/`setIdeaOutcome` for the sibling empty entry and `applied`/`rejected` `CycleIdea` outcomes (all repo-typed), and a `ChoiceFile`-shaped `update-choices/<cycle>/<idea>.json` written for the applied idea — dropped, never consumed. `CycleSiteFixture` gained `baseline: 'none'` support.
- D17. Landed in the test commit (all red evidence kept above):
  - `markDeployed(siteId)` appends a completed `09-deploy` `PhaseLogEntry` via `updateNetworkLedger`; anchors sit before every un-anchored `pushCycle` in `network-plan.test.ts` and a file-local copy before the three `openUpdateCycle` calls in `site-draws-preview.test.ts` — the fixture ledger there holds only `network-init`, so its update-mode arms would route fresh without the anchor.
  - `seedEarlyRecords` seeds `satellite-network-config.json` into `controlRoot` (the opener reads it via `networkConfigPath`; `runInit` never copies it), writes `pages/<slug>.md` for every sitemap slug of both sites via `serializeMarkdownDocument` (the opener parses each body's weaver frontmatter — `FRONTMATTER_NOT_FOUND` on bare markdown), appends OLD_URL to `citations.json` + re-fits with `writeAllEligible`, then drives `runMain(swapMain, [networkId, OLD_URL], {repoRoot: project.root, specRoot: join(project.root,'.spec')})`. The opener writes one `baseline:'none'` open row per never-deployed site; `addOpenCycleSite`/`appendCycleIdeas`/`setIdeaOutcome` add the sibling empty row and the applied/rejected arms; the applied idea's `update-choices/<cycle>/<idea>.json` is written as a `ChoiceFile`-shaped literal.
  - `runPlan` still returns the ledger path on run; the report returns on `preview: true` only. `setPlanKillProbe` is dynamically imported inside c10.
  - `maskedArtifacts`/`maskedLedger` mask `generated_at`/`verified_at` recursively; `phase_log` compares as a completed `network-plan` entry multiset, never by index.
- D16. Preview "size of the redo": content prep = emit unit count+paths and delete count+paths from the forecast; other steps are stated at today's size once: copy review per site, homepage design only when missing or on request, build every site, rendered review prep all sites, variety review whole network.

Module answer (was open): the shared calculation stays in `network-plan.ts` as the restructured `planSites`; the report printer lives beside it. Refusal code (was open): `PLAN_NETWORK_LIVE`. Producer check (was open): `generatePersona` writes only to the paths it is given (verified in source) → no extraction needed; staging directory answers the open question.

## Read-first

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `runPlan`, `planSites`, `derived()`, `appendPlanEntries`, `checkDrift`, `main`.
- `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` — `deployedSiteIds` semantics.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `currentSnapshot`, `publishSnapshot`, `SNAPSHOT_INVALID`.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/paths.ts` — `DEPLOY_PENDING_PATH`.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `siteAddress`, `effectiveSiteDomain`, `canonicalHostname`.
- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws`, `selectFitSites`, `projectEmittedTitles`, `PreviewArgs`.
- `.claude/skills/write-satellite-content/scripts/forecast-content.ts`, `prepare-briefs.ts` (`planRun`, `planFile`, `pruneTargets`, `affectedSites`, `openCycleSite`) — the read-only content-redo answer.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`, `dilutor-opener.ts` (`loadSwapContext`) — early-record producer.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `update-units.ts` (`resolveDilutorEntry`) — applied/empty outcome producer.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `appendWithdrawal`, `affectedSites`, `openCycleSite`, `UpdateCycle`, `WithdrawnDilutor`.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `staleAxis`, `expectedFit` shape, `pagesHash`.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (`boundFitInput`), `test/fit-helpers.ts` (`writeAllEligible`) — refit producer and test seeder.
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts` — AC6.3/AC6.4 choice recipes, `run-in-process.ts` `runMain`.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`, `site-draws-preview.test.ts` — suite setup (`setupNetwork`, `pushCycle`, `publishAll`, `artifactBytes`, `stage`).

## Waves and file/criterion checklist

Wave 1 (tests land first, red):

- U1 owns `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` and `site-draws-preview.test.ts`. New `describe('predeploy replan route')` with tests `replan c1..c11`; `markDeployed`; `baseline:'none'` support in `pushCycle`; live anchors on every pushCycle-without-snapshot arm (lines ~882, 1088, 1174, 1212, 1242, 1284, 1334, 1359, 1387, 1758, 1799, 1810, 1841, 1878, 3132, 3193, 3206) and the three `openUpdateCycle` arms in site-draws-preview.test.ts. Every test-file change carries `Test-Change` trailers.

Wave 2 (prerequisite for U3's caller):

- U2 owns `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`planRun` opts `+ ledger`) and `.claude/skills/write-satellite-content/scripts/forecast-content.ts` (opt passthrough).

Wave 3 (depends on U2's `ledger` opt):

- U3 owns `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` (D1), `.claude/skills/_shared/scripts/site-draws.ts` (D10), `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (D2–D7, D9, D11, D12, D16), `.claude/skills/arch-plan-satellite-network/SKILL.md` (D13).

Serial-solo: every wave holds one unit.

Docs: `.claude/skills/arch-plan-satellite-network/SKILL.md` only (D13). No agent docs, no schema changes, no new files.

## Verification map

| C | Proves | Command (all via `akrogon run-check --name <lbl> -- …`) | Size | Rerun trigger | Kept red run |
|---|--------|-------|------|-----|------|
| 1 | `replan c1`: setup → plan → preview shows `result: no change` → `runPlan` → `artifactBytes()` equal pre-run, ledger gains only the completed entry | `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'replan c1:'` | minutes | network-plan/site-draws/deployed-set edits | `check replan-c1: 1 …check-replan-c1-1794415957849-3147087.log` — `Expected to contain: "result: no change"` (no `--preview` yet) |
| 2 | `replan c2`: baseline preview no-change, then early records (withdrawal via the real swap opener; `baseline:'none'` cycle + pending ideas; `appendCycleIdeas`+`setIdeaOutcome` applied/rejected arms; a `ChoiceFile`-shaped dropped choice file) → preview prints `route: fresh`, per site `name:`/`address:`/`pages:`, `content redo:`, `links waiting`, `dropped records:` naming the cycle and each outcome; no `$`; full tree+ledger byte snapshot identical | `-t 'replan c2:'` | minutes | same + forecast/prepare-briefs edits | `check replan-c2: 1 …check-replan-c2-1794416107101-3395507.log` — `Expected to contain: "result: no change"` |
| 3 | `replan c3`: `runPlan` → `update_cycles === []`, `withdrawn_dilutors` unchanged, every site re-planned, `update-choices/` gone, last phase entry completed | `-t 'replan c3:'` | minutes | runPlan order edits | `check replan-c3: 1 …check-replan-c3-1794416052241-3279338.log` — `DILUTOR_SWAP_SOURCE_MISSING` (old path consumes the cycle records it should drop) |
| 4 | `replan c4`: withdraw a URL the first run allocated (opener's own `main`) → run → URL absent from every `link-plan.json`/`dilutors.json` | `-t 'replan c4:'` | minutes | derived()/pick edits | `check replan-c4: 1 …check-replan-c4-1794416103552-3388954.log` — `site-1 must never pick the withdrawn URL` |
| 5 | `replan c5`: add a record page to `page-records.json` → refit via `writeAllEligible` → preview names the added record → run's sitemaps agree | `-t 'replan c5:'` | minutes | preview/plan draw parity edits | `check replan-c5: 1 …check-replan-c5-1794415960246-3150749.log` — `Expected to contain: "result: no change"` |
| 6 | `replan c6`: completed `09-deploy` entry, no cycles → preview and run both reject `PLAN_NETWORK_LIVE`; tree+ledger bytes identical; no `failed` entry | `-t 'replan c6:'` | seconds–minutes | refusal/route edits | `check replan-c6: 1 …check-replan-c6-1794415960867-3151469.log` — `got: plan completed` |
| 7 | `replan c7`: `deploy_pending.json` on one site → same refusal, text names the deploy reconciliation; pending file present; bytes identical | `-t 'replan c7:'` | seconds–minutes | same | `check replan-c7: 1 …check-replan-c7-1794415961451-3152218.log` — `got: plan completed` |
| 8 | `replan c8`: `publishAll` + open `baseline:'none'` cycle on a no-snapshot sibling → run takes update path: unaffected site's sitemap byte-identical, cycle history kept | `-t 'replan c8:'` | minutes | update routing edits | `check replan-c8: 0 …check-replan-c8-1794415961970-3152844.log` — green on today's code; it is the live-guard, red only if routing breaks |
| 9 | `replan c9`: `publishAll` then corrupt one file in the snapshot tree → run throws `SNAPSHOT_INVALID`, never the live refusal and never a fresh plan | `-t 'replan c9:'` | seconds–minutes | live-test edits | `check replan-c9: 1 …check-replan-c9-1794415962645-3153440.log` — `got: plan completed` (no evidence read today) |
| 10 | `replan c10`: uninterrupted run is the reference; kill once at each probe point (`cycle-drop`, `rename:site-2`, `choices-delete`, `phase-entries`), rerun, compare masked artifacts + completed-entry multiset | `-t 'replan c10:'` | minutes | commit-order edits | `check replan-c10: 1 …check-replan-c10-1794416055456-3287779.log` — `DILUTOR_SWAP_SOURCE_MISSING` same root as c3 |
| 11 | `replan c11`: post-run `sites[].domain` verbatim, config bytes + `config_hash` unchanged; recorded persona bytes kept | `-t 'replan c11:'` | minutes | ledger-mutation edits | `check replan-c11: 1 …check-replan-c11-1794416056951-3291059.log` — `DILUTOR_SWAP_SOURCE_MISSING` same root as c3 |

Existing-suite guards run at implement end: `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/` (all planner+preview tests must stay green under the new route) and `test:satellite-fixture-network` via `akrogon run-check --name fixture-network -- timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — the brief names no whole-suite criterion.

## Condition cases shown red at planning (temporary edits, reverted before the test commit)

| C | Condition the decision can break | Violation edit | Expected red |
|---|--------------------------------|----------------|--------------|
| c1/c2 | preview writes nothing network-side | stage personas into `artifactRoot` (stageDir=artifactRoot) | c2 byte/tree-set compare fails |
| c3 | `update_cycles` dropped before any idea re-read | drop writes `update_cycles: cycles.slice(1)` | c3's `=== []` fails |
| c4 | withdrawn URL kept out of the pick | skip the withdrawn filter in `derived()` | c4 presence assertion fails |
| c5 | preview and run share the draw | preview reads recorded sitemap instead of drawing | c5 added/dropped listing wrong |
| c6/c7 | refusal before any write and outside the failed-entry handler | move the refusal inside `planSites` | c6's "no failed entry" + byte equality fail |
| c8 | live+cycles stays the update path | gate `updateMode` on `pendingDeploys` instead | c8's update-path assertions fail |
| c9 | invalid evidence is never "not live" | swallow `SNAPSHOT_INVALID` into `live=false` | c9 expects the error, gets refusal/fresh plan |
| c10 | commit order: drop → renames → choices → entries | append phase entries before renames | c10 kill-at-`phase-entries` arm diverges |
| c11 | drop mutates no other ledger field | drop also rewrites `sites[].domain` | c11 domain equality fails |
| D8 | forecast sees the staged ledger | preview calls `forecastContent` without `ledger` | c2's content-redo line loses the cycle site's emit count |

## Missing credentials

`akrogon status` shows `env_names: []`, no `Missing:` lines — no human-only blocker.

## Implementation notes

2026-11-11 (check.fix, review-B F3/F7/F8/F9): three criterion proofs change
shape without losing their criterion coverage.

- c2: the applied/NO_REPLACEMENT_CHOSEN outcomes are produced by the real
  `finalize-network` main on pending ideas with written choice files
  (AC6.3/AC6.4 recipes) instead of `setIdeaOutcome` calls plus a handcrafted
  choice file; the same seed adds a working forecast (pool-phrase rewrite,
  site directions, `_content-manifest.yaml`) and compares the preview's
  emit/delete paths per site with a post-apply `forecastContent` run. Break
  checks: the emit/delete compare goes red if the report drops the emit or
  delete line loops.
- c5: the preview's per-site `+`/`-` slug lists and the writing run's sitemap
  delta are both asserted against the recorded per-site page sets, covering
  the dropped-page half of criterion 5. Break check: deleting the report's
  minus-line loop turns the dropped-page assertion red.
- 2026-11-11 merge-attempt repairs (attempt 97c8128e): two integration
  fixtures held the pre-contract premise that an open cycle implies a
  deployed network; completed 09-deploy entries now anchor their cycle
  sites (page-records-e2e, editorial-identity-e2e). prepare-briefs's
  brief validator compiles on first use — its module sits in
  network-plan's import graph, and an eager ajv.compile printed ignored
  'uri' warnings onto consumers' stderr (hooks selftest).
- c10: kills are a real SIGKILL of a child `bun` process running the same
  `runPlan` at every write step — the cycle drop and its in-lock mutation,
  every staged file boundary and the temp-write/rename gap on both sites
  (`rename-file:`/`rename-tmp:`), the choices delete, and the phase-log
  write before and inside the locked append — then the documented lock
  cleanup and masked comparison against the uninterrupted run.
  `planKillPoint` gains those probe names. Break check: removing a
  `planKillPoint` call lets that arm's child exit 0, turning the arm red.
  (2026-11-11 review-B re-check F7: completed from the sampled list.)

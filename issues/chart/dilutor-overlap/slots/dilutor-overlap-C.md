# Fork notes, slot C: dilutor-overlap

Evidence key. `[code]` = better-than-training, inspected in this repo at HEAD `bee577fdb5`, 2026-10-29. `[policy]` = Google Search Central spam policies page, fetched 2026-10-29. `[pract]` = practitioner judgment, no source retrieved. `[unverified]` = reporter figures from INTAKE (105 distinct URLs, 5 on all 10 sites, about 10 on 7-8), artifacts not in this checkout.

## Q1 · Cross-site rule for a fresh plan's allocation

### Pick

Per-URL site cap of 2, enforced in the draw. `network-plan.ts` keeps its config-order per-site loop and threads one network tally (`url -> set of site_ids`) through it, seeded from every unaffected peer's existing `dilutors.json`. `allocateEligibleDilutors` orders each page's eligible set by (tally size ascending, existing `hashOrder`) and takes its count from URLs under cap; each finished site adds its URLs to the tally. Appended-page draws (`allocateDilutors` with `usedUrls`) get the at-cap URLs added to their exclusion set. Reason: the harm is one URL on many sites, and a per-URL cap names that harm directly; least-used-first spreads use before any refusal, so the cap binds only under real pool pressure. Cap 2, not 1, because some topics have one authoritative source (the reporter's dos.ny.gov med-spa pages) and two sibling sites citing the same regulator page is normal web behavior. No config field: the cap is one exported constant next to the allocator.

Pool shortfall: refuse, never silently exceed. Reuse `INSUFFICIENT_AUTHORITIES` with the existing detail shape (site, page, subject, need, candidates), candidates now meaning under-cap eligible count. Remedy sits at the fit layer: widen the page's eligible set by re-judging or gathering more citations in network-research. A silent over-cap draw would make the Q2 checker flag the allocator's own output.

Cost: allocator signature grows (tally in, or a network-level wrapper), determinism must be kept (tally order is config order, so same inputs give same outputs), and plans that pass today can refuse until fit sets widen. First sites in config order get the widest choice; accepted, since any fairness rotation breaks determinism or adds state.

### Rejected

- Pairwise set-overlap budget (Jaccard between site pairs): a pairwise percentage does not turn into a draw rule without a redraw-repair loop, and every pair can sit under budget while one URL is on all 10 sites. It measures around the harm, not the harm.
- Full exclusion (cap 1): forces 9 of 10 sites off the one correct regulator page onto weaker sources, or into refusals. Page quality is the function; the cap is the form.
- Per-site citation sourcing: multiplies the most expensive phase (network-research) by site count, and the same niche queries re-find the same government pages anyway. Already rejected in the opening map (B,C).
- Cap as a config field: `readSatelliteConfig` validates with Ajv2020 without `useDefaults`, so schema `default:` values are never applied at read; optional fields are hand-resolved at each reader (`config.picker_seed ?? networkId` in network-plan, `config.dilutor_liveness_concurrency ?? 4` in audit-core, `satelliteConfigSchemaDefault()` for the calibration marker) `[code]`. A cap field means the allocator, the Q2 checker, and the predeploy filter each carry a fallback line that can drift. One constant has one definition.
- Least-used-first ordering with no refusal (soft preference): under pool pressure it degenerates to today's draw and leaves Q2 nothing stated to measure.

### Evidence

- `[code]` `allocateEligibleDilutors` (link-allocator.ts:261-282) draws `hashOrder(eligible, '', seed).slice(0, count)` per page, comment: "two pages may draw the same URL"; shortage already refuses `INSUFFICIENT_AUTHORITIES` naming page, subject, need, candidates. `network-plan.ts:1005` calls it once per affected site; `:1039-1042` appended pages draw via `allocateDilutors` excluding only within-site `usedUrls`.
- `[code]` Pool-size feasibility is unmeasured in this repo. The dilutor-fit fixture network has 4 sites, 260 citations, `dilutor_count_range` 2-4, but the test helper seeds every page eligible for the full pool (`allEligibleJudgments` in dilutor-fit.test.ts; homepage-chain seed eligibility is 219 of 219 URLs on all 29 pages). No fixture carries realistic judged eligible sets, so no fixture proves cap 2 satisfiable under real fit judgments.
- `[unverified]` Reporter scale: 10 sites, 105 distinct drawn URLs. Drawn-distinct is a floor on pool size, not the eligible-set size per subject, which is what cap feasibility actually turns on.
- `[code]` Tests: `allocateEligibleDilutors` has no unit test. It is covered only through `runPlan` in dilutor-fit.test.ts criterion 1, which asserts reuse across pages occurs. link-allocator.test.ts covers `allocateDilutors` counts, small-pool refusal, append exclusion, `applyDilutorSwaps`, and determinism.

### Pitfalls

- Judged eligible sets per subject may be small (title/URL-only judging, INTAKE), so cap 2 refusals could be frequent on real networks. What removes it: the refusal names the short page, and the remedy is stated at the fit layer; if refusals prove common, that is evidence the eligible sets, not the cap value, are wrong. A fit-judged fixture should land with the change so cap behavior is tested on realistic sets, not the all-eligible seed.
- Peers already over cap (any existing network) make the tally start over cap; the allocator then cannot add those URLs but also cannot fix peers. What removes it: nothing at plan time; that is Q3's job, and Q2 must not hard-fail pre-rule networks for it (see Q2 question).
- A network re-planned one site at a time gives later sites a thinner pool than a fresh joint plan. What removes it: seeding the tally from peers (in the pick) keeps it correct, just not equal; equality would need redrawing peers, rejected in Q3.

### Question the fork does not ask

Does the rule count URLs only, or hosts too? Ten sites each linking a different dos.ny.gov page pass a URL cap and still share one outbound host pattern. And: what minimum eligible-set size should dilutor-fit guarantee per page so any cap is satisfiable? The cap moves the starvation point upstream; nobody has stated the fit layer's side of the contract.

## Q2 · Where overlap is measured after allocation

### Pick

One shared rule definition in code, checked in `verify-network.ts`, with the other writers filtering by the same tally at write time. The cap constant and a pure over-cap finder (site count per URL over a set of `dilutors.json` docs) live with the allocator; `verify-network.ts` already imports `applyDilutorSwaps` from link-allocator and `loadDilutors` from link-plan-contract, so the import path exists `[code]`. Verify reads every site's `dilutors.json` (affected and peers, as its cross-site copy evidence already reads peers) and emits one finding per URL over cap, naming the excess sites. At write time: the predeploy candidate filter and recorded-swap application exclude URLs already at cap on other sites, so the checker is a backstop, not the only enforcement.

Reason: `dilutors.json` is the one artifact every writer writes (allocator, appended pages, `collectSwaps`/`applyDilutorSwaps` in network-plan, the same swap application in finalize-network, and verify's own `applyDilutorResolutions`). Body agreement with the plan is already checked separately (below), so measuring the plan artifact covers bodies transitively. Cost: verify gains a cross-site section over an artifact it currently only reads inside its swap-apply pass; finding routing must point at the Q3 swap route, since no page repair alone resolves an over-cap URL.

### Rejected

- No checker, allocator only: three writers bypass the allocator (appended pages, recorded swaps taken verbatim by `collectSwaps`, predeploy candidates), so the rule decays with every update cycle.
- audit-core pairwise metrics: post-build, report-shaped, and pairwise — the Q1 objection applies again; audit also does not route repairs.
- A new standalone checker script: a new pass to wire into the blueprint that reloads what verify already loads.
- Measuring body links instead of `dilutors.json`: misses planned-but-unwritten overlap, and duplicates the body-vs-plan checks verify already runs.

### Evidence

- `[code]` Does verify-network already compare body links with `dilutors.json`? No. It compares body links with the weave manifest: `link_target_missing` fires when a manifest entry's `target_url` is absent from the body (verify-network.ts:~611), and claim checks derive `dilutorUrls` from manifest entries (`entry.links` filtered to kind `dilutor`, :641), not from `dilutors.json`. Its only `dilutors.json` read is inside `applyDilutorResolutions` (:1059-1077), which writes applied swaps into the file and the manifest. Nothing in verify reads dilutor URLs across sites.
- `[code]` Writers confirmed: network-plan appended pages and `state.swaps` via `applyDilutorSwaps` (:1058); finalize-network.ts:460 applies the same swaps when writing `dilutors.json` (a writer the fork text does not name); predeploy-dilutor-swap candidates are the citing pages' eligible intersection minus the failed URL and already-linked URLs, with no cross-site term (:117-126).
- `[code]` Config defaults, again: with no `useDefaults` in the Ajv setup (satellite-ledger.ts:277), a checker reading a cap from config would hand-resolve it separately from the allocator. The shared constant removes that drift surface.

### Pitfalls

- Verify runs that load only affected sites undercount site-use and pass over-cap URLs. What removes it: the check loads peers' `dilutors.json` the way `collectCopyEvidence` already loads peer bodies.
- A recorded swap whose only fitting candidate is at cap gets filtered to an empty candidate set and the idea stalls. What removes it: the stall must surface as the existing empty-candidates halt / null choice, recorded, not as a silent over-cap swap; the over-cap state stays visible in verify output until the pool widens.
- Two swap applications (network-plan and finalize-network) can disagree if only one learns the filter. What removes it: the filter lives in the shared tally function both call, not in either caller.

### Question the fork does not ask

On a network built before the rule existed, is an over-cap finding a hard verify failure or advisory until a Q3 redistribution runs? Hard-failing day one blocks unrelated update work on every existing network for a state no new action created.

## Q3 · Redistributing dilutors on a network with `update_cycles`

### Pick

Both site classes get a route, through the recorded `dilutor_refresh` idea, at per-URL granularity. No update-run redraw; `preservedDilutors` stays.

Never-deployed sites: extend the predeploy opener's shape with an overlap mode. Compute over-cap URLs from the current `dilutors.json` set; for each, the first cap sites in config order keep it, and each excess site gets one pending `dilutor_refresh` idea whose `candidate_urls` are the citing pages' eligible intersection minus already-linked URLs and minus URLs at cap on other sites. The existing machinery then runs unchanged: one `dilutor_choice` unit per site picks a single candidate fitting every source page (or `null`, recorded `NO_REPLACEMENT_CHOSEN`), verify emits `dilutor_swap_pending` per source page, one links-repair unit per page rewrites the anchor in its paragraph, `assemble-page.ts` validates counts and re-judged anchors, and `applyDilutorResolutions` writes `dilutors.json` and the manifest `[code]`.

Deployed sites: yes, deployed pages may change outbound dilutor links for this reason, but only inside a normal publish-cadence update cycle as `dilutor_refresh` ideas — the route that already changes these links on live sites for liveness. The proposal side applies the same at-cap candidate filter. Nothing deploys outside the cycle's existing gates.

Cost: the content side charges per page, not per URL. One idea costs 1 choice unit per site plus 1 repair unit per citing page, each repair re-judging every anchor on the page. At reporter scale `[unverified]`, bringing a built 10-site network fully to cap 2 means roughly 5 URLs × 8 excess sites + 10 URLs × 5-6 excess sites ≈ 90-100 ideas and at least that many page repairs. That is the price of fixing overlap after bodies exist, and why Q1 matters more than Q3. This changes my opening-map lean (update-run redraw under recorded swap): a redraw touches every page's dilutors, per-URL ideas touch only over-cap pages, and both pay the same per-page repair cost.

### Rejected

- Update runs redraw dilutors under the recorded-swap drift exception: largest possible blast radius. Every changed page needs a body repair, `dilutors.json` stops being preserved on update runs, and the redraw has no per-page fit judgment at body level (the choice unit judges the replacement against the actual paragraphs; a plan redraw does not).
- Grow predeploy-dilutor-swap into a deployed mode: the script's contract is baseline `none` and no snapshot; deployed sites already have a sanctioned route (cadence cycles). Two deployed routes would need reconciling.
- Never-deployed only, deployed networks keep their sets: the intake scope explicitly includes an update-cycle network redistributing, and the reporter's network is the motivating case.
- A new entry phase for redistribution: new lifecycle surface for work the idea mechanism already records, judges, and applies.

### Evidence

- `[code]` Content-side application of a pending idea, end to end: `dilutor-choice.md` — one unit per idea per site, judges recorded source bodies only, picks the one candidate fitting every source page or `null`, edits no page. `update-units.ts:resolveDilutorEntry` validates the choice file against current bodies and reports applied only when every judged source reads swapped. `verify-network.ts:updateFindings` emits `dilutor_choice_stale` / `dilutor_swap_pending`; `applyDilutorResolutions` writes the swap into `dilutors.json`, manifest rows, and the ledger outcome. `assemble-page.ts:swapContexts` + the swap branch (~:542-563) refuse a repair body unless no `replace_url` remains and the replacement link count equals the pre-repair count. `repair-links.md`: the repair unit rewrites each link's anchor to fit its paragraph and re-judges all anchors.
- `[code]` Predeploy test coverage (predeploy-dilutor-swap.test.ts, 4 tests): open-cycle shape with ideas only where cited, empty candidates halt with the ledger byte-identical, a second failed URL appends into open entries, joining a live cycle creates ideas for new citing sites. No test asserts anything cross-site, and the fixture's cited intersection means candidates already shrink fast — adding the at-cap term shrinks them further, so the empty-candidates halt is the expected pressure valve.
- `[code]` `updateRun` / `preservedDilutors` behavior as the fork states: fitted allocation runs only when eligibility is present for the site (`network-plan.ts`:1001-1005), otherwise the live `dilutors.json` is kept verbatim.
- `[policy]` Google spam policies (fetched 2026-10-29): link spam is "creating links to or from a site primarily for the purpose of manipulating search rankings"; doorway abuse includes "multiple websites with slight variations... to maximize their reach" and multiple domains funneling users to one page. The policy does not name shared outbound citation sets as a signal. The footprint claim for identical dilutor sets is `[pract]` inference — a shared outbound set is cheap for any reviewer or classifier to compute across domains — not a stated Google rule, and no practitioner write-up was retrieved for these notes.

### Pitfalls

- The choice unit must find one URL fitting every source page on the site; for overlap swaps the replacement is chosen for spread, not because the old link died, so `null` choices will be common where citing pages differ in subject. What removes it: nothing cheap; a `null` is recorded and the site stays over cap, visible under Q2. Splitting one idea per page would multiply choice units and break the idea's one-URL-per-site shape.
- Running the overlap opener twice can open duplicate pending ideas for the same URL. What removes it: the predeploy script already skips a site with a pending `dilutor_refresh` for the same `replace_url` (:170); the overlap mode inherits that guard.
- A cadence cycle on deployed sites mixes overlap swaps with content updates, so a swap can ride a deploy whose other changes get rejected at a gate. What removes it: nothing needed; the swap deploys when the cycle deploys, same as liveness refreshes today.
- Choosing keepers by config order is arbitrary and may pick a deployed site to change while a never-deployed site keeps the URL, paying live-page repairs needlessly. See the unasked question.

### Question the fork does not ask

Which sites keep a popular URL — config order, or earliest-deployed first so live pages change least? And does an overlap swap need the chosen URL liveness-probed before the cycle deploys, or is the audit's existing dilutor probe close enough in time?

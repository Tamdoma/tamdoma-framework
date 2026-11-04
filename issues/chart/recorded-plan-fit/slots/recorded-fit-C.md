# Fork notes: recorded-fit, seat C (blind)

## Q1: Which pages does fit bind on a recorded network, and what marks it recorded?

### Pick

Fit binds the recorded pages. One change inside `dilutor-fit.ts` `boundFitInput`: when the network is recorded (marker below), build the `DrawPreview`-shaped result from disk instead of calling `previewSiteDraws`. Per config site, in config order: `status: 'drawn'`, `sitemap` loaded from `<site>/03-ia/sitemap.json`, `appended: []`, and `dilutor_counts` recomputed per slug as `digestMod(slug + '|' + sitemap.seed, max - min + 1) + min` with the range from config (existing 0/0 default when absent). `fitInput`, `pagesHash`, `assertPreviewUsable`, `--preview`, `--freeze`, `--check` and `topic-facts.ts` `boundFactsInput` then run unchanged on that shape.

Marker, all three required:

1. A ledger exists at the path `boundFitInput` already reads.
2. Its `phase_log` holds at least one `network-plan` entry with `status: 'completed'`.
3. Every config site has a loadable `03-ia/sitemap.json` whose `site_id` matches.

Anything else keeps today's draw path. A recorded sitemap page already holds everything `FitPage` needs: `slug`, `display_title`, `page_kind`, and `subject` where the draw set one. The count is recoverable without a draw because the sitemap stores the exact seed the count formula needs. `generateSitemap` writes `seed: input.seed`, and the preview passes `seed = siteSeed(config_hash, siteId)`, the same seed `previewSiteDraws` feeds `digestCount`. So the count is a pure function of the recorded file plus the config range.

Reason: this removes the redraw from the repair route instead of adding a bypass around its failures. The consumers already judge recorded pages: `dilutor-opener.ts` `loadSwapContext` computes its expected `pagesHash` from the on-disk sitemaps and halts `PLAN_FIT_STALE` against the eligibility binding. Today the producer binds redrawn pages and the consumer checks recorded pages. One source, the recorded one, ends that split.

Cost: one honest rebind. The recorded hash can differ from the preview hash (see Pitfalls), so the first recorded `--check` on an old network prints `STALE pages` and one preview, judge, freeze cycle rebinds it. That cycle is the widen run the operator came to do, so no extra work is created. Test cost: `arch-discover-providers/test/dilutor-fit.test.ts` has a test asserting `boundFitInput` seeds the preview from the ledger `config_hash`; recorded fixtures need a completed `phase_log` entry plus sitemaps, and that seeding test stays valid only for unrecorded ledgers.

### Rejected

- Grandfather the pool-size check only (skip `FROZEN_POOLS_INVALID`, keep the redraw). The redraw itself is the second failure: `previewSiteDraws` applies `excluded_qa` across `local_qa` sites, so site-9 still halts `QA_TOPIC_POOL_TOO_SMALL`. Two refusals guard one wrong input; removing one leaves the other.
- Catch a failed preview and fall back to recorded pages. Two sources of truth with a silent switch. An uncertified or partially failed preview would need its own rules for which sites fall back, and the binding would depend on whether the draw happened to pass that day.
- Treat any existing sitemap file as "recorded", no `phase_log` condition. `network-plan.ts` writes final files site by site in pass B and appends the `completed` entry only after every rename. Sitemaps without a completed entry can be a half-written first plan. The entry check costs one array scan and excludes exactly that case.
- Keep the draw, but feed it the recorded QA pages as exclusions or seeds so it reproduces the old plan. More mechanism to recreate a file that already exists on disk, and it still re-derives persona, name and contact draws that fit never reads.

### Evidence

- better-than-training · `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` `boundFitInput` · read 2026-11-02 · all three modes and `topic-facts.ts` share this one function; it always calls `previewSiteDraws`, then `fitInput(configRaw, preview, citations, bytes)`.
- better-than-training · `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` `fitInput`, `pagesHash`, `dilutorCount` · read 2026-11-02 · a fit page is `site_id, slug, display_title, page_kind, subject?, count`; the hash covers only `slug, display_title, page_kind` per site in order; count comes from `site.dilutor_counts[slug]` and halts when absent.
- better-than-training · `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `SitemapPage`, `Sitemap` · read 2026-11-02 · the recorded page carries `slug, page_kind, display_title, subject?`; the sitemap carries `seed`.
- better-than-training · `.claude/skills/_shared/scripts/site-draws.ts` `previewSiteDraws` (seed line, `generateSitemap` call, `digestCount`) and `.claude/skills/arch-plan-satellite-network/scripts/init.ts` `siteSeed` · read 2026-11-02 · count = `digestMod(slug + '|' + seed, range)` with `seed = config_hash + '|' + site_id`, and that same seed is the sitemap input seed. The fixture sitemap at `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/03-ia/sitemap.json` stores `seed` ending `|site-1`, matching this shape.
- better-than-training · `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` `loadSwapContext` · read 2026-11-02 · swap and rebalance already load every config site's recorded sitemap and assert fit against its hash. Recorded pages are the consumer's source today.
- better-than-training · `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `runPlan`, `planSites` pass B · read 2026-11-02 · `phase_log` gets a `completed` `network-plan` entry only after `planSites` returns; a caught halt appends `failed`; pass B renames staged files site by site. A partial first plan therefore shows as missing sitemaps and no completed entry.
- better-than-training · `.claude/skills/_shared/scripts/site-draws.ts` `previewSiteDraws` update branch · read 2026-11-02 · in update mode, non-affected sites come back as `status: 'peer'` with no `sitemap`, so `pagesHash(preview.sites)` hashes empty page lists for them, while their recorded sitemaps on disk are full. The preview binding and the recorded binding are different objects even when nothing moved.

### Pitfalls

- P1: `display_title` is inside the hash, and `network-plan.ts` rewrites the home page title to the persona `business_name` when it stages the sitemap, while `generateSitemap` draws it as `Home`. A frozen eligibility bound to the preview can therefore fail the opener's recorded-hash check on a healthy network. What removes it: the recorded source itself (producer and consumer hash the same titles), plus one test fixture whose home title is a business name, since the swap and rebalance tests hand-write `display_title: 'Home'` and cannot see this.
- P2: Appended pages from an update cycle sit merged at the end of the recorded sitemap, indistinguishable from drawn pages. For an appended page with a recorded drip fit, the true count is that fit's length, not the digest count. What removes it if the leaf proves it matters: read the page's `dilutors.json` row length where a row exists. The count only guides the judge ("at least `count` when the pool allows"); `buildEligibilityFile` does not enforce it, and neither swap nor rebalance reads it, so the digest count is safe to ship first.
- P3: A kill mid-pass-B during an update replan leaves a mix of old and new sitemaps under an older completed entry, and the marker passes. What bounds it: every other consumer already trusts on-disk sitemaps the same way (`loadSwapContext` has no phase check at all), and fit judging a mixed set is re-runnable after the replan completes, with `--check` naming the stale axis. No new lock is justified for a state the halt model does not cover anywhere else.
- P4: Detection must test existence per site before loading. `loadSitemap` on a missing file throws, which would change the error shape for fresh networks that legitimately have no sitemaps yet. What removes it: `existsSync` per config site as part of the marker, load only after all three conditions pass.

### Unasked

- U1: Should `network-plan.ts`'s fresh-plan fit gate also stop re-deriving `pagesHash(preview.sites)` once a plan is recorded? An update run already never reads fit (`preservedDilutors` branch), so this may already be settled by structure, but the fork does not say so.
- U2: `topic-facts.json` binds the same pages hash through `boundFactsInput`. After the one rebind, its `--check` reports `STALE pages` until rerun. Is a facts rerun part of the widen remedy, or does the repair route accept stale facts? (See Q2: the content consumers load facts without checking the binding.)

## Q2: How do new citations reach a planned network?

### Pick

They do not go through a pools rebuild. Give `build-pools.ts` the same recorded marker as Q1, with two narrow behaviors:

1. `--check` on a recorded network validates `citations.json` alone (schema, sources, uniqueness through the existing `checkPoolFile`), then returns the existing evidence verdicts (eligibility, then facts) using the recorded bound input from Q1. It skips `expectedFiles` size needs for every pool and skips `parityGate`. Exit codes keep their meaning: 0 current, 4 evidence stale or missing with the named resume step.
2. Build mode on a recorded network appends. It reads the existing `citations.json`, takes only `observations.citations`, drops URLs already frozen, runs the existing `assertCitationsAccepted` probe gate on the new entries, maps them through the same citations body builder `buildFiles` uses, validates the merged file with `checkPoolFile`, and writes only `citations.json`. Every file under `pools/` stays byte-untouched.

The search side needs one route sentence changed: on a recorded network, the citations part of `discovery/search-pools-citations` may run to add probed entries to `pool-observations.json` without the `EMPTY` condition and without re-collecting any pool kind.

Reason: on a recorded network the other pools have no remaining job. Their only consumer was the draw, and the draw's output is already frozen in the sitemaps. Rebuilding them can only move bytes that planned slugs were drawn from; re-checking their sizes against a fresh draw's needs (`requiredPoolCounts`, summed across sites for QA) measures a plan that will never be drawn again. Citations are the one pool whose need in `expectedFiles` is already 0, because nothing counts them except fit itself.

Cost: widening becomes append-only. A citation can never be removed or corrected through this path; removal stays impossible exactly as today, so nothing is lost. Appending moves the citations bytes, so eligibility goes `STALE citations` until the fit cycle reruns, which is the runbook's existing order (citations first, then fit). `topic-facts.json` also goes stale on the citations axis; the swap route does not need it current (see Evidence), but a later full content rerun would want the facts step rerun, and `--check` exit 4 already names that resume.

### Rejected

- Full rebuild with needs recomputed from the recorded sitemaps (actual page counts instead of `requiredPoolCounts`). Still rewrites every pool file from observations, so a lost or trimmed `pool-observations.json` silently shrinks pools under a recorded plan, and it keeps a second need formula alive forever for pools nobody reads again.
- Skip only the size check, keep `parityGate`. The gate redraws, so `POOL_DRAWS_FAILED` with `QA_TOPIC_POOL_TOO_SMALL` replaces `FROZEN_POOLS_INVALID` and the network is exactly as blocked.
- A new citations-only script beside `build-pools.ts`. A second path owning probe acceptance, schema and source rules that already exist in this file, plus a second preflight vocabulary in the skill. The recorded branch reuses all of it.
- No citations refresh at all; widen means re-judging the frozen set only, and delete the runbook's citations sentence. Wrong for #510's shape: 53 URLs over the cap need eligible URLs that are under the cap, and if the frozen set is genuinely short (67 URLs for 10 sites in #523), re-judging cannot create candidates. Removing the only supply increase makes Q3 the routine outcome instead of the last resort.
- Hand-editing `citations.json` or copying entries in without probes. The subroutine forbids it for a reason: unprobed URLs are how a dead dilutor got in.

### Evidence

- better-than-training · `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `main`, `runCheck`, `expectedFiles`, `parityGate` · read 2026-11-02 · build mode builds every file from one observations file, count-checks each against `file.need`, smell-checks all, runs `parityGate` over a scratch root, then writes every file. There is no citations-only mode. `citations.json` enters `expectedFiles` with need 0.
- better-than-training · `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `planSites` with `generate-sitemap.ts` `requiredPoolCounts` · read 2026-11-02 · needs are a fresh draw's counts; QA questions, topics, geo scopes and page records sum across sites. A pre-#462 pool that satisfied its own recorded draw fails this arithmetic without being short for anything that still runs.
- better-than-training · `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `buildFiles` citations block, `assertCitationsAccepted` · read 2026-11-02 · the frozen citation shape is built from `observations.citations` alone (`url, title` from `probe.fetched_title, publisher?, source_url, observed_at`), independent of every other pool array.
- better-than-training · `.claude/skills/arch-discover-providers/SKILL.md` routes and preflight text, `subroutines/discovery/search-pools-citations.md` · read 2026-11-02 · the search subroutine runs only when `--check` reported `EMPTY`; an exit 1 halt is surfaced and the session never starts. The route, not just the script, closes the citations step on a planned network.
- better-than-training · `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` and `verify-network.ts` topic-facts loads · read 2026-11-02 · both load `topic-facts.json` by schema into a page map; neither asserts its binding. A stale citations axis on facts does not block the dilutor repair loop.
- unverified intake · INTAKE.md #523, #524 · 2026-11-02 · `qa-questions.json: size 52 below need 64` on a network whose recorded plan drew fine under the old rules; 67 frozen citation URLs for 10 sites.

### Pitfalls

- P1: `pool-observations.json` may be absent or stale on an old network, and the frozen file cannot be rebuilt into observations because `citations.json` carries no `probe` block. What removes it: append-merge against the existing frozen entries (the pick), never rebuild the whole citations file from observations. Existing entries stay byte-identical; only new probed entries need observations.
- P2: The recorded `--check` skipping `parityGate` also skips its `POOL_FIT_SHORTAGE` lines, which today tell the operator which pages are short. What removes it: nothing needed from pools; the fit step's own shortage surface is the allocator halt on a fresh plan, and on the repair route the swap and rebalance halts name the short site. If the leaf wants the per-page list, `shortageLines` works unchanged on the recorded preview shape from Q1.
- P3: Two writers for one file across modes (full build before planning, append after) can drift in body shape. What removes it: one citations body builder and one `checkPoolFile` call shared by both modes, with a test that appends to a fixture `citations.json` and diffs the untouched entries.

### Unasked

- U1: Should append also re-probe the already-frozen citations and report newly dead ones? That is the dilutor liveness audit's job elsewhere, but the fork does not say whether widening is the moment to surface the next dead URL before it blocks a build.
- U2: The blueprint entry phases still stop at `content-review`; arch-discover-providers runs as a skill step, not a phase. Does the recorded citations step need a named entry in the runbook's remedy paragraphs only, or also a route condition in `arch-discover-providers` `SKILL.md` keyed on the recorded marker?

## Q3: What does the predeploy swap do when no replacement exists after widening?

### Pick

It stops halting and records a removal. For a citing site whose candidate set is empty, `predeploy-dilutor-swap.ts` opens the same `dilutor_refresh` idea with `candidate_urls: []` (schema-legal today, no `minItems`), and empty means: remove the dead link, do not replace it. Sites with candidates behave exactly as now, in the same single ledger write. Downstream, the empty idea needs one defined outcome instead of today's `null` choice rejection:

- `dilutor-choice` on an empty list writes `dilutor_url: null` as today.
- `finalize-network.ts` `resolveCycleSite` and `verify-network.ts` `applyDilutorResolutions` treat null-with-empty-candidates as an applied removal, not `NO_REPLACEMENT_CHOSEN`: the page's `dilutors.json` entry for `replace_url` is deleted (`applyDilutorSwaps` gains the removal case, or a sibling that deletes the entry), and the links-repair unit rewrites the body link to plain anchor text with the swap guard reading "no `replace_url` link remains and no new link was added".

Reason: the harm in #523 is a dead outbound link on a never-deployed site. A page with one fewer dilutor is a normal page shape; counts already vary per page by the digest draw, and nothing after planning enforces the drawn count against the body, since verify compares bodies to `dilutors.json`. The halt is also all-or-nothing before the single `updateNetworkLedger` write, so today one empty site blocks the swaps for the other six citing sites too. Removal through the existing idea, cycle and repair machinery keeps one repair path (the dilutor-overlap lock: all repairs through `dilutor_refresh`) and makes the outcome visible in the ledger instead of an operator hand-edit.

Cost: the removal outcome touches four places that today assume a non-null swap target: `applyDilutorSwaps`, `resolveCycleSite`, `applyDilutorResolutions`, and the assembly swap guard in `repair-links.md` and `assemble-page.ts` (`swapContexts` requires `typeof dilutor_url === 'string'`). It also spends the one `null` signal on two meanings distinguished only by the empty list, which every reader must check. A page whose only dilutor was the dead one ends with zero dilutor links; the receipt and the applied outcome should say removal so the operator sees it before deploy.

On scarcity, from code: all three filters multiply, and the halt names none of them. The intersection takes the first citing page's eligible set and keeps only URLs eligible on every citing page, minus the union of URLs any citing page already links. The cap then drops URLs at 3 projected carriers. The tally reservation then drops more: after each site, `admitDilutorUrls` reserves that site for every candidate in its list, though the choice unit will pick exactly one, so an early site with twenty candidates blocks all twenty for later sites wherever the count was already 2. Which factor emptied site-5 in #523 cannot be settled from this repo; the consumer eligibility file is not here. The pick does not need that attribution, because widening (Q1, Q2) attacks the first two and removal is the honest terminal for whatever remains.

### Rejected

- Keep halting `PREDEPLOY_NO_CANDIDATES` and wait for the origin to recover. That is the current state: a finished, never-deployed network blocked at `network-build` on a third party's uptime, with hand-editing bodies as the only exit. The destination says a dead dilutor can be repaired; waiting is not a repair.
- Relax the 3-site cap for this swap. Rejected in the opening map and locked by dilutor-overlap Taken. It is also self-defeating: verify halts `DILUTOR_SITE_OVERLAP` on a never-deployed non-keeper holding an over-cap URL with no pending idea, so the swap would trade this halt for that one at the next verify.
- Per-page replacements (drop the all-citing-pages intersection; each page may take a different URL). This attacks real scarcity, but the idea shape has no slug: `prepare-briefs.ts` resolves an idea's source pages by scanning bodies for `replace_url`, so two ideas for one URL on one site would both claim every source page. It needs an idea schema change plus matching changes in choice, finalize, verify and the cadence validator. That is a mechanism change for a later fork if measurement shows the intersection is the binding filter; it is not needed to unblock a dead link.
- Reserve only one candidate per site in the tally (pick deterministically at open time). Breaks the K2 guarantee in the dilutor-overlap lock: choices are judged later per site prose, and independent choices could then land a URL on a fourth site, re-creating the overlap the rebalance route exists to drain. It also makes the choice unit confirm-or-null on a single URL, raising `NO_REPLACEMENT_CHOSEN` rejects.
- Let the operator hand-remove the links from bodies. Out of lane per the report, invisible to `dilutors.json`, and verify would flag the body-to-plan mismatch it creates.

### Evidence

- better-than-training · `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` `main` · read 2026-11-02 · candidate chain is exactly: first citing page's eligible set, minus failed URL and the union of linked URLs, filtered to every citing page's set, filtered by `maySiteTakeUrl`, halt on empty, then `admitDilutorUrls(ctx.tally, siteId, candidates)` reserves the whole list before the next site. All halts precede the single ledger write in `recordSwapIdeas`.
- better-than-training · `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` `projectedDilutorTally`, `maySiteTakeUrl`, `admitDilutorUrls` · read 2026-11-02 · every pending candidate in an open cycle reserves its site; a new admission needs fewer than 3 projected carriers; a carrier site reuses freely.
- better-than-training · `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` `main` · read 2026-11-02 · same intersection, same cap filter, same whole-list admission per idea, plus admission across multiple ideas per site in one run.
- better-than-training · `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`, `scripts/update-units.ts` `resolveDilutorEntry`, `scripts/finalize-network.ts` `resolveCycleSite` · read 2026-11-02 · the choice unit picks one candidate for every source page or `null`; `null` becomes rejected `NO_REPLACEMENT_CHOSEN` and the dead link stays. No removal outcome exists anywhere in the swap path.
- better-than-training · `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` `dilutor_refresh` idea · read 2026-11-02 · `candidate_urls` is an array of non-empty strings with no minimum length, so the empty list is already a legal recorded idea.
- better-than-training · `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` `applyDilutorSwaps` · read 2026-11-02 · a swap rewrites the entry whose URL is `replace_url` to `dilutor_url` and halts `DILUTOR_SWAP_SOURCE_MISSING` when neither is present; deleting that entry is the same lookup with no rewrite.
- unverified intake · INTAKE.md #523 · 2026-11-02 · site-5 empty, nothing written, no cycle opened; the URL is cited on 7 of 10 sites, so one empty site blocked six repairable ones.

### Pitfalls

- P1: A site can look empty only because earlier sites reserved their full candidate lists, and the pick would then remove a link that had a real replacement. What removes it: the receipt (and the applied outcome) names the removal per site, and the opener can cheaply report, for an empty site, the candidate count after the intersection and after the cap filter against the saved-files tally alone. If that count is non-zero, the operator sees the emptiness was reservation-made and can widen citations (Q2) before accepting removals. Whether K2 reservation itself should change belongs to a fork that measures it on the two real eligibility files.
- P2: Removal applied to a deployed site would rewrite live outbound links. What removes it: scope stays where the swap already is, `ctx.neverDeployed` only; deployed carriers keep publish cadence as their only path, unchanged.
- P3: A second run after a removal idea is applied must not reopen the same dead URL forever. What removes it: after removal, no body links the URL, so the citing scan finds no pages and the site is skipped, the same way a completed swap ends today. A pending removal idea also hits the existing pending-skip in `ideasFor`.
- P4: `dilutor_link_missing` in verify compares body links to `dilutors.json` entries. A removal that deletes the body link but leaves the entry (or the reverse) fails there. What removes it: the applied-removal path writes `dilutors.json` through the same `applyDilutorResolutions` write that swaps use, before bodies are judged.

### Unasked

- U1: Does the same removal terminal apply to `rebalance-dilutors.ts` (`REBALANCE_NO_CANDIDATES`)? Removing an over-shared URL from a non-keeper also drains the overlap, and two different terminals for one idea shape will confuse. The fork asks only about the dead-URL swap.
- U2: Should the swap report per-filter candidate counts (intersection size, after linked-exclusion, after cap, after same-run reservations) on every run, so the next scarcity question is answered from a receipt instead of a consumer file nobody in this repo can read?

## Q4: Does this chart change the pre-#462 shared-QA stock?

### Pick

No. This chart changes only the repair route. The shared `topic_cluster` and `question_detail` slugs across `local_qa` sites stay in the recorded sitemaps, and recorded fit judges those pages as they are. The chart record should state plainly that pre-#462 networks keep their shared QA pages; nothing here redraws, renames or re-titles any page.

Reason: changing the stock means changing recorded plan values: sitemap slugs, titles and H1s that content, link plans, photo folders and outcome records already key on. That is exactly what the drift lock refuses (`checkDrift` halts `PLAN_DRIFT` when a snapshot-covered page entry changes) and what the LESSONS entry says to fix at the consumer or explicitly leave. The stock is also finite and self-closing: only networks planned before #462 carry it, no new plan can create it because fresh draws apply `excluded_qa`, and every such network either deploys as recorded or is discarded. The destination sentence for this chart claims a repair route, not a healed fingerprint.

Cost: the shared-QA fingerprint #510 reports stays live on those networks for their whole life. If #510 closes when this chart delivers (per Carries), its Observation 4 (shared slugs) closes as "route repaired, stock accepted", not as fixed. The closure text has to say that, or the record will claim more than was done.

### Rejected

- Redraw the `local_qa` sites of pre-#462 networks under current rules. New slugs orphan written bodies, link plans and reviews; a network at `network-build` after three rendered-review rounds goes back to content. For deployed pages it is refused outright by the drift halt, so it could not even cover the whole stock.
- Grow the QA pools (citations-step style) so the redraw passes, then redraw. Same orphaning, plus a research session per legacy network, to heal a fingerprint whose measured harm is not in evidence here. It also contradicts Q2's premise that frozen pools under a recorded plan are not rebuilt.
- Add a verify finding that fails recorded networks for shared QA slugs. A failing gate with no legal repair behind it deadlocks exactly like the current widen route; the LESSONS veto-recovery lock forbids a recovery state with no legal path. A measured summary line, like `dilutor_overlap:` lines in the verify log, is the most that fits, and even that is optional scope.

### Evidence

- better-than-training · `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` `checkDrift` · read 2026-11-02 · snapshot-covered sitemap page entries must stay byte-equal, slug and title included, apart from recorded dilutor swaps; any change halts `PLAN_DRIFT`.
- better-than-training · `.claude/skills/_shared/scripts/site-draws.ts` `previewSiteDraws` exclusion build · read 2026-11-02 · drawn `local_qa` pages feed `excluded_qa` for later sites and recorded peers feed it from their sitemaps, so only a fresh multi-site draw is disjoint; a recorded shared plan cannot be reproduced by the current draw at all, which is the whole Q1 problem.
- unverified intake · issues/seeds/510 report · 2026-11-02 · 5 shared `topic_cluster` and 32 shared `question_detail` slugs across sites 8-10, 6 topics in the frozen pool; the network keeps the fingerprint and cannot rebalance. The rebalance half is what this chart repairs.
- better-than-training · issues/chart/satellite-walk-unblock/forks/scope-split.md Taken · read 2026-11-02 · #510 was already classified there as finite legacy stock that nothing refills.

### Pitfalls

- P1: Recorded fit can be misread as endorsing the shared pages as disjoint, since it judges them without the exclusion rule ever running. What removes it: the fit artifact binds pages, not draw rules; the chart Taken and the runbook remedy text should say fit on a recorded network judges the recorded pages, shared or not.
- P2: A pre-#462 network that later opens an update cycle and replans an affected `local_qa` site still redraws that site in `network-plan` under `excluded_qa` seeded from peers, and can hit the same pool shortage at plan time (not fit time). What removes it: nothing in this chart; name it as the remaining legacy exposure so it is not rediscovered as a surprise. The swap route avoids it because swap ideas do not need a sitemap redraw, but a `new_article` cycle on such a site might.

### Unasked

- U1: Is there a count of pre-#462 networks still undeployed? The stock being two known networks versus twenty changes whether "accept the fingerprint" is a footnote or a standing operator decision.
- U2: When a pre-#462 network is eventually discarded or decommissioned, does anything need to record that its shared QA was accepted, so a later footprint audit does not reopen it as an unknown defect?

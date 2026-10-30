# Slot B blind fork notes: dilutor-overlap

Inspected 2026-10-29. These are my independent positions on Q1–Q3. I read the intake, Question and Carries, my own opening map/rebuttal, the relevant `.claude/` sources and fixtures, and outside sources. I did not read other slots' files or this fork's Findings/Taken. Recommendations below are engineering judgments, not established Google detection thresholds.

## Q1. Fresh-plan allocation

### Pick, reason and cost

**D1: Use a joint draw with a per-URL cap of `max(1, ceil(config.sites.length / 2))` distinct sites. Keep the network citation pool and per-page eligibility. Do not add a config field initially.** A URL may serve several pages of an admitted site without consuming another site slot. This permits shared primary sources while preventing any URL from appearing on nearly every sibling in a network of more than two sites. For ten sites the cap is five. The half-network value is a proposed product rule, not a researched safety boundary. It does not guarantee low pairwise set overlap.

The planner must consider all configured sites together, including existing allocations of unaffected peers. Read peer `dilutors.json` as fixed reservations and stage affected results before publishing them. Prefer URLs with fewer distinct site users within each page's eligible set, retaining deterministic hash order for ties. A changed page must still receive its existing seeded count, with no duplicate URL on that page. Existing same-site reuse remains allowed.

Use the existing `INSUFFICIENT_AUTHORITIES` refusal with structured context identifying site, page, requested count, eligible count, cap, saturated URLs and their sites. Preserve old files when the proposed draw fails. Remedy: source additional relevant citations and re-judge eligibility, then rerun. Never silently relax the cap, reduce the count or admit an ineligible citation. Existing peer allocations already above the cap need recorded redistribution, not merely a different fresh draw.

Cost: local coordination and additional research only for constrained topics. No extra model call is needed just to count sites. The realistic fixture below shows that additional research is a real cost, not a theoretical exception. Avoid introducing a configurable threshold until there is evidence for multiple operator policies. If A instead chooses an optional field, it must have an explicit read-time resolver as described under F4.

### Rejected options

- **O1: Full cross-site exclusion or a universal cap of one/two.** The fixture has genuinely constrained topic sets. Even at its minimum two links per page, a primary URL is forced on two sites. At the seeded counts, several URLs are forced on three. Full exclusion trades useful evidence for arbitrary variety.
- **O2: Pairwise set-overlap budget as the only rule.** It measures a different property and introduces a denominator choice. Five URLs on every site can pass a pairwise ratio when each site also has many unique URLs. It is a reasonable descriptive statistic, but does not directly prohibit the reported universal URLs. Do not introduce both constraints in this repair.
- **O3: Separate sourcing sessions/pools per site.** More research and repeated probes, without guaranteeing distinct or better evidence. The existing shared-pool plus fit boundary can collect enough topic-specific choices.
- **O4: A fixed cap of three for every network.** Three is conditionally feasible for most of the four-site fixture, but that does not calibrate a policy for ten or fifty sites. A fixed half-network rule states the intended concentration limit directly.

### Evidence, tier, source and date

- **E1, primary code, 2026-10-29:** `link-allocator.ts:261–300`, `allocateEligibleDilutors`, independently hashes each page's eligible list with the site's seed and slices its seeded count. It has no sibling state. `network-plan.ts:984–1058` draws per affected site, preserves update allocations, appends pages and applies recorded swaps. `init.ts:52` defines the site seed as `networkSeed + '|' + siteId`. Different seeds do not establish disjoint sets.
- **E2, primary process, 2026-10-29:** `search-pools-citations.md`, Purpose/Procedure, runs once per network and probes each candidate. `finalize/dilutor-fit.md`, The fit rule/Procedure, judges title and URL against page subject and explicitly permits one citation on multiple pages. Neither source establishes cross-site capacity.
- **E3, practitioner source, accessed 2026-10-29:** [DomCop's PBN guide](https://www.domcop.com/blog/building-private-blog-network/), published 2017, updated 2020, recommends useful topical outbound sources beyond a small group of large general sites. Its author describes advising network builders. This supports relevance and a broader pool, not a numerical cross-site cap. Its confident claims about what Google can detect are not evidence for this implementation.
- **E4, named practitioner testimony, accessed 2026-10-29:** [Matt Diggity's Empire Flippers interview](https://empireflippers.com/diggity/), 2019, describes operating and segregating large private networks, and helping the broker identify PBNs. This establishes practical network-pattern concerns, but supplies no validated percentage for shared authority URLs. Searches for PBN outbound-link footprints, Matt Diggity and authority-source reuse did not locate a controlled experiment validating a per-URL cap.
- **E5, official primary policy, accessed 2026-10-29:** [Google Search Central's link-spam policy](https://developers.google.com/search/docs/essentials/spam-policies#link-spam) defines the problem by links primarily intended to manipulate rankings. It does not prescribe a shared-citation threshold. Reducing overlap cannot establish policy compliance or absence of a footprint.

### Pitfalls and what removes them

- **R1: Confusing citation inventory with eligible capacity.** Measure the per-page eligibility graph. The pool experiment below finds only 82 eligible URLs out of 219 citations.
- **R2: A greedy draw can refuse an allocation another ordering could satisfy.** Allocate constrained pages before flexible pages and keep deterministic ordering. Do not describe a greedy refusal as proof of mathematical infeasibility. For example, with cap one, giving `{a,b}` page A `a` can starve a later `{a}` page B. No automatic resourcing or relaxation on that basis.
- **R3: Counts inflated by repeated pages or underestimated by ignoring peers.** Count distinct site IDs per exact recorded URL across the complete proposed network. Use the same count function in allocation and acceptance. Preserve the existing URL identity contract rather than adding hostname exclusions or speculative canonicalization.

### Missing question

**Q4:** Is prohibiting concentration of individual URLs the intended outcome, or must no pair of sites share most of their complete sets? These are different guarantees. My pick addresses the first and the reported universal URLs. If the second is required, choose a pairwise rule instead of promising that the cap proves it.

## Q2. Measurement and acceptance

### Pick, reason and cost

**D2: Put the complete-network cap check in the existing `verify-network.ts` acceptance pass, backed by the same pure counting/rule helper used by writers.** Read affected allocations plus unaffected peer allocations. Check the proposed final state before a planner/opener commits a change, and check the resulting state at content acceptance. Apply this to fresh allocations, appended pages, recorded refreshes and predeploy replacements. A candidate list alone is insufficient when multiple pending ideas may consume the same remaining slot. Reserve their proposed use jointly, or give them disjoint allowed site admissions before dispatch.

The content gate must also compare actual page links with the planned page entries from `dilutors.json`. Reuse the existing page-link checks with that planned input. Otherwise the aggregate proves a property of JSON that may not describe the bodies. Report exact offending URLs/sites and plan/body discrepancies. Do not ask a page writer to fix an overlap allocation by choosing an arbitrary new URL. Return the overlap to the recorded allocation/refresh route.

Cost: local file reads and set operations. No new model-based overlap judge, service, audit phase or report artifact is needed. `verify-network` already reads unaffected peers for cross-site copy/chrome evidence, so this is an extension of its current responsibility.

### Rejected options

- **O5: Allocator-only enforcement.** Appended pages and both refresh paths can invalidate a previously valid draw.
- **O6: A new standalone overlap phase or a new general sameness census.** Another lifecycle step and duplicate ownership without a new requirement.
- **O7: An advisory warning or measuring only affected sites.** Neither establishes the promised network bound. A single updated site can push a URL over the cap through unchanged peers.

### Evidence, tier, source and date

- **E6, primary code, 2026-10-29:** `verify-network.ts:507`, `checkPage`, checks body hashes, anchor judgments and manifest link presence. At `:611` expected targets come from `entry.links`; at `:641` dilutor URLs passed into claim/link checks also come from the manifest. It does **not** ordinarily compare the body against `dilutors.json`. The imports of `loadDilutors`/`parseDilutors` are used by `applyDilutorResolutions` at `:1043–1077` to apply swaps, not by the ordinary page check. Thus “no cross-site comparison” is true, while “body links already independently match dilutors.json” is false.
- **E7, primary code, 2026-10-29:** `assemble-page.ts:621–658` uses the brief's planned dilutors, while `:710–766` emits manifest links/placed URLs. `content-weaver-contract.ts:888`, `assertClaimBindings`, is the existing shared link contract. Reusing it with authoritative planned inputs avoids a second body-link validator.
- **E8, primary code, 2026-10-29:** `verify-network.ts:1671`, `main`, loads affected sites and later resolves unaffected peers for copy/chrome checks. `network-plan.ts:1030` excludes URLs already used within the current site for legacy appended draws, not URLs saturated across sibling sites. `applyDilutorSwaps` at `link-allocator.ts:381` does no cross-site accounting. `predeploy-dilutor-swap.ts:100–131` intersects citing-page eligibility and removes URLs already linked by those pages, without reading sibling allocation usage.

### Pitfalls and what removes them

- **R4: A shared helper becomes several copied thresholds.** Define the cap/count semantics once and call them at producers and the gate. Do not repeat a prose formula as separate implementations.
- **R5: Failed or rejected swaps look like completed redistribution.** Require the final network to satisfy the rule. A rejected choice is a recorded outcome, not proof that overlap was repaired.
- **R6: Existing excessive peers make unrelated page repairs impossible.** Identify the allocated URLs and owners requiring coordinated redistribution. Keep peer files read-only during verification and never manufacture content repairs against unaffected peers.

### Missing question

**Q5:** When pre-existing peers violate the rule, should the current run be refused until the coordinated repair is opened? My pick is yes for claiming this chart's outcome, with a precise allocation error rather than a repair loop that cannot change the relevant plans.

## Q3. Redistribution after update cycles exist

### Pick, reason and cost

**D3: Support both never-deployed and deployed sites through recorded `dilutor_refresh` ideas. Preserve update-run allocation by default.** Add coordinated overlap-targeted proposal generation using the existing pages, body sources and fit evidence, rather than making any update cycle redraw the network. For never-deployed sites use the existing no-baseline cycle and content-review entry. Deployed sites retain the existing publish-cadence/update/build/deploy route. These are recommendations for the contract, not permission to edit live sites in this research task.

Plan changes across affected sites together, keep unaffected usage fixed, and create ideas only on sites that must surrender saturated URLs. Candidates must fit every source body that the site-wide idea changes, remain within page counts/uniqueness, and respect the proposed cross-site admissions. If no candidate meets those requirements, collect additional sourced evidence through the existing research/fit route against the recorded pages. Do not regenerate anatomy or bypass snapshot drift checks. A currently valid fresh fit is not an instruction to replace every recorded allocation.

**Actual content work:** `prepare-briefs.ts:500–557` makes one choice unit per pending site/URL idea and includes every current source body and its hash. `units/dilutor-choice.md` chooses one candidate fitting **all** these bodies, or null. It edits no body and reads no candidate page. `update-units.ts:23–113` validates the choice identity, candidate list and source freshness, and resolves its source-page swap. Finalize projects swaps, while verify emits a links repair on each unswapped source page, projecting the chosen idea as applied in the repair brief while the ledger remains pending. `targeted/repair-links.md`, Draft conversion and swap repairs/Evidence, requires rewriting the published body's links, re-judging every final-body anchor and running assembly. `assemble-page.ts:269–307, 538–561` requires the old target to disappear and the new target count to match the source count. Finalize or predeploy verify then synchronizes dilutors, manifest/placed URLs and the applied ledger outcome.

**Cost per page:** For I selected site/URL ideas and P distinct changed source pages, budget I choice units plus at least P page repair units, with repeated rounds if judgments become stale or repairs fail. Multiple swaps on one page can share its repair unit. Each changed page is read/re-emitted, gets fresh judgments for all its links, and runs assembly. This is model writing work, not a free deterministic string replacement. The verifier has a test for repair batching at eight units. The parent skill currently requests `claude-sonnet-5-5`, high effort. No actual token usage, elapsed-time benchmark or dollar price for these refreshes was measured here. Do not quote a cents-per-page number. Minimize the changed site/URL set and changed pages first.

### Rejected options

- **O8: Unconditionally redraw on any update run.** Would change links outside recorded operations, detach bodies from plans and conflict with snapshot drift protection.
- **O9: Rewrite only dilutors.json or replace strings directly in published pages.** Leaves body/evidence/anchor/manifest/ledger provenance inconsistent and skips the existing relevance judgment.
- **O10: Only never-deployed sites.** Does not give a deployed network with update history a route to the stated outcome. Use its existing cadence route, with normal recorded page changes.
- **O11: Feed the same large candidate list to every affected site's independent chooser.** Choices can collide and put the replacement URL over cap. Coordinate admissions before paid choice/repair work.

### Evidence, tier, source and date

- **E9, primary code, 2026-10-29:** `network-plan.ts:666, 803–807, 1001–1005`, update detection/fit load/preserved allocation, confirms that ordinary update plans do not consume fresh eligibility to redraw recorded dilutors. `checkDrift` at `:343–360` permits recorded swaps while refusing unrelated dilutor changes.
- **E10, primary code/process, 2026-10-29:** `update-cycle.ts:9` already represents site-wide source URL plus candidates. `predeploy-dilutor-swap.ts:86–100, 145–227` separates never-deployed sites and joins or opens a no-baseline cycle. The runbook's predeploy instruction directs content-review re-entry and retains publish cadence for deployed sites. The content code path above establishes that an idea can change many page bodies.
- **E11, executed checks, 2026-10-29:** Bun 1.4.4, `bun test --isolate` with `arch-plan-satellite-network/test/{dilutor-fit,link-allocator}.test.ts`, `write-satellite-content/test/predeploy-dilutor-swap.test.ts` and `satellite-network/test/legacy-config-compat.test.ts`: **48 pass, 0 fail**. `dilutor-fit.test.ts:164` exercises `allocateEligibleDilutors` through `runPlan`, checking eligible-only URLs, seeded counts, per-page uniqueness and permitted reuse. Its all-eligible setup does not prove realistic capacity. It also covers shortage/stale bindings and update preservation. `link-allocator.test.ts` covers legacy draws/exclusions and swap replacement, idempotence and missing-source refusal. The four opener tests cover joining a live-site cycle, no-baseline entries/ideas only on citing sites, empty-candidate refusal with unchanged ledger bytes, and appending another failed URL. None establishes a sibling URL cap.
- **E12, executed checks with limitation, 2026-10-29:** Focused `assemble-page.test.ts`/`verify-network.test.ts` run with `--test-name-pattern 'dilutor|swap'`: **20 assembly tests passed**, but the verifier file failed to load because package `yaml` could not resolve from `_shared/scripts/batch-lane.ts`. It is declared in package.json. I did not install dependencies or claim the verifier chain passed. Existing named tests include `AC7.5 update findings`, the eight-unit spanning-idea batching case, a failed-replacement repair preserving the first outcome, and `choice unit -> swap repair on real assemble -> applied outcome, no finalize` at `verify-network.test.ts:1393, 1483, 3222, 3286`.

### Pitfalls and what removes them

- **R7: A site-wide idea has no common replacement across its source pages.** Use the intersection and body judgment, not merely independent page eligibility. Refuse/research when it is empty. Do not extend the idea schema to page-specific replacements without demonstrated need.
- **R8: Choosing changes by URL occurrence rather than body cost.** One URL on one site may occupy thirty pages. Choose the smallest valid set of site withdrawals with page count visible before dispatch.
- **R9: Partial repair or rerun invalidates a prior choice.** Reuse source hashes, `choiceSourceState`, assembly checks and recorded outcomes. No parallel migration journal is needed.

### Missing question

**Q6:** When a required withdrawal has no single replacement valid across its source bodies, is more research the acceptable remedy even if the current pool is large? My pick is yes. A per-page refresh schema or automatic prose rewrite policy is additional scope.

## Required measurements and config finding

**F1: Realistic pool capacity is conditional, and the unmodified fixture currently fails even without a cap.** I ran inline Python against `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/files/seo/satellite-network/fixture-network-2026-q1/00-network/{citations,dilutor-eligibility}.json`, its recorded ledger seed and config. There are four sites, 75 eligible-page rows, 219 citations, 82 URLs in the eligible union, and eligible-set sizes from two to seven. Recomputed seeded demand is 219 links with range 2–4, using `sha256(slug + '|' + ledger.config_hash + '|' + site_id) mod 3 + 2`. `site-3/contact` demands four but has two eligible URLs. No site cap, including four, fixes that shortage.

**F2: A cap of two cannot satisfy the remaining seeded fixture either.** Excluding only that already-invalid row for a diagnostic leaves 74 pages. Three sites are forced to use the same Family Handyman drain URL because some of their eligible sets equal their full page demand: `site-1/roto-rooter-jingle-turns-67`, `site-3/decoding-gurgle-sounds`, and `site-4/how-can-i-prevent-foul-odors-from-my-drains`. Therefore cap two is impossible on those unchanged sets. A constrained-first greedy allocation with deterministic random tie-breaking, trial seed zero, found a complete assignment for the 74 valid rows at cap three. This is a feasibility witness for that subset, not a successful production plan or permission to drop the contact page. It also shows my proposed four-site cap of two requires more eligible sources here.

**F3: At two links per page, cap two is feasible for all 75 rows.** A second diagnostic set every page demand to the configured minimum two and found a complete assignment at cap two on trial zero. Cap one is impossible because `https://roc.az.gov/before-hire` is forced on both `site-2/thank-you` and `site-3/contact`. The experiment sorted pages by eligibility slack then pool length, reused already-admitted same-site URLs first, then favored lower site counts. Trials up to 999 found no cap-one assignment. The forced URL is the impossibility evidence, not the failed trials. These diagnostics did not edit fixtures or reduce production counts. The fixture's stored `fit-input.json` has a different pages hash and four different page keys from its eligibility artifact, so I did not silently join those artifacts to obtain demand. No available result proves feasibility for the reported ten-site consumer.

**F4: Optional config defaults are not automatically populated at read time.** `satellite-ledger.ts:275–281` compiles Ajv with `{strict:false, allErrors:true}`, without `useDefaults`. `readSatelliteConfig` at `:322–339` validates and returns the parsed object. `assertValidSatelliteConfig`, used by network-plan, also only validates. Schema `default` annotations alone therefore do nothing to missing fields. Installed Ajv `dist/compile/validate/index.js:216–218` gates assignment on `useDefaults`. Existing consumers resolve individual policies themselves, for example `network-plan.ts:960` uses `config.picker_seed ?? networkId`, and audit-core's dilutor probe uses `config.dilutor_liveness_concurrency ?? 4` at `:1202`. `satelliteConfigSchemaDefault` at `satellite-ledger.ts:288` reads schema policy explicitly, as used for the audit's legacy overlap marker at `audit-core.ts:313–325`. The passing legacy-config tests require reads to preserve bytes, canonical hash, seed and identity binding. Do not enable global default mutation to support one new optional policy. My pick avoids the field. If one is chosen, resolve it once without mutating/hash-changing the raw config, and share that effective value between writers and checker.

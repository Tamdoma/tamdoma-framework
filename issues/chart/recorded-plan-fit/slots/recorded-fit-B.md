# Seat B: recorded-plan fit

Blind position. Evidence checked 2026-11-02 against local revision `a151e5e005bb731ae7f14b6076ff0f65aa5c606e`. Code evidence below is tier `better-than-training`. Intake and carried decisions are tier `operator`. Consumer-network measurements remain reporter claims, not reproduced facts.

## Q1: bind fit to recorded pages

### Pick, reason and cost

**D1. Read the complete saved plan for an already-planned network. Keep the existing draw preview for an unplanned network.** Put this selection inside `boundFitInput`, so preview, freeze, check and `boundFactsInput` all use it. Reuse the sitemap loading and `pagesHash` convention that `loadSwapContext` already uses. Do not call `loadSwapContext` itself: it requires current eligibility, which the fit producer exists to create.

The saved sitemap supplies `slug`, `display_title`, `page_kind` and optional `subject`. It does not store the dilutor count. Join each sitemap page to its saved `04-content/dilutors.json` row and use `dilutors.length`. This recovers actual recorded counts, including appended pages, without a page draw or a count draw. Do not infer a missing row as zero or replace its count with today's config range.

Use existing completion evidence, not ledger existence or site state. My conservative completion rule is: the latest recorded `network-plan` entry is `completed`, and every configured site has a schema-valid sitemap and dilutors file covering its sitemap pages. An init-only ledger with no final sitemap remains pre-plan. Final plan artifacts without successful completion, a failed latest plan attempt, or missing recorded inputs are incomplete, and must not silently switch to fresh drawing. This costs a successful normal plan resume after a failed attempt, even when that attempt preserved the previous files.

Cost: a small recorded-input loader and lifecycle selection. No grandfather flag, new plan format or QA migration. Current saved pages, including already-appended pages, enter once in config/site-page order. Pending unplanned articles stay with the existing proposal/plan mechanism.

### Rejected options

- **O1. Continue replaying today's draw.** This is the failure itself. Its QA exclusions can prevent any pages being produced for an older valid recorded plan.
- **O2. Treat any ledger, `current_state: planned`, update cycle, or existing sitemap as completion.** Init precedes planning and already labels sites `planned`. Failed/interrupted planning can leave artifacts without a completed plan event.
- **O3. Grandfather pool minima, change the seed, or redraw only the missing sites.** These retain a second source of page identity and can bind fit to pages the repair will never consume.
- **O4. Recalculate every recorded count from live config.** Saved allocations already contain the answer. Proposal fits can also give appended pages a count different from the digest formula.

### Evidence

- **E1, operator:** `issues/chart/recorded-plan-fit/INTAKE.md`, reports #523/#524, and `issues/seeds/510-a-network-planned-before-the-462.md`, Observation. Reported failures are pool-size/draw failures on older recorded networks, not missing page plans.
- **E2, code:** `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts:boundFitInput` always invokes `previewSiteDraws`. `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:boundFactsInput` delegates to it, so a separate topic-facts workaround would duplicate the defect.
- **E3, code:** `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:loadSwapContext` hashes saved sitemap pages in config order. `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts:fitInput` needs all four page fields plus count. `pagesHash` currently covers only slug, display title and kind.
- **E4, code:** `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:SitemapPage` has optional `subject`, no count. `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:DilutorsFile` stores each slug's actual dilutor array. `readRecordedDilutorFits` and `.claude/skills/_shared/scripts/site-draws.ts:previewSiteDraws` use proposal-fit length for appended counts when present.
- **E5, code:** `.claude/skills/arch-plan-satellite-network/scripts/init.ts:runInit` creates the ledger with an init event and sites in `planned` state. `network-plan.ts:runPlan` appends network-wide `completed` only after `planSites` returns. Failures append `failed` with the failing site when known. `planSites` stages every site before final writes, but then renames files individually, so an interrupted rename pass can leave only part of the final plan.

### Pitfalls and what removes them

- **R1. A partial plan masquerades as a fresh or recorded one.** Separate init-only state from incomplete final artifacts, require completion plus complete page/count coverage, and report the missing site/file instead of drawing around it.
- **R2. A producer/consumer hash mismatch survives the fix.** Use the existing canonical `pagesHash` in both paths and prove that fit refreshed from saved pages is accepted by both openers.
- **R3. An old QA pool still blocks topic facts.** Keep the single `boundFitInput` dependency and exercise both fit and facts with the same undersized legacy pools.

### Questions the fork does not ask

**Q5. What guarantee is required for a process killed during a later replan?** The current ledger records completion after writes, not an in-progress transaction. An older successful event plus complete-looking files cannot prove that no unlogged later rename occurred. The proposed checks reject recorded failures and obvious incomplete state, but do not provide crash atomicity. Do not imply otherwise or add a journal incidentally.

**Q6. Is expanding binding semantics in scope?** The current pages hash omits subject and count even though fit reads them. Keep the existing hash compatible here unless changing that contract is explicitly taken. The omission is real, but fixing it would invalidate existing artifacts and require coordinated consumers.

## Q2: refresh citations without rebuilding frozen pools

### Pick, reason and cost

**D2. Make the existing research/build route lifecycle-aware: after D1 establishes a recorded plan, citation refresh builds and writes citations only.** Reuse the current citation observation validation, probe acceptance, fetched-title construction, provenance and frozen-file validation. Remove fresh-pool count planning and `parityGate` from that recorded-plan operation. Fresh research keeps the full pool build and its existing checks.

Use the existing citations discovery step as the explicit refresh entry, bypassing the whole-skill pool preflight for this operation. Search against the recorded subjects that need replacements. Preserve old frozen citation entries and append accepted new URLs, so widening does not remove URLs used elsewhere or require re-probing a dead retained source as a new candidate. The new observations must still pass the current probe rules. Re-freeze/check fit afterward and refresh topic facts because its citations binding also changes.

Cost: separating citation construction from the all-pools traversal and updating the existing discovery/finalize instructions. Prefer this lifecycle split over another standalone refresh script, flag or repair framework. A normal `OK` preflight is not authorization to skip an explicitly requested widening operation.

### Rejected options

- **O5. Only bypass the pools preflight in prose.** The actual build still constructs every pool, enforces every required count and redraws through parity.
- **O6. Enlarge every legacy pool before adding citations.** This makes an unrelated QA stock migration a prerequisite for replacing one dead URL and can alter future draw identities.
- **O7. Hand-edit citations or duplicate its builder in a repair script.** This bypasses or forks probe/title/provenance rules. Share the current producer's citation construction.
- **O8. Rebuild citations solely from newly found URLs.** This turns an additive widening into deletion of existing evidence and can invalidate unrelated uses.

### Evidence

- **E6, code:** `.claude/skills/arch-discover-providers/scripts/build-pools.ts:main` calls `planSites` and `expectedFiles` before choosing check/build. The build validates and constructs all files, requires all expected counts, runs scratch-root `parityGate`, then writes every built file. There is currently no citation-only operation.
- **E7, code:** Same file, `runCheck` rejects each frozen file below its expected need before parity. `expectedFiles` sums shared QA needs. `parityGate` calls `previewSiteDraws` before its update-cycle early return, so opening a cycle does not avoid the draw failure.
- **E8, code:** Same file, `assertCitationsAccepted`, `buildFiles` citation assembly and `checkPoolFile` already own probe acceptance, fetched titles, provenance, uniqueness and schema checks. These are the existing protections to retain, not reimplement.
- **E9, process:** `.claude/skills/arch-discover-providers/SKILL.md`, Process, and `subroutines/discovery/search-pools-citations.md`, Procedure, currently route through the all-pools check/build. `topic-facts.ts:boundFactsInput` includes the citations hash, so a successful additive refresh still makes old facts stale.

### Pitfalls and what removes them

- **R4. A citation-only fix still reads or checks old QA pools indirectly.** Branch before `planSites`/`expectedFiles` and before parity, not just before writes. Verify unchanged pool bytes and successful refresh with legacy pools below current minima.
- **R5. The operation accepts bad new sources or deletes retained evidence.** Validate new observations with the existing probe/schema rules, merge by URL, retain old entries and provenance, and atomically write the resulting citations file.
- **R6. The documented remedy cannot run from the blocked lifecycle state.** Give the runbook an explicit invocation of the existing citations step, followed by fit and facts refresh. Do not require re-entry at a blueprint phase that is unavailable.

### Questions the fork does not ask

**Q7. What resolves a new observation for an already-frozen URL?** My pick is retain the existing entry during additive widening and add only absent URLs. Refreshing existing titles or removing old citations is a separate operation, not needed here.

## Q3: no replacement after widening

### Pick, reason and cost

**D3. Keep the no-candidate refusal under the carried cap and reservation locks. Reuse the repaired citation/fit route, and make the refusal explain which constraint exhausted candidates.** Do not automatically remove the link, reinterpret null, or silently accept an over-cap URL. This chart can restore a usable repair route without guaranteeing that every citation pool has a valid assignment.

Cost: an irreducible shortfall still stops deployment. Minimal refusal details should distinguish the common eligibility intersection, already-linked exclusions, and cap exclusions, including actual carriers versus pending/same-run reservations. This needs no new persistent diagnostic artifact.

### Rejected options

- **O9. Raise or bypass the three-site cap.** This contradicts the carried rule and reintroduces the overlap the rebalance route repairs.
- **O10. Reserve only the eventual chosen URL.** This would reduce false scarcity, but contradicts the explicit pending-candidate and same-run reservation lock. Independent later choices would need new coordinated admission semantics.
- **O11. Replace per page instead of per site.** It can remove intersection scarcity, but the current idea/choice contract chooses one URL for all source pages. It needs page-scoped ideas/choices and changes downstream semantics, not just deletion of a redundant filter.
- **O12. Delete the dead link, or treat `dilutor_url: null` as deletion.** Null currently means rejection. Removal changes recorded counts, body rewriting, saved dilutors, manifest evidence, applied outcomes and drift handling. It is a new repair outcome, not removal of a single refusal.
- **O13. Choose one candidate mechanically before body judgment.** This releases unused reservations but can reject a repair that another offered URL would satisfy. The existing judge owns suitability.

### Evidence

- **E10, code:** `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:main` intersects eligibility across all citing pages, removes every URL linked on any citing page, applies `maySiteTakeUrl`, then reserves every remaining candidate before computing the next site. It halts before `recordSwapIdeas` if any set is empty. `rebalance-dilutors.ts:main` uses the same constraints.
- **E11, code and carried decision:** `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts:maySiteTakeUrl` permits reuse by an existing carrier even at cap. `projectedDilutorTally` includes saved carriers and pending candidates on open entries. `issues/chart/dilutor-overlap/forks/dilutor-overlap.md`, Taken K1/K2/K7, expressly locks these reservations.
- **E12, measured code probe:** Bun 1.4.4, read-only inline invocation of `projectedDilutorTally`, `admitDilutorUrls` and `maySiteTakeUrl`: A and B each carried by two saved sites; an early repair offering both reserves both at cap 3, leaving a later repair zero candidates. Actual choices early=A and late=B satisfy cap 3. Assertions passed. This proves reservation-induced starvation independently of missing citations. Separate disjoint page eligibility sets `{A}` and `{B}` also have an empty site-wide intersection without any cap pressure.
- **E13, code/tests inspected:** `write-satellite-content/test/predeploy-dilutor-swap.test.ts`, criterion 5, expects a later site to lose a candidate reserved by an earlier site's offered list. `scripts/update-units.ts:resolveDilutorEntry`, `scripts/finalize-network.ts:resolveCycleSite`, and `subroutines/units/dilutor-choice.md`, Unit: dilutor-choice, make null a `NO_REPLACEMENT_CHOSEN` rejection. `arch-plan-satellite-network/scripts/link-allocator.ts:applyDilutorSwaps` replaces URLs, not array entries/counts.

### Pitfalls and what removes them

- **R7. Every empty set is blamed on the cap.** Report the candidate counts at the existing filter boundaries. Actual saved carriers and reservations are different evidence even though both enforce the same admission rule.
- **R8. Widening each page to its count is mistaken for proving swap feasibility.** Inspect the common set across the actual citing pages and projected reservations. Per-page coverage alone does not imply a site-wide replacement.
- **R9. A refusal disappears but deployment still fails or recorded state disagrees.** Preserve the existing choice/outcome/count contract unless the operator explicitly reopens it. Removing the fresh redraw and unrelated pool gate is the simpler repair available within today's locks.

### Questions the fork does not ask

**Q8. Must the chart guarantee repair when a valid assignment exists but reservations hide it?** If yes, the existing K2/K7 lock must be reopened explicitly. The measured example shows that “more citations” and “a feasible assignment exists” are not equivalent guarantees. I would not add an allocator behind the lock in this chart.

## Q4: shared-QA stock

### Pick, reason and cost

**D4. Repair the dilutor route only. Preserve the pre-#462 recorded QA pages.** Shared QA titles/slugs remain shared. Cost: this chart does not remove that older content fingerprint. State that scope when reporting #510 delivery.

### Rejected options

- **O14. Redraw legacy QA pages as part of widening fit.** This changes the subject being repaired and conflicts with recorded-plan drift protection.
- **O15. Make a QA migration a prerequisite.** The #510 expected behavior explicitly accepts fit judging the recorded plan as an alternative. A page migration is unnecessary for the selected outcome.

### Evidence

- **E14, operator:** `issues/seeds/510-a-network-planned-before-the-462.md`, Expected behavior, accepts either disjoint QA planning or fit judging the recorded plan. The carried Destination selects the latter. `issues/chart/satellite-walk-unblock/forks/scope-split.md`, Taken, leaves the finite shared-QA stock for separate design.
- **E15, code:** `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:checkDrift` requires recorded sitemap page entries to remain equal and limits allowed dilutor differences to recorded swaps. `.claude/skills/_shared/scripts/site-draws.ts:previewSiteDraws` still calls `generateSitemap` with cross-site QA exclusions even in update mode.

### Pitfalls and what removes them

- **R10. Closing the repair report is presented as removing shared QA content.** Acceptance should prove unchanged saved sitemap bytes, successful recorded-page fit/facts refresh, and admission into the existing dilutor repair workflow. Do not claim disjoint QA stock afterward.
- **R11. Tests accidentally encode the current broken redraw as a requirement.** Keep fresh-network disjoint draw tests, but add a separate recorded legacy case that succeeds with shared QA pages and insufficient fresh-draw pools. Existing update-seed tests must continue testing the fresh preview where applicable rather than forcing all cycled networks through redraw.

### Questions the fork does not ask

**Q9. What closes #510?** Delivery evidence should name its repair-route outcome and explicitly leave shared-QA migration outside it. Its GitHub identity remains owned by the carried intake arrangement until that delivery is verified.

## Verification limits

Read-only inline assertions passed for reservation starvation, a feasible under-cap assignment, existing-carrier reuse, fourth-site refusal, and the current subject-hash omission. Existing related test code was inspected. No paid/live calls or fixture-writing test suites were run. No consumer-network artifacts were available to verify the precise exhaustion stage in #523 or #510. Only this return file was written.

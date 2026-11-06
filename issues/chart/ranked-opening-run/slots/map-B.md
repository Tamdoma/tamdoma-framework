# Seat B: ranked-opening-run territory map

Read date: 2026-11-05. Independent map. No other seat's map read.

## System

- F1. Stock: the network's earned provider ranking per city, plus the ranked selections actually printed across pages. The ranking is evidence, not a variation knob.
- F2. Flows: discovery builds geography rankings; planning assigns rank-placement pages and branded client links; prep supplies ranking and planned slug; writers choose a run; assembly and verify enforce that run; rendered audit locates the linked client item.
- F3. Broken loop: #544 permits later windows but creates no assignment producer. Writer defaults survive downstream checks. Worse, client rank 1 + mandatory client inclusion + contiguity mathematically forces start 1. Repairs enforce the same constraint and reproduce the defect.
- F4. Existing truth checks already catch changed order, false numbering, absent client links and misplaced links. Another diversity judge cannot make the forced linked-page output feasible.

## Material forks

- D1. Which constraint changes on linked pages? Pick an ascending selection of earned ranks that may omit intermediate providers, preserving the client in its own earned-rank item. Remove contiguity, never change ranking.order. This preserves the rank placement's existing purpose while making different following providers possible.
  - O1. Change only run length. Cheapest, but every length >=4 preserves the reported opening four. Shortening lists merely to evade comparison hides the defect and reduces useful content. Reject as the systemic fix.
  - O2. Remove mandatory client inclusion and permit its one branded link in methodology outside the selected run. Keeps native contiguous Markdown and has lower rendering cost. It changes what a rank placement means, requires planner hints and all location checks to agree, and invites a promotional paragraph detached from the compared providers. Reject while preserving existing rank-placement functionality.
  - O3. Remove contiguity, keep inclusion, ascending earned ranks and honest displayed ranks. Pick. Cost: a deliberate sparse-rank representation plus shared locator/indexing changes in assembly and rendered audit. Current Markdown cannot represent this by changing source list numbers. Risk: omitted ranks can imply an unsupported subject-specific recommendation. Explain selection scope without inventing fit facts.
  - O4. Move every rank link to home/footer or alter city ranking to manufacture difference. Reject: loses the requested placement or falsifies earned ranking. Shared client rank 1 itself remains legitimate repetition.
- D2. Who owns the displayed selection? Pick one deterministic producer at content prep, projecting a concrete selection into writer and repair briefs. Non-link pages can still use contiguous later windows; linked pages need D1's feasible selections. Operate across the network's ranked pages, including peers, rather than letting each writer independently choose rank 1.
  - O5. Leave selection entirely to writers with stronger prose instructions. Low cost, but repeats #544's unowned planning decision and makes reruns unstable. Reject.
  - O6. Derive selection once from existing network/page identities and available earned ranks, preserving peer selections when repairing only affected pages. Pick. Cost: inspect peer inputs and thread the selection through existing brief schemas and repair inputs. Do not add a second selection derivation in verification. A page count beyond available distinct useful selections must permit honest repetition, not invent providers or lower list usefulness.
  - O7. Add a network opening-run gate or LLM judge. Reject under the no-new-judge signpost. A rejection loop without a feasible producer repeats repairs forever. Existing checks should validate the produced selection's function and rank truth, not an arbitrary uniqueness quota.
- D3. How do written networks repair? Pick the existing prep/content-verify/repair route with a reader-side derivation when a stored brief predates the selection field. No client .spec edits or migration command.
  - O8. Derive current selections from existing network records on rerun, then use existing page repairs to regenerate affected bodies. Pick, subject to a full rerun proof. Cost: both normal and repair briefs must carry the same selection, and completed-unit status must not suppress necessary rewrites.
  - O9. Patch published bodies directly or require a new repair command. Reject: bypasses writer evidence and generation hashes, duplicates lifecycle machinery, and leaves older networks stranded.

## Practitioner questions, pitfalls and proof

- Q1. Which sparse ranked representation can the existing Markdown and renderer pipeline carry truthfully with the fewest changes? A real local call with installed markdown-it and assembly's html:false setting rendered source 1,3,5 as a plain three-item <ol>, therefore visible 1,2,3. Simply relaxing validation would publish false ranks. Prove the chosen representation through final rendered HTML before handoff.
- Q2. What counts as an opening run when there are fewer than four entries or too few providers for distinct useful selections? The intake reports four names, not a universal uniqueness quota. State the feasible guarantee and accepted shared-client prefix explicitly.
- Q3. Can selection scope be explained from existing facts and subject without claiming missing specialty evidence? Avoid unsupported filtering by topic, fabricated city differences, rotation of earned ranks, and padding singleton lists to satisfy a metric.
- Q4. Does a completed written network actually enter repair after the new derivation? Prove via real prep and content-verify entry points, not only unit-level findings. Include an unchanged rerun, peer preservation, client rank 1 and a middle-ranked client.
- A1. Required functional proof: linked pages with the same city order print different useful provider selections while their one branded link remains in the client's true-rank entry. Wrong ranks, reversed selections, missing client and wrong-item links still fail existing checks.
- A2. No external service operation is required by this fix. The external-operation proof-call requirement is therefore not triggered. Local renderer proof above was executed, not inferred.

## Evidence

- E1. Operator tier: INTAKE.md, Source: operator door pane t3k 2026-11-05. Systems thinking, remove redundancy, preserve functionality, full autopilot. Intake's six-of-eleven report is agent observation, not independently reproduced here.
- E2. Operator-delegated decision tier: forks/signposts.md, Taken, and prior issues/chart/ranked-provider-lists/forks/ranked-data.md, Taken. No rank fabrication or new judge, no client .spec, repair on rerun. These are A's recorded picks, not verbatim operator claims.
- E3. Better-than-training, inspected code: .claude/skills/arch-discover-providers/scripts/build-providers.ts, validateProviders/compareRanked. Order is a provider permutation validated against numeric evidence and tie rules. Selection must not mutate it.
- E4. Better-than-training, inspected code/instructions: .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts, planSitePlacements; scripts/link-allocator.ts, allocateSiteLinks; anchor-allocation.md, One Link Per Site. Review/comparison sites receive rank placement, one branded link, and an explicit client-item-only context hint.
- E5. Better-than-training, inspected code: .claude/skills/write-satellite-content/scripts/prepare-briefs.ts, siteInputs/briefJson/main. Brief contains geography, client name and planned slug, no assigned selection. Brief bytes enter the request fingerprint. Rerun writes alone do not prove completed bodies regenerate.
- E6. Better-than-training, inspected instructions/code: .claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md, LLM Template/Validation; scripts/assemble-page.ts, assemble ranked block; subroutines/targeted/repair-links.md, ranked repair bullets. Current contract requires contiguous true ranks and client inclusion on the planned page.
- E7. Better-than-training, inspected code: .claude/skills/_shared/libraries/ranked-list.ts, rankedListItems; .claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts, evaluateClientLinkPlan. Locator returns start plus item array; rendered client lookup uses client rank minus start. Both assume no gaps.
- E8. Better-than-training, inspected code: .claude/skills/write-satellite-content/scripts/verify-network.ts, checkPage/repeatFindings. Page truth goes through runReviewPageChecks; existing network floor compares normalized sentences, not an assigned provider selection. No justification for another judge.
- E9. Better-than-training, inspected historical contract: issues/closed/ranked-provider-lists/ranked-list-window/brief.md, Done-criteria; design.md, Leaf architecture. #544 explicitly retained client inclusion and excluded omission inside a run, so D1 is an intentional contract change.
- E10. Practitioner/executed local proof: node imported installed markdown-it, html:false/linkify:false, rendered source list 1/3/5. Output contained no li value attributes. All evidence above read or executed 2026-11-05. No external practitioner consultation or model-knowledge claim substitutes for these records.

## Fog

- F5. The reported 248-page network and its current provider count were not inspected. Under the no-client-.spec lock, selection capacity and the exact six-page symptom remain intake evidence.
- F6. A sparse-rank representation has not yet been chosen or proven through the full renderer. D1's implementation cost remains material. Do not hand off a plan claiming that changing Markdown ordinals solves it.
- F7. Complete repair routing and rendered provider-number citation behavior for sparse ranks remain unproven. Inspect the existing contracts before adding fields, special cases or another check.

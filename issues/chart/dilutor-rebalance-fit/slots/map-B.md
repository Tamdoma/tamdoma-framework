# Seat B territory map: dilutor-rebalance-fit
Read: 2026-11-04. Independent map. No other seat's map read.

## Material forks
Q1. Where does page-specific replacement belong?
O1a. One idea per (site, page, old URL). Reuses scalar choices/outcomes, but changes selector keys, IDs, pending skips, rejection comparisons, source selection and overlap coverage. A naive split silently loses lists [E3, E9].
O1b. One (site, old URL) idea carrying per-page candidate/choice rows. Keeps existing parent identity and pending reservations, while allowing unrelated pages different destinations.
O1c. Keep the intersection and widen fit. Smaller diff, but cannot solve disjoint legitimate page sets. It invites weak fit judgments to satisfy the wrong constraint.
D1. Pick O1b. Remove the shared-destination requirement at its source. Cost: coordinated candidate, choice and outcome contracts across ledger schema/types, preparation, resolver, finalize and verify. Project each page's choice into the existing scalar swap repair input where possible [E4, E5].
R1. O1b must bind an exact source set and resolve partial/null rows explicitly. Otherwise one successful page could mark the parent applied while other pages still carry the old URL. O1a needs equivalent completeness across sibling ideas.

Q2. What consumes replacement capacity?
O2a. Treat every page row as an independent, disjoint candidate demand. Easy adaptation, but two pages eligible only for the same replacement can falsely exhaust despite needing one new carrier.
O2b. Charge each distinct (site, replacement URL) once. Permit reuse within the same parent idea when eligible on each page, preserving disjoint candidate reservations between different parent ideas and existing pending ideas.
O2c. Raise the three-site cap or stop reserving offered URLs. Forbidden by the brief and would admit networks verify currently rejects.
D2. Pick O2b. The cap measures sites, not page references [E3, E6, E7]. Cost: prove allocation completeness with grouped page demands. Simply raising the current flow edge capacity would allow multiple new sites to spend one slot incorrectly.
R2. Reserve every offered URL under the projected tally, not just eventual picks. Keep saved carriers counted until the replacement completes. Reuse cannot excuse a fourth site, and a genuinely impossible assignment must still halt before a ledger write.

Q3. What happens to existing cycles and choices?
O3a. Read legacy scalar records as a shared choice over their original sources, using their original candidate list and bindings. New records express page choices.
O3b. Require a fresh network, manual artifact edits or a migration command. Less reader work, but strands the blocked recorded networks and conflicts with the session's removal preference.
D3. Pick O3a. Normalize at the existing reader boundary, not through a second repair command. Cost: legacy and page-choice contract cases, pending reservation handling, and rejected-choice comparison by page assignments rather than a flat list.
R3. Preserve existing IDs and outcomes. A changed candidate/source binding must invalidate a stale choice. An old pending parent cannot suppress genuinely uncovered sources forever, and one pending page cannot count as complete site/URL coverage [E2, E4, E6].

Q4. Where should authorized link changes be accepted?
O4a. Let review compare against the exact target multiset produced by recorded, validated page swaps.
O4b. Finish writer swap repairs before review records its baseline. Keeps the checker strict, but requires a concrete re-entry route that actually runs the writer before content-review. Today's documented re-entry runs the review first [E8].
O4c. Ignore link_targets_changed for satellite, trust prose/manual briefs, or re-record the baseline after edits. These hide unrelated changes.
D4. Pick O4a for the documented route. Use cycle/idea identity, the validated choice, exact page membership and source-body binding to derive allowed substitutions. Preserve all unrelated targets, counts, sentinels and titles. Cost: narrow swap context at the review boundary and alignment of lane instructions.
R4. A pending candidate list alone authorizes no target change. Verify's repair brief can project a validated pending choice as applied before the ledger outcome changes, so checking only ledger status is insufficient [E5]. Repeated links and several swaps on one page require exact counts, not set subtraction.

Q5. How should exhaustion be explained?
O5a. Keep "widen fit first" for every failure. Cheap, but repeats an operation that cannot fix reservation or intersection constraints.
O5b. Report page/old-URL identity and counts after fit, linked exclusion, capacity and reservations. Recommend pool/fit refresh only for actual page-level shortage, preserving the existing refresh sequence.
D5. Pick O5b. Update the two existing remedy paragraphs and halt details. Cost: diagnostics must distinguish missing fit rows from a valid empty set. Do not expand into repairing initial network-plan allocation.
R5. Per-page eligibility still does not guarantee simultaneous capacity or body suitability. Keep genuine no-candidate halts and the judge's null outcome. No automatic deletion/removal outcome is implied.

## Practitioner questions and proof needs
Q6. Can a valid choice omit or add a source page? Current isValidChoiceFile checks every supplied source but does not compare against an expected complete source set [E4]. New page choices need exact coverage of the recorded affected pages.
Q7. What is the parent outcome when one page chooses null or a source body changes after another page is repaired? Pick whole-parent completion only after every required source is resolved, with deterministic reruns and no applied outcome for partial coverage.
Q8. Prove disjoint page sets, shared replacement on two pages, two old URLs on one page, competing sites at capacity, old scalar pending/rejected/applied records, source-set changes, stale hashes, reruns, and an authorized swap plus one unauthorized target edit.
X1. The proposed fix needs no new external API operation. Citation discovery/probing remains the existing optional shortage remedy. No provider, GitHub or client-network write was performed. Any later proposal that adds an external operation needs its real proof call before handoff.
X2. Read-only Bun proof calls executed against selectSwapCandidates and compareLane [E9]. No fixture files, client .spec files or production state changed.

## Evidence
All entries read 2026-11-04. Paths relative to repository root unless absolute.
E1. Operator tier: issues/chart/dilutor-rebalance-fit/INTAKE.md, Observation/Workaround. Reports 13 residual pairs and review rejection. Reported production behavior, not independently replayed.
E2. Operator-context tier: issues/chart/dilutor-rebalance-fit/forks/signposts.md, Taken. These are A's autopilot picks, explicitly not operator quotations. Brief separately locks cap and client .spec edits.
E3. Better-than-training, inspected code: .claude/skills/write-satellite-content/scripts/{rebalance-dilutors,predeploy-dilutor-swap}.ts main; dilutor-opener.ts selectSwapCandidates/passOneMatching. Both intersections, site/URL keys, site-wide pending skips, capacity and disjoint reservation rules confirmed.
E4. Better-than-training, inspected code: .claude/skills/write-satellite-content/scripts/update-units.ts ChoiceFile/isValidChoiceFile/resolveDilutorEntry; finalize-network.ts resolveCycleSite. One destination and judged-source list drive every page swap and the applied outcome.
E5. Better-than-training, inspected code/process: .claude/skills/write-satellite-content/scripts/verify-network.ts repairBrief/applyDilutorResolutions; subroutines/units/dilutor-choice.md Unit and targeted/repair-links.md Draft conversion and swap repairs. Validated pending choice projects into an applied page repair, with assembly count and anchor guards.
E6. Better-than-training, inspected code: .claude/skills/write-satellite-content/scripts/verify-network.ts main overlap accounting and updateFindings. Overlap pending coverage currently keys site/old URL; applied checks follow recorded slugs.
E7. Better-than-training, inspected historical contract: issues/closed/recorded-plan-fit/fair-share-candidates/brief.md Done-criteria; recorded-citation-refresh/brief.md Done-criteria; issues/chart/recorded-plan-fit/forks/recorded-fit.md Taken. Exact matching, pending disjointness, carrier reuse and recorded refresh order are prior commitments.
E8. Better-than-training, inspected code/process: .claude/skills/write-review-copy/scripts/check-review-edit.ts satelliteBody/comparePage/compareLane; subroutines/lanes/satellite.md Process/Exit; SKILL.md Step 3/Step 6; .claude/workspaces/seo/satellite-network/runbook.md Commands/Rework. Review preserves every target and re-entry uses the retained writer handoff.
E9. Better-than-training, executed local proof: two selector inputs sharing site/old URL with disjoint singleton pools produced one output list and no exhaustion. compareLane produced link_targets_changed for a single old-to-new substitution.
E10. Practitioner tier: none independently obtained. Model-knowledge tier: D1-D5 recommendations and future-risk judgments are consultant reasoning from E1-E9.

## Fog
G1. Live ayang network artifacts, current deployed carriers and operator workaround state were not inspected. The reported 38 repaired pages and their bindings need client-side acceptance after the framework fix.
G2. Grouped capacity matching may require a different formulation to retain the previous guarantee that every feasible assignment is found. No implementation or complexity proof is claimed here.

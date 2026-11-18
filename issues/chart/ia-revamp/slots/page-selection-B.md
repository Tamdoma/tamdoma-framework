# Page selection: blind notes, B

Sources accessed 2026-11-15. P17–P22 were supplied by the door; no paid calls made.

## Q1. Service pages

### Pick, reason and cost

Start from the services the client actually offers, generate plausible primary queries and compare close alternatives. Use search volume as a demand signal and same-page organic URL overlap, especially top-ranked results, as evidence of shared intent. The agent decides whether a useful distinct page is justified or a service belongs on a related page. Show the candidate, volume including unavailable, overlap counts and ranks, and rationale at IA review. Treat client exceptions as constraints subject to the operator's stated page-selection rules. Cost: volume research, SERP comparisons and judgment per potentially overlapping pair. Reuse `.claude/skills/arch-create-ia/subroutines/mapping/plb-locations.md`, PLB-2 and Keyword Assignment, for service mapping, and `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`, `findKeywordDuplicates`, for the existing exact-query gate. Extend the mapping step and gate; neither currently clusters SERPs.

### Rejected

- Every service automatically gets a page: reuses PLB-2's current one-service-per-page rule, but contradicts the operator's request to compare related services.
- Merge only when volume is zero or unknown: reuses no existing volume threshold; close queries with measurable demand can still share intent. Null in P17 is unreported, not zero.
- Fixed overlap cutoff as a mandatory decision: scripts can count as in `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md`, Step 2c, but there is no proved universal cutoff, and S5 gives judgment to the agent. Use a visible starting reference of 3 shared URLs in top 10, not an automatic merge, alongside top-3 overlap and result types. Adjust to actual result count.

### Evidence

Practitioner: Joshua Hardwick, Ahrefs, [keyword clustering](https://ahrefs.com/blog/keyword-clustering/), 2023-10-31, groups similar result pages while treating middle cases as judgment. Practitioner: [SerpDad's clustering guide](https://serpdad.com/blog/how-to-cluster-keywords/), accessed 2026-11-15, proposes 3/10, an operational reference rather than a validated universal threshold. Primary: Google Ads, [historical metrics](https://developers.google.com/google-ads/api/docs/keyword-planning/generate-historical-metrics), accessed 2026-11-15, describes average and approximate search counts. P22's mouse/mice 5/8 versus mouse/rat 0/8 are examples only; P17 volume buckets are not exact demand.

### Pitfalls and removal

- Domain or breadcrumb matches distort overlap: count resolved page URLs, preserve ranks, deduplicate and show denominators; never treat directory pages or same-domain different URLs as identical.
- Chained pairwise matches can merge distinct services: assess each candidate against its proposed target page, intent and actual offering, rather than transitive grouping alone. Check exact query ownership with `findKeywordDuplicates`.
- Null volume or thin SERP: mark unknown and stop affected decisions for an alternative query or operator waiver, consistent with S3; never equate null with zero.

### Question

How should an operator “always page” exception interact with a finding that two pages answer the same query, given `.claude/skills/arch-create-ia/kit/contracts.md`, Keyword Ownership?

## Q2. Geo and service-location pages

### Pick, reason and cost

Apply the same evidence and judgment to each genuinely served geography and service-location candidate: compare its city-qualified query against plausible existing service and location page queries, with searches issued from the actual client location. Create a separate page only where it answers a sufficiently distinct local need and can offer substantiated local value; otherwise serve it on the best existing page. Keep GBP landing pages required by the location decision separate from optional SEO page proliferation. Cost: more queries and location-specific facts. Reuse `.claude/skills/arch-create-ia/subroutines/mapping/plb-locations.md`, PLB-3 and Keyword Assignment, and `mapping/sab-service-areas.md`, SAB-2 and SAB-4, replacing their fixed heuristics with the same evidence-based choice; preserve `.claude/skills/arch-create-ia/kit/contracts.md`, URL Rule.

### Rejected

- One page per city/service Cartesian product: reuses current PLB-3 SERVICE-LOCATION shape, not a demonstrated requirement for each pair. It risks low-value duplicate pages.
- One county or one page for every area by default: reuses SAB-2's county rule, but fixes the answer before checking actual queries and intent.
- Assume city terms and a device location are equivalent: P18–P22 show bare organic results remained non-local even at office coordinates, while city-qualified terms returned local results in the tested city.

### Evidence

Practitioner: Elizabeth Rule, [localized SERPs and service-area pages](https://searchengineland.com/localized-serps-traffic-leads-service-area-pages-440129), 2024-05-03, reports a shift toward city-specific pages and recommends real local detail. Primary: Google [doorway abuse](https://developers.google.com/search/docs/essentials/spam-policies), accessed 2026-11-15, identifies substantially similar city pages that funnel users as an abuse example. P22 covers one city and day, not a universal city-keyword rule.

### Pitfalls and removal

- A SERP showing different local businesses alone can make identical intents look different: inspect result page purpose and local usefulness as well as overlap. No cross-office comparison should imply the search occurred at a customer's address.
- GBP location obligation disappears into an SEO cluster: retain the confirmed landing-page rule and apply selection only to optional pages.

### Question

For a service area far from every branch, does the operator still require the nearest client's actual office coordinate for its search, even if it is less representative of customers in the target city?

## Q3. Calls, step, output and check

### Pick, reason and cost

During IA service and location mapping, batch Ads search-volume inputs for offered-service and city variants by relevant office area, then organic SERPs only for related candidate pairs. SERP requests use the client's actual office coordinates and city-qualified phrases when the test supports them. Record exact query, location, device, date, raw-answer reference, returned organic rank and resolved URL, volume or unavailable, and agent decision. Feed resulting queries into the existing tree and page plan; retain the existing blocking duplicate and page-plan checks. Add a volume command as a thin endpoint-specific command using `integrations/dataforseo/commands/business-info.ts`, `businessInfo`, and `integrations/dataforseo/shared.ts`, `runPaidBatch`; existing `integrations/dataforseo/commands/serp.ts`, `serp`, already accepts `location_coordinate` and `resolve_goto_urls`. Existing YAML output and check pattern: `.claude/skills/arch-create-wireframe/kit/contracts.md`, Section Source Sidecar Contract, and `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`, `runGate`. No existing overlap counter was established; an adapted counting script is needed, with model judgment and fixtures. P17 cost $0.09 for 16 keywords; P18 cost $0.032 for 16 SERPs.

### Rejected

- Compare live `goto` URLs, breadcrumbs, or domains: P18 returns Google redirect URLs and truncated breadcrumbs can falsely split a page. These are not reliable page identities.
- Queue as the assumed ready-made solution: P21 returned real URLs but no current queue command is listed in `integrations/dataforseo/README.md`, Commands. A queue command would require additional polling behavior; use only if the existing live option fails proof and a framework-compatible implementation is established.
- Scrape every possible pair: reuse the same SERP response for each query and compare only plausible related candidates; `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`, `findKeywordDuplicates`, already checks the complete final list for identical phrases.

### Evidence

Primary: DataForSEO [task_get advanced](https://docs.dataforseo.com/v3/serp-se-type-task-get-advanced/), accessed 2026-11-15, documents `resolve_goto_urls`; it does not prove the live command's option works in this project. P21 returned resolved URLs with a 40-second wait; P18–P20 did not establish the `resolve_goto_urls: true` live outcome.

### Pitfalls and removal

- Redirects remain unresolved or fields missing: reject the affected comparison, never count `google.com/goto` or truncated breadcrumbs as page URLs. Verify a live response before adopting the path.
- Paid spend grows with candidates: show planned tasks and cost cap before calls, reuse answer fingerprints, and use the existing `runPaidBatch` cap and manifest; do not assume Ads data is free.

### Question

Proof that changes the pick: run one capped `serp/google/organic/live/advanced` task for `mouse exterminator buffalo ny`, client's office coordinates, depth 10, `resolve_goto_urls: true`; inspect URL fields, task cost and latency against P21. If still unresolved, determine whether the approved queue pattern exists before adding it. No call was made.

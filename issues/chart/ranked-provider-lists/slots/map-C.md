# Map C: ranked-provider-lists (#539, #544)

Read 2026-11-04. Both reports hang off one producer (`build-providers.ts` `rankWithOverride`) and one reader (`content-weaver-contract.ts` `parseRanking`). The prior chart (sameness-contracts, Taken Q1 2026-11-02) chose "frozen dossiers are fixed as data by adding `label`"; this session's 5a forbids client data edits and 2a demands a reader fix, so #539 is that pick colliding with the new signposts.

## 1. Material forks

F1 (#539) How does a label-less custom-criterion dossier load without printing the key and without a client edit?
- O1 (pick): reader derives the label from the criterion's leading snake_case identifier (`treatment_menu_breadth` -> "treatment menu breadth"); a stored label equal to the raw criterion key counts as absent; halt stays only when the criterion has no identifier head. Producer keeps requiring `label` on `operator_ranking`. Reason: 2a, removes the hand-edit route and repairs every frozen network on reassembly. Cost: `parseRanking` + `validateDossierRanking`, a few tests, two comment lines; no new file.
- O2: keep the halt, document the hand edit (prior Taken). Breaks 5a, strands sun-aesthetic now.
- O3: relabel command writing `providers.json`. 2c; a reader fix exists, so rejected.
- O4: a per-network label sidecar read at load. New client data plus a second label authority (B's prior dissent); rejected.
Note on the prior rejection of "humanize the key": it was rejected while hand-editing was the accepted repair. With 5a that repair is gone, and the identifier head is plain words, deterministic, and never a sentence.

F2 (#539 live pages) How do the 14 built bodies that print the raw key get repaired through the lane?
- O1 (pick): nothing extra. After F1-O1 the derived label changes, `assertMethodologyNote` (`prose.includes(label)`) refuses exactly the bodies that print the key, and content-review routes them to repair-review. The refusal set equals the defect set.
- O2: a body scan for `snake_case` or code spans in public prose. New prose pattern (4b); rejected.

F3 (#544) What may change when cities share the earned head?
- O1 (pick): remove the two formulas in `page-kind-topn_list.md` and its checks: (a) the list is a contiguous slice of `ranking.order` starting at any rank, numbered with its true ranks (`<ol start>` = first item's rank; assembly checks start = index+1 instead of `'1'`); the planned top-N page's slice still includes the client's item with the link. (b) locate the ranked list structurally (the `<ol>` whose items name providers of `ranking.order`) and drop the "ends in ranked list" heading rule. Rank order is untouched (3a). Reason: both formulas are producer-side prescriptions; the structural locator is a structured record deciding (4a). Cost: `page-kind-topn_list.md`, `assemble-page.ts` prefix/start check, `_shared/libraries/ranked-list.ts`, `link-payload-core.ts` `evaluateClientLinkPlan`, `check-link-payload.md`, fixtures `two-geo-topn.body.md`, `best-tucson-hvac.body.md`.
- O2: only (a), keep the heading lock. Cheaper; leaves the heading footprint #544 names.
- O3: per-geography `operator_ranking` or criterion choice per city. Criterion shopping, rejected by all four seats before; still rejected.
- O4: no change; the identical head is true data. Honest, but the operator rebuilt once to clear it and will reject again.

F4 Does F3-O1 touch a lock? Yes: archetype-templates heading-repeats Taken ("ranked list" ending stays because of the locator). Its only stated reason is the locator; F3-O1(b) removes that reason. A decides whether the lock is reopened; if not, F3-O2.

## 2. What each option could break or invite

- F1-O1 invites criteria written as sentences with no identifier head: they still halt, which is the right signal. A label equal to the key is reinterpreted, so a producer that ever wrote `label: criterion` on purpose changes output; `build-providers.ts` never does.
- F1-O1 changes the label every ranked page must contain, so any network prepared between 2026-10-21 and 2026-11-03 with a custom criterion gets its ranked pages refused on next reassembly. That is the repair route, but the leaf must state it so the walk is not read as a regression.
- F3-O1(a) widens accepted numbering starts. The failure signal kept is "printed number equals true rank". A writer can still pick the same window on every page; no formula forces it any more, which is all 3a permits.
- F3-O1(b) risks mis-locating when a body holds another `<ol>` of provider names (a comparison page's second list). Scope the locator to topn_list bodies, and halt `ranked_list_section_missing` when zero or more than one `<ol>` matches.
- Any option leaves the four-name head wherever the writer starts at rank 1; only data (city-specific observations) changes the head honestly.

## 3. Practitioner questions, pitfalls, external operations

- Q1: is the sun-aesthetic criterion the whole sentence (`treatment_menu_breadth: number of 20 fixed ...`) or just the key? The reporter elided it. If the sentence is the criterion, only the identifier head may become the label; a humanized full string would force a verbatim sentence into every methodology note.
- Q2: are briefs with a stored raw-key label (prepared 10-21..11-03) still live anywhere? `prepare-briefs.ts` stores `provider_context: inputs.geography` after `parseRanking`, so assembly reads the stored label first. F1-O1's "label equal to key counts as absent" covers it; without that clause the reader fix misses baked briefs.
- P1: `generate-sitemap.ts` `loadProviderOrder` validates with `providers.schema.json` where `label` is optional; it never needs the label. No change there.
- P2: `sourcedProperNouns` feeds the label through `runEntries`; a lowercase derived label adds nothing, so no allowlist drift.
- P3: `assemble-page.ts` falls back to `order[0]` as client when `client_name` is absent; untouched by either fix.
- External operations: none. Deterministic tests only (`write-satellite-content/test`, `arch-discover-providers/test/build-providers.test.ts`, audit fixtures). No paid launch, no network call.

## 4. Evidence

- better-than-training, 2026-11-04: `content-weaver-contract.ts` `parseRanking`, `validateDossierRanking`, `sourcedProperNouns`, `assertMethodologyNote`, `runReviewPageChecks`; `DossierRanking.label?`.
- better-than-training, 2026-11-04: git `3fabcbead7` (2026-10-21, reader derived label = criterion for custom keys) and `f3ad7b6d3d` (2026-11-03, fallthrough replaced by halt, naming #528). The halt is the #539 cause; the fallthrough was the #528 cause.
- better-than-training, 2026-11-04: `build-providers.ts` `rankWithOverride` filters one network-wide evidence list by the city's provider names and sorts; identical heads follow when cities share providers. `buildProviders` requires a nonblank label only on `operator_ranking`; default route writes "Google rating".
- better-than-training, 2026-11-04: `page-kind-topn_list.md` Duties ("contiguous run of `ranking.order` from rank 1", heading "ends in the words ranked list"); `assemble-page.ts` topn_list block (`start !== '1'` -> `ranked_list_numbering`); `_shared/libraries/ranked-list.ts` `isRankedListHeading`.
- better-than-training, 2026-11-04: `prepare-briefs.ts` `provider_context: inputs.geography`; `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `loadProviderOrder`; `arch-discover-providers/schemas/providers.schema.json` ranking (label optional, pattern `\S`).
- better-than-training, 2026-11-04: `.claude/workspaces/seo/blueprints/satellite-network-v2.md` `entry_phases` excludes network-research, confirming no sanctioned relabel phase.
- operator/prior-chart, 2026-11-04: `issues/chart/sameness-contracts/forks/ranking.md` Taken Q1-Q3 and standing dissents; `archetype-templates/forks/heading-repeats.md` lock (cited there, not reopened by me).
- model-knowledge: Markdown `<ol start>` is the only native way to number a list from k; gapped ranks need prose, so subsequences (not slices) were not proposed.

## 5. Fog

- Whether `test-audit-satellite-network` `check-cross-site-content-overlap-deferred` would ever flag identical list heads; it is deferred and I did not read its body.
- Whether any client network other than sun-aesthetic holds a custom criterion without label; only the two reports are known.
- Whether the operator accepts "treatment menu breadth" as public wording, or wants a label they chose. Under 5a the only operator-authored route is a new discovery run.

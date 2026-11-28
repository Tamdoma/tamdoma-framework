# Final-shape check C: office-page-choice

Disagreements only. Each marked correction otherwise gives its stated result in the code as proposed.

## D1 The split has a hidden dependency: `office-pages-list` is not safe alone on its main path

Proposal line: both leaves independent, no blocked-by, each proof stands alone.

Evidence: leaf 2 carries fork pick 2a, whose normal use is the choice made at the IA checkpoint over reads that already exist (fork `## Taken`, 2a; `## Findings`: "the late path (2) is the main path, not an edge"). On that path, a dropped service that shares a saved read (homepage-term case, fork `## Findings`) stays frozen in that read's `pages` (`competition-reads.ts:buildRead`, copied by `buildReport`; loaded by `ia-plan.ts:readInputs`). Leaf 2 leaves `ia-plan.ts:cityBand` and `suggestionsDue` untouched, and they find that read through `readHolding` on a constructed key, so the ghost page still supplies merge evidence and a title suggestion. Only leaf 1 removes it. Leaf 2's proofs (Buffalo replay, IA hand fixture) use reads saved under the filtered phrases, so none of them can see this state: the dependency is hidden from leaf 2's own checks, not absent.

Consequence: if `office-pages-list` lands first, the feature ships with its main revision path silently wrong in the shared-read case. Make `office-pages-list` blocked-by `read-pages-from-plan`, or give leaf 2 a proof with a pre-existing saved read over a dropped service, which fails without leaf 1 and forces the order.

## D2 The `planReads` mechanism names only one of the two cap slices

Proposal and fork `## Taken` binding mechanisms: "`planReads` fills the read cap from services whose city page is in `phrases.pages`."

Evidence: `competition-reads.ts:planReads` slices `office.services` twice from the same ranked list: the read slice and the `service_limit` slice (`limitNeeds`). Changing only the read fill leaves a listed service ranked past 10 in the full list but inside the cap of the paged list in both sets at once: read, and also `service_limit` unread. `buildReport` then counts that page in `unread_pages` (`pageCounts(plan.unread)`) while an ok read holds it, and `ia-plan.ts:unreadReason` checks the planned unread list first. Leaf 2's proof service "ranked past 10 at an office" is exactly this case, but the proposal does not state that its assertions cover the unread set.

Consequence: the binding mechanism should say both slices derive from the paged service list, and leaf 2's Buffalo proof should assert the listed past-10 service is read and not in reads-plan `unread` or `report.yaml` `unread_pages`. Without that, an implementation matching the written mechanism passes review while `report.yaml` contradicts itself.

## D3 One-city refusal must key on presence of the list, including `[]`

Proposal line: leaf 2 refusals "(one distinct office city over all GBP offices, unknown or repeated service)"; fork pick 4a refuses on one office city.

Evidence: the same proposal keeps `office_pages: []` as present-and-empty meaning hubs only. On a one-city business there are no hubs (`keyword-research.ts:buildPhrases`, `cityOffices.length > 1` gate), so a present `[]` there drops every service page on the site, worse than a non-empty list. A refusal written as "list is set and non-empty" passes it. Nothing in the proposal states which form the refusal takes, and leaf 2's proofs test `[]` and refusals separately, never `[]` on a one-city business.

Consequence: name presence (key present in `overrides.yaml`, carried as present in `plan.yaml`) as the refusal trigger in leaf 2, with a one-city `[]` refusal case in its proof.

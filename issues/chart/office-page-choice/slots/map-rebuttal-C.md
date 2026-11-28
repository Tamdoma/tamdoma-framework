# Rebuttal C: office-page-choice merged map

Disagreements only.

## R1 The frozen-read reachability check is wrong

Merged line: a saved read holds two service pages only via two pins naming the same term, "not reachable in normal use."

Evidence: the leak needs a dropped page plus any surviving page on one saved read, not two service pages. Three pin-free paths:

1. A general service matching the GBP category. `buildPhrases` sets the `city/<city>` page query and the home query to `homepage.term` (`keyword-research.ts:buildPhrases`, the `pages` construction), and `localHeadTerm` can pick a bare provider term equal to that term as a service's head. `planReads` then merges `home`, `city/<city>` and `city/<city>/<service>` into one candidate by read id (`competition-reads.ts:planReads`, the `candidates` reduce). Drop that service and the read stays planned for home and the landing, with the dropped page frozen inside it.
2. Slug collision. `readId` slugifies place plus query (`competition-reads.ts:readId`), and `slugify` collapses every non-alphanumeric run to one dash (`keyword-research.ts:slugify`). Two distinct head terms differing only in punctuation or spacing share one read id and one saved read, with both services' pages merged.
3. Pins are not abnormal use. They are the documented operator mechanism in the same `overrides.yaml` the merged map picks as the choice's home (`keyword-research.ts:planPins`; `arch-research-keywords` prep subroutine `local-offerings.md`, section `## Procedure`).

The frozen copy is written by `competition-reads.ts:buildRead` (`pages: read.pages` from the planned read) and copied into `report.yaml` by `buildReport` from the saved read, not from the current plan. IA then loads those read files as `okReads` (`ia-plan.ts:readInputs`).

Consequence: B's pitfall cannot be dismissed on reachability. Either the leaf stamps current planned pages onto saved reads at report time, or the leak stays for supported inputs.

## R2 Q3 "the outcome is the same" fails exactly when R1's read exists, and C made no keep pick

Merged lines: with pages filtered, `cityBand` already returns `unread` and `suggestionsDue` skips, so removing the re-derivations changes nothing; and "Hub-only services never merge... Keep as today (A,C O1)."

Evidence: `ia-plan.ts:cityBand` and `suggestionsDue` construct `city/<city>/<service>` themselves (`ia-plan.ts:servicePage`) and ask `readHolding` for a read containing it. They never test membership in `phrases.pages`. Given an R1 read, a dropped service still has a holding read, so the pair gets band evidence from a page that does not exist and a title suggestion falls due for it. Enumerating `pages` makes that state impossible. Separately, my map's Fork 5 states "No pick from me" on keep versus skip-city; tagging it "(A,C O1)" records a C pick that was not made.

Consequence: Q3 scope is not settled by outcome equivalence. Keeping the re-derivations keeps a ghost-page path into merge decisions, which is the second-copy defect signpost 3a says to remove.

## R3 The Q1 precedent against `services.yaml` does not transfer, and the overrides cost list is one-sided

Merged line: `issues/chart/local-page-plan/forks/geo-service-pages.md` already rejected an opt-in `services.yaml` field for having no owning skill.

Evidence: that fork's `## Taken` rejects the field as "a second record of the same client request, no owning skill." Here the field would be the only record of the choice, not a second one. The file and its parser do have an owner: `admin-add-business-records/scripts/business-facts.ts:parseServicesFacts`, documented in that skill's `SKILL.md`. What lacks a route is amending it mid-walk, which is a different and narrower cost. The merged Q1 entry also lists the overrides cost as "one optional key" only. It omits that `overrides.yaml` lives under `<deliverable_dir>` (`local-offerings.md`, section `## Procedure`), so a later walk that starts from the business records loses the choice silently and every office page returns. Whether that loss is a cost or correct per-project scope is my map's Q4 for the operator; the merged map drops the question.

Consequence: A's Q1 pick rests partly on a precedent whose stated reason does not apply, and the durability difference between the two homes is not on the table for the pick.

## R4 Q5 understates the rerun cost: marks are missing, and "$0, reads kept" is conditional

Merged line: rerun keyword research (saved answers, $0), competition in the same folder (saved reads kept), and the IA.

Evidence: (1) Competitor marks are redone by model judgment over every result of every current read (`arch-create-ia` detection subroutine `competitors.md`, section `## Process`), and `ia-plan.ts:readMarks` refuses a mark naming a read that is no longer current. Dropping pages invalidates the old `competitors.yaml` and the IA rerun pays that marking again. The merged Q5 never mentions marks. (2) Saved answers at $0 is documented (`arch-research-keywords` discovery subroutine `keyword-volume.md`, section `## Procedure`), but the grouping step's procedure is "Write `<run>/groups.yaml`" with no reuse instruction (`arch-research-keywords` mapping subroutine `group-terms.md`, section `## Procedure`). A fresh session following it can regroup terms, which changes head terms and therefore read ids (`competition-reads.ts:readId`), and then no saved read is kept.

Consequence: until the leaf names a rerun path that keeps the checked `groups.yaml` (which `keyword-research.ts:checkGroups` would accept unchanged), "saved reads kept" is the open case, not the agreed one, and the IA-checkpoint route costs a re-marking plus possibly a full read pass. That strengthens making the choice before competition reads, but the merged map presents the late route as cheap.

## R5 "Empty list allowed" and "omitted when unset like `main_keyword_pins`" conflict

Evidence: `plan-keywords.ts` (script main) omits `main_keyword_pins` from `plan.yaml` when the pin list is empty. If `office_pages` copies that carry pattern, an explicit `[]` in `overrides.yaml` arrives in `buildPhrases` as absent, which the merged Q2 defines as every service. Distinguishing set-but-empty from unset in the `Plan` shape (`keyword-research.ts` plan shape near `main_keyword_pins`) is real design work, not "no code needed to allow it."

Consequence: A must either drop the empty-list case or specify the plan representation. Left as merged, an implementer copying the pins pattern silently inverts an operator's `[]` into all pages.

## R6 Minor attribution: Q4 counting from all GBP offices is A/B's refinement, not (A,B,C)

Evidence: my map's P4 refuses the choice on a one-distinct-city walk but does not say where the count comes from, and a count over planned offices would wrongly refuse every targeted `--office` run, since `keyword-research.ts:localPlan` plans one office there. The all-GBP count is correct and needed; it is just not C's line.

Consequence: none for the design. Recorded so the merged tags stay trustworthy.

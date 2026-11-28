# Territory map C: office-page-choice (#882)

Core fact: the per-office service page set is stored twice in `phrases.yaml`. `offices[].services` holds every offering per office, ranked by grouped volume (`keyword-research.ts:buildPhrases:784`). `pages` holds `city/<city>/<service>` keys derived from it (`buildPhrases:839`). Some consumers read `pages`. Others ignore `pages` and rebuild the same set from `offices[].services`. Any choice mechanism must settle which copy is the contract, or the two drift.

## Surfaces

- S1 Creator, the only one: `.claude/skills/arch-research-keywords/scripts/keyword-research.ts:buildPhrases:838-841`. For each distinct city (`cityOffices`, deduped by city at `:804-806`) it writes `city/<city>` plus one `city/<city>/<service>` per service in that office's ranked list. Hub pages `service/<slug>` are added for every offering only when `cityOffices.length > 1` (`:841`). `offices[].services`, `main_keywords` (`:845`) always cover all offerings.
- S2 Plan input: `keyword-research.ts:localPlan:386` already calls `readServicesFacts(business)` to build offerings, and `offerings:269` uses only `services.aliases` (`:273`). `always_page` and `never_page` filter nothing here. `plan-keywords.ts` (script main) is where operator input from `overrides.yaml` is validated and folded into `plan.yaml` (`planPins:478`, `planMainKeywordPins:496`, both refuse stale service or office names).
- S3 Targeted rerun: `keyword-research.ts:mergeOffice:888` splices one office's `city/<city>` and `city/<city>/*` pages from a fresh one-office phrases build (`:923`). A choice not carried in `Plan` is resurrected here.
- S4 Competition read planning: `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts:planReads:193`. It rebuilds the expected page set from `phrases.offices[].services` (`placed`, `:205`), refuses any `phrases.pages` entry outside it (`PAGE_UNPLACED`, `:208-209`), slices the first `read_services_per_office` services per office for reads (`:214`), marks the rest `service_limit` (`:216`), and pulls queries from `phrases.pages` (`needsAt:200`). A page missing from `pages` yields no need and no unread entry, silently.
- S5 Competition report: `competition-reads.ts:savedReads:405` and `buildReport:408` count only reads in the current plan. Saved read files outside the plan are never opened. `report.yaml` `reads[].pages`, `skipped_pages` and `unread_pages` all derive from the plan (`pageCounts:399`).
- S6 IA selection: `.claude/skills/arch-create-ia/scripts/ia-plan.ts:selectPages:309`. The service list for pairwise merge decisions comes from `phrases.offices[].services` (`:310`). `cityBand:243` constructs `city/<city>/<service>` itself (`servicePage:199`) and looks for a read holding it. `suggestionsDue:299` does the same per office service. `unread` is computed from `phrases.pages` (`:313`). `placeCells:333` iterates `phrases.pages` only (`:350`).
- S7 IA page plan check: `ia-plan.ts:pageProblems:436` takes its key set from `phrases.pages` (`PAGE_KEY_UNKNOWN:450` for a plan page not in phrases, `PAGE_UNCOVERED:454` for a phrases page on no route). `mergeProblems:541` checks merge levels only where both page keys exist in phrases (`:556`). `entryProblems:465` requires a `geo_service` entry's one service to be held by a `city_service` entry in the same office (`geoKey`/`holder`, `:476-498`). All three are `pages`-driven and need no change if unwanted keys never reach `pages`.
- S8 Wireframe: `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` (main) iterates stamped page-plan entries by route, using each entry's own `pages` keys only to test `skipped_pages`/`unread_pages` membership (`:50-52`). `wireframe-evidence.ts:offeredMatcher:276` is the only code reader of `never_page` (`:281`): it treats a `never_page` service as offered for topic counting. `always_page` has no code reader anywhere under `.claude/skills` (grep 2026-11-25). The intake line "`never_page` removes the service entirely" is not true in code today.
- S9 SEO planning, writer, build: `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts:check:178`, `.claude/skills/write-content/scripts/map-unit-types.ts` (main) and `carry-wireframe-briefs.ts:siblingParent:51` all iterate stamped page-plan routes. None enumerates services or offices. A route that never enters the plan never reaches them. No change.
- S10 Not a page consumer: `.claude/skills/test-audit-live-site/scripts/plan-audit.ts:353` builds audit tasks from `phrases.offices[].services` head terms. That is research coverage, not the page set. It should keep covering all services.
- S11 Config surfaces: `.claude/skills/admin-add-business-records/scripts/business-facts.ts:ServicesFacts:18`, `parseServicesFacts:134` with `SERVICES_KEYS:64` (unknown keys refused). `.claude/skills/arch-research-keywords/data/settings.yaml` `read_services_per_office: 10` is a read budget, read at `competition-reads.ts:195`. `arch-research-keywords/SKILL.md` `## Run Rules` forbids hand-editing `phrases.yaml` and names `overrides.yaml` as the one operator-edited deliverable.

## Forks

### Fork 1: where the choice lives

- O1 `facts/services.yaml`, a new list beside `always_page`/`never_page`. Read at plan time by `localPlan` (S2), carried in `plan.yaml`, applied in `buildPhrases`. Survives every rerun including `mergeOffice` (S3), because every local plan re-reads business facts. Cost: a per-project scope decision is recorded as a business fact, so a later redesign with a bigger cap must edit business records.
- O2 `overrides.yaml` in the keyword deliverable dir, beside `pins`. Per-run and operator-edited by design (S11), validated by the `planPins` pattern. Cost: it applies only when `--overrides` is passed (`plan-keywords.ts` main). A rerun without the flag silently restores all office pages.
- O3 A new setting in `data/settings.yaml`. Wrong home: that file is framework-wide, the cap is per client contract. Reject.
- O4 An IA-phase step that drops pages at the checkpoint. Latest possible point. Competition reads for dropped pages are already paid in time, `report.yaml` points at dropped keys, and `PAGE_UNCOVERED` must be loosened (see P7). Reject.
- O5 Hand-editing or post-filtering `phrases.yaml`. `phrases.yaml` is script-written (S11) and `mergeOffice` splices pages back (S3). Reject.

Pick: O1. Page-level service exceptions already live in `services.yaml`, `localPlan` already reads it, and durability across reruns is the property that prevents resurrection bugs. O2 is the close second and wins only if A judges the choice to be per-project scope rather than a standing site decision (Q4).

### Fork 2: form of the choice

- O1 Explicit list of services that get office pages. Absent key means all services, so every existing business is unchanged. Deterministic, auditable, reuses `textList` parsing in `parseServicesFacts`. Cost: the operator picks names after seeing volumes, which means one `build-phrases` rerun from saved answers before competition reads. That rerun is free and offline (`build-phrases.ts` main reads saved answers only).
- O2 A cap by grouped volume, such as top N. Grouped volume exists only inside `buildPhrases` (`groupedVolume:568`) and ranking is per office (`:784`). A cap needs a new rule: per office or summed across offices, tie order, null volumes. Per-office caps can give different services pages in different cities, so the final page count is not N × cities and the SOW arithmetic in the intake (7 × 4 = 28) stops holding. It also hides which services were chosen inside volume data that changes between runs.
- O3 A total page cap the code enforces. The code cannot compute the final count in keyword research: merges reduce routes later (`mergeProblems`), geo pages are decided in IA (`geoPages:276`). Reject.

Pick: O1, uniform across all cities. It adds one list and one filter at S1. O2 adds a ranking rule to save the operator one list edit.

### Fork 3: when the choice is made

- O1 Before competition reads. Either the operator names the list up front, or after the first `build-phrases` (volumes are visible in `offices[].services[].grouped_volume` in `phrases.yaml`) and a rerun of plan plus build from saved answers. No read is ever planned for a dropped page.
- O2 At the IA checkpoint, as in the reported walk. Reads are already spent and `report.yaml`, marks and the read plan must all be regenerated. `readMarks` (`ia-plan.ts:161`) refuses marks against non-current reads, so re-marking is forced too.

Pick: O1. Under signpost 8a (new walks only) the reported project's fix is a consumer rerun of keyword research and reads, not migration code in this repo. Whether the keyword skill needs a visible pause for the operator to make this pick is Q6.

### Fork 4: which copy is the contract downstream

- O1 `phrases.pages` is the one enumeration of office pages. `buildPhrases` filters only the `city/<city>/<service>` construction at S1. `offices[].services` stays complete: hub head terms (`hubHead:812`), `main_keywords`, audit coverage (S10) and volume evidence all still need every service. Consumers that rebuild city pages from `offices[].services` (S4, S6) change to enumerate `pages` and parse the service out of the key (`servicesOfPage` in `ia-plan.ts:200` already does this).
- O2 Filter `offices[].services` too. Breaks S10 and hub construction, and deletes the volume record the operator used to choose. Reject.

Pick: O1. This is the removal the operator's words point at: `planReads`' `placed` set, `servicePage` reconstruction in `competition-reads.ts:198` and `ia-plan.ts:199` are second copies of a fact `pages` already holds.

### Fork 5: merge-pair evidence for services with no city page

Today `pairOf` (`ia-plan.ts:259`) returns `keep` if any city band is `unread`, and `cityBand` is `unread` when either service has no read at that city (`:247`). If city pages are enumerated from `pages` (Fork 4), A must pick what a city where one or both pages do not exist means:

- O1 Treat missing as `unread`, as today. Any pair touching a pageless service can never merge, including at the hub level `service/<a>` + `service/<b>` (`mergeProblems:553`). Safe, no new code, but limiting office pages silently also forbids hub merges for those services.
- O2 Skip cities where either page is absent, decide from the cities that remain. Needs an explicit rule for zero remaining cities, because `cities.every(band === 'merge')` at `:266` is true for an empty list and would merge on no evidence.

No pick from me: it changes merge outcomes, which is IA behavior beyond the intake. Flagged as Q3. Either way the chosen rule needs a named test (Proofs).

### Fork 6: naming and validation of listed services

`services.yaml` lists hold display names (`business-facts-check.test.ts:173` uses `Bee Removal`), while `Offering.service` is the record file slug (`namedOfferings:248`). `aliasesOf` (`keyword-research.ts:272`) already matches on lowercased name or slug. Pick: match the same way, and refuse a listed name that matches no offering at plan time, following `planPins`' `OVERRIDE_STALE` pattern (`:487`). A silently ignored misspelling gives the operator a page he thought he dropped. A must also settle an explicitly empty list: refuse it, or allow a hubs-and-landings-only site (Q7).

## Pitfalls

- P1 Two copies drift. If only S1 is filtered and S4/S6 keep rebuilding from `offices[].services`, the set is wrong in opposite directions at once. Removed by Fork 4 O1.
- P2 Read cap counted on the wrong set. `planReads:214` slices `office.services` at 10 before any page filter. Left as is, a chosen service ranked 11th in the full list gets no read even when only 7 services have pages. Removed by enumerating `pages` first, then applying the cap per office.
- P3 Vacuous merge. Fork 5 O2 without a zero-city rule merges two services on no evidence (`ia-plan.ts:266`). Removed by picking Fork 5 O1, or O2 with an explicit no-cities result.
- P4 One-city walks. Hub pages exist only when `cityOffices.length > 1` (`buildPhrases:841`). On a one-city walk (including several offices in one city, S1 dedupe) the `city/<city>/<service>` page is the service's only page, so filtering it drops the service entirely. Removed by refusing the choice when there is one distinct city, at plan or build time. Silently ignoring it is worse.
- P5 Resurrection on targeted rerun. `mergeOffice:923` splices fresh pages in. Removed by carrying the choice in `Plan`, which every local plan rebuild reads from business facts (Fork 1 O1).
- P6 Stale reads after a late change. If the operator changes the list after reads exist, `buildReport` already ignores reads outside the current plan (S5) and read ids are place-plus-query slugs (`readId:171`), so kept pages keep their saved reads and only the read plan, report and marks regenerate. No migration code needed. The cost is only the reads already spent on dropped pages, which Fork 3 O1 avoids.
- P7 Loosening the IA check invites #703 in reverse. #703 is operator-added pages failing `check-page-plan`. Solving #882 by exempting dropped pages from `PAGE_UNCOVERED` makes `phrases.pages` advisory in both directions and every downstream proof weaker. Removed by fixing at S1 so `pageProblems` (S7) stays strict and unchanged.
- P8 `always_page`/`never_page` are not what they look like. Neither filters offerings or pages (S2, S8). Building the new choice on assumed semantics, or letting a service be both `always_page` and excluded from office pages with no stated rule, creates a contradiction nobody reads. Removed by stating the new list's meaning alone and settling Q5.
- P9 Hub reads get thinner. A hub page joins a planned read only when its query matches one at the main office, else it is `hub_term` unread (`planReads:217-227`). Pageless services lose their city read, so their hubs are more likely unread and their IA pages facts-only. That is the existing `service_limit` behavior, not a new failure, but A should not promise hub evidence the choice removes.
- P10 The choice does not save keyword research cost and does not guarantee the page cap. Ideas and volume tasks run per offering (`plan-keywords.ts` main, `ideasTasks`), and must, because volumes are how the operator chooses. Final IA count also moves with merges and geo pages. Nothing in code should encode the 80-page SOW number.

## Reuse or removal

- Reuse `parseServicesFacts` list parsing and unknown-key refusal (`business-facts.ts:64,134`) for the new key, and the checked test pattern in `.claude/hooks/tests/business-facts-check.test.ts:173`.
- Reuse the `planPins` pattern (`keyword-research.ts:478`) for carrying an operator choice in `Plan` with stale-name refusal. No new transport.
- Reuse `servicesOfPage` (`ia-plan.ts:200`) to read the service out of a `city/<city>/<service>` key instead of reconstructing keys.
- Remove the re-derivations: `placed` and `servicePage` in `competition-reads.ts:198-205` as an enumeration source, and the constructed key in `ia-plan.ts:cityBand:243` and `suggestionsDue:299`. `phrases.pages` becomes the single enumeration (Fork 4). `PAGE_UNPLACED` then needs re-grounding as a page-key shape check or deletion; A picks.
- Do not reuse `read_services_per_office` (read budget, S11), `never_page` (whole-service and unimplemented in keyword research, S8), or pairwise merging (shares a route, never removes a page key, S7).
- No change needed in `pageProblems`, `placeCells`, wireframe, SEO planning, writer or build surfaces (S7, S9). That is the payoff of fixing at S1.
- No new setting, no new file, no migration of existing `phrases.yaml` or `report.yaml` artifacts (signpost 8a).

## Proofs

All over the recorded Buffalo fixtures in `.claude/hooks/tests/ia-spine.test.ts` (its `buildPhrases` helper at `:602` runs the real scripts over saved DataForSEO answers). No live hosts.

1. Smallest end-to-end proof: build phrases from the Buffalo recording with the choice set to a named subset of services. Assert `pages` holds `city/<city>/<service>` only for the subset in every city, `service/<slug>` hubs and `main_keywords` still cover all services, and `offices[].services` is unchanged. Then run `planReads` on the result and assert every read and unread entry names only pages present in `pages`, and a chosen service ranked past position 10 in the full office list is read when the chosen count per office is within the cap (catches P2).
2. IA proof: a hand fixture in the style of `.claude/hooks/tests/fixtures/ia-spine/ia-hand/` whose page plan covers exactly the filtered pages passes `checkPagePlan` with no problems. The same fixture with one route holding a dropped `city/<city>/<service>` key fails with `PAGE_KEY_UNKNOWN`. Assert `selectPages` pair output for a pair of pageless services equals the rule A picks in Fork 5 (catches P3).
3. Refusal proofs: a choice naming a service that is not an offering exits 1 naming it at plan time (Fork 6). A choice on a one-distinct-city fixture exits 1 (catches P4).
4. Regression proof: with no choice key present, the Buffalo phrases output is identical to today's recorded output. Existing ia-spine tests already assert most of this surface; the leaf should not need to re-record fixtures for the absent-key path.

## Questions the intake does not ask

- Q1 One chosen set for all cities, or a different set per office? The intake's 79-page math assumes one uniform set. Per-office sets make page counts unpredictable and `cityBand` evidence asymmetric.
- Q2 May a service with no office page still get `geo_service` town pages? Today `entryProblems` forbids it because no `city_service` entry holds its key (S7). Keeping that is the default if A says nothing.
- Q3 Fork 5: when no city holds both services' pages, is the pair decision `keep`, `model`, or decided from hub reads, which no code reads for pairs today?
- Q4 Is the office-page set a standing business fact (`facts/services.yaml`, Fork 1 O1) or a per-project contract scope (`overrides.yaml`, O2)? Only the operator knows whether the next redesign inherits it.
- Q5 `always_page` is parsed and documented but read by no code, and `never_page` only changes wireframe topic counting (S8). Delete them, implement them, or leave them? If left, what wins when a service is `always_page` but absent from the new office list?
- Q6 Where does the operator see ranked volumes and the resulting page count before competition reads run? If keyword research and competition run back to back with no pause, Fork 3 O1 needs a step or checkpoint change in a SKILL.md, not just code.
- Q7 Is an empty choice list valid (landings and hubs only, no office service pages at all), or an operator error to refuse?

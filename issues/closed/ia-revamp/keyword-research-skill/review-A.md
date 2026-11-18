# Review A: keyword-research-skill

Slot A, check.review, 2026-11-15. Base `c283301670`, reviewed head `20792bc3bd` (tree equal to `9133bcfb46`, verify receipt `verify leaf 9133bcfb46...: green`). A implemented this leaf, so this review is not independent of the implementation.

## Verdict: nits

No Fix. Every done-criterion has a test at the script boundary, green on the head (`check spine-rebased: 0`, 28 pass). Each plan condition case was shown red by a temporary edit (report "Condition cases shown red"). Configured checks are green through `akrogon verify`.

## What was checked

- Diff against plan D1-D16, IN1-IN10, the U1-U4 change list and the docs checklist. Every listed doc is changed: the `orchestrator.md` row, the `domain-routing.md` line, the `admin-add-business-records/SKILL.md` market shape, three blueprint bodies, the fixture README, and the generated deps and coverage files.
- No `AREA.md` is in the diff. Documented behavior: the skill's own SKILL.md and subroutines describe the new behavior. `orchestrator/halt.md:129` already covers `MISSING_BUSINESS_DATA: facts/market.yaml`, which `plan-keywords.ts` raises. No other documented behavior changed.
- Targeted route: `targeted/select-office` uses its own run folder `<deliverable_dir>/targeted/<office>/`, so the full `plan.yaml` and `phrases.yaml` are untouched until `merge-office.ts`.
- Brief settings list: `service_search_limit_per_office` 50, `town_search_limit_per_office` 25, `merge_bands`, `list_heavy_share` and `ideas_cap_per_area` are each in `data/settings.yaml` with a source.
- Real recorded output: the three `phrases.yaml` files read as below.
- Grant audit: 4 recorded skill runs against the grants[1] repeat bound of 3. The 4th (Buffalo re-record) had a warning in `report.md` and in the visible reply before launch, which the lifecycle rule allows for a repeat-count bound. Counts match the 5 `check-capture-*` logs (one national attempt stopped at the dirty-tree refusal after 144 ms with no session) and `issues/timings.jsonl` 79182-79216. DataForSEO: $0.54 and 6 requests of $3.00 and 100.

## Nits

- N1 runs under `failed`: at 21:36:56 the controller moved the leaf `implement -> failed` ("seat A ended 3 turns without reporting", framework `issues/log.jsonl:6738`). A had run the Buffalo capture in the background and ended its turn to wait. The national, e-commerce and Buffalo re-record runs then launched while the leaf was `failed` (timings 79197-79216, `"phase":"failed"`). The leaf returned to `implement` at 21:48:46. Every paid run has its count line and stays within grant, but `report.md` does not mention the `failed` interval. Deferred: counts and spend match, and no product result depends on it. Would be promoted by a grant clause or controller rule that makes a launch during `failed` unauthorized. Lesson recorded in akrogon `learnings/` (background wait fails the leaf), seeded as https://github.com/Tamdoma/akrogon/issues/136.
- N2 garbled head term: Buffalo `buffalo-ny` mosquitoes head term is `mosquito mosquito control` (70; next highest 40) in the committed `phrases/buffalo/run/phrases.yaml`. The model kept a duplicated-word Ads idea in the group. `mapping/group-terms` lists informational, other-business, brand and off-topic terms as unfit, but not malformed ones. The national run's model did move `payroll payroll services` to unfit. Deferred: the operator's locked rule is the highest-volume keyword per cluster (design K2), and the term does fit the service. Would be promoted by a Google read or IA output showing the duplicated phrase gives a worse SERP or reaches page copy.
- N3 alphabetical ties: `byVolume` (`keyword-research.ts:459-462`) breaks equal volumes by text order. Google Ads reports close variants with one volume, so real Buffalo ties decide heads: rats `pest control for rats` over `rat and pest control` (50 each), bees `bee exterminator near me` over three others (70 each). Deferred: the brief rule is highest reported volume and says nothing on ties. Would be promoted by a criterion naming a tie rule.
- N4 meta spend on a restart: `meta.json` `dataforseo` sums every manifest in `answers/`, including seeded ones. The Buffalo re-record shows $0.36 / 4 for a session that spent $0. The README defines it as summed from the manifests, and `report.md` gives the true figure. Would be promoted by a consumer that reads `meta.json` as one session's spend.
- N5 route wording: both recorded logs say the resolved route "carried no entries", although the route subroutines were injected and run in order. The SKILL.md block is the repo's standard one (`arch-create-wireframe/SKILL.md:209-211`). The outcome is correct in all three runs. Would be promoted by a run that picks the wrong subroutines.
- N6 fixture size: the recorded `answers/` are about 36 MB of raw keyword-ideas JSON. The repo precedent commits raw answers too (`integrations/tests/fixtures/dataforseo/keyword-ideas-live.json`, 5.5 MB). Would be promoted by a repo size limit or a clone-time budget.

## Evidence

- `check spine-rebased: 0 .../implementation/check-spine-rebased-1794779520871-858820.log` (28 pass)
- `check blueprint-suite: 0 .../check-blueprint-suite-1794779534295-860058.log` (92 pass)
- `check verify-libraries-rebased: 0 .../check-verify-libraries-rebased-1794779534604-861335.log`
- `check business-facts-rebased: 0 .../check-business-facts-rebased-1794779536465-861412.log` (66 pass)
- `akrogon verify`: `verify leaf 9133bcfb461a218d914df2949780bf2cbf816af0: green`
- Head term listings above: read from the committed `phrases/*/run/phrases.yaml` and `groups.yaml` plus the Buffalo answers at code 1022764 for `buffalo-ny`.

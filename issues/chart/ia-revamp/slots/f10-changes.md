# Leaf changes from read-scope operator round 7 (F10a-F10e, J1-J8)

Every amended design gets the binding block `_binding-f10.md` (Operator round 7, operator additions, F10a-F10e, J1-J7, verbatim) before "### Standing design", after the data-format block. It replaces the older copied F10, the round 6 floor, K11 and K12.

Base files: ia-skill-revamp, competition-read-skill and the serp-wireframing drafts here match `issues/open` byte for byte, so nothing was copied over them. keyword-intent-geo uses the data-format draft (Q5 O1). Its `readiness.yaml` was copied from `issues/open` and then edited.

## keyword-intent-geo
- `phrases.yaml` and `plan.yaml` `towns` become `geo_areas: [{office, area}]`, one entry per office `geo-areas.md` row in file order. No Ads or SERP list lookup, volume, eligibility, reason, unresolved log or cap (F10a, J1, J5).
- `office` is the GBP profile `name`. The existing reader already opens `locations/<GBP name>/geo-areas.md` (`keyword-research.ts:373`), so that value is the link IA joins on and no `location` field is added (J2).
- `geoAreaTexts` (:311-318) changes to keep file order across tables and bullets (J1).
- Removed: geo task files and their printed commands, the geo file name in `ANSWER_MISSING`, `geo_min_volume`, `geo_tasks_per_call`, and held disagreement K11 (J5).
- Criterion 4 rewritten. Criterion 5 marked removed, and the numbers stay. Criterion 9 now also forbids the two geo keys.
- Buffalo is recorded again: one model run of the 6, about $0 of DataForSEO (J6). The $5.00 ceiling is unchanged.
- `readiness.yaml`: the grants[0] bound records $0.18 for HP1, plus $2.43 and 32 requests for the first Buffalo recording (27 paid tasks, 5 free failures, report L1), $2.61 and 34 requests in all, and the re-record at about $0. The grants[1] bound records 1 run used and the re-record as the next one. HP1 and HP3 are marked as spend history that backs no criterion.

### plan.md parts this invalidates (plan.md not edited, replan)
1. :11 What line: "geo areas get volumes".
2. :19 location-list fact (24 resolvable rows, Kaisertown type, North Buffalo with no row): history only.
3. D10 (:34): `geo_min_volume` and `geo_tasks_per_call` settings.
4. D11 (:35): Ads-list resolution and the `ads_location_code`/`location_type` plan fields. The reader keeps its row parsing and returns `{office, area}`.
5. D12 (:36): geo task files and chunking. All of it goes.
6. D13 (:37): `requiredVolume` naming a geo file. Only `volume-tasks.json` is left.
7. D14 (:38): geo eligibility, `reason` and volume order. Replaced by file order with no fields beyond `{office, area}`.
8. D19/D20 (:46-47): the recording plan's geo spend and fixtures. Buffalo re-records once with no geo answers.
9. Interfaces (:59-62): plan and phrases `geo_areas` shapes, the geo task file, and the `cut-ideas.ts` geo command lines.
10. U2 (:69): SKILL.md description "geo-area volumes".
11. U3 (:74) and grants (:80): the expected total "about $2.61, 29 requests" is wrong now. $2.61 and 34 requests are already used, and the re-record adds about $0.
12. Tests: c4 (:125-135) rewritten to file order with no eligibility conditions, plus a mixed table/bullet case and Kaisertown/North Buffalo as plain rows. c5 (:137-146) removed. The c7 condition "pinned terms never join a geo task" (:170) loses its geo half. c9 (:192-193) adds the two geo keys to the absent list. The red-evidence row for kig-c5 (:210) goes.
13. The condition-mutation logs for c4/c5 in `implementation/` (floor, neighborhood, one-geo-file, codes-not-unique, halt-names-file) test removed behavior.

## ia-skill-revamp
- Every `geo_areas` row is a candidate in file order, with no eligibility or volume. The facts join matches on area plus `location` = row `office`, never on the name alone (J2, J3).
- Area page route `/locations/<location-slug>/<area-slug>/`, with the office as parent (J4, `kit/contracts.md:107`). An area listed under two offices stops at L6. A service-area business with no office folder gets no geo pages (F10e).
- The IA stop shows geo pages without volume, plus candidates with no fact (J7).
- Criterion 5 rewritten, including hand-written cases for another office's fact and an area listed under two offices. Exclusions, rule owners and K13 wording updated.

## competition-read-skill
- Exclusions wording: geo-area rows carry no volume.
- Rebase conflict places add the spine stage 2 town lines (`ia-spine.test.ts:412-413, :425, :560, :632-641` on the branch), where main's `geo_areas` replaces `towns`. Reads, grants and criteria are unchanged.

## serp-wireframing
- ia-page-detail-drop, wireframe-evidence and wireframe-skill-revamp get the binding block only. No other line names geo volume (C, D).
- wireframe-skill-revamp: brief:8 and the H11 design note strip a trailing slash from `route-key` and show the area page example, because J4 routes end in a slash.
- trust-facts-record, wireframe-readers-move, seo-planning-narrow and serp-wireframe-e2e copy no read-scope F10, so they get no block.

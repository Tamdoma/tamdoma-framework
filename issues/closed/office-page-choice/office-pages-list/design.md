# Design: office-pages-list

## Binding decisions, verbatim

From issues/chart/office-page-choice/forks/office-pages-list.md, `## Taken` (A's picks under full autopilot, operator words 2026-11-25 "Full autopilot mode", not operator words): 1a, 2a, 3a, 4a.

- 1a. Reason: the reported cap is the project's scope of work ("The project's scope of work caps the site at 80 pages"), so it belongs with the walk, in the file the operator already edits after seeing volumes, and a new walk starting fresh is correct, not a loss. One home, one reader, every later step reads `phrases.pages` (signposts 1a, 4a). Rejected: 1b, a contract scope written into shared business records and amended mid-walk through record skills; 1c, a ranking rule that cannot express a non-top pick. `[]` is allowed: present-or-absent in `plan.yaml`, never omitted when empty. `pins` stays required as today; the documented example shows `pins: {}`. Standing dissent: C prefers 1b for durability across walks.
- 2a. Reason: the choice is normally made at the IA checkpoint; keeping a checked `groups.yaml` removes a re-judgment of identical input and keeps head terms and read ids, so the rerun costs $0 in keyword research and reads only newly listed pages (operator values speed and price, signpost 3a). It adds no route and no script: one rule in `group-terms.md`. Rejected: 2b, re-judging can force new Google reads and marks for nothing; 2c, a second writer of phrases.yaml and report.yaml (signpost 1a). The IA rerun re-marks competitors as any IA revision does; that cost stays.
- 3a. Reason: which pages a read serves is a fact of the current plan; one home per fact (signposts 1a, 5a). It makes the ghost page in `cityBand` and `suggestionsDue` impossible without touching them. Rejected: 3b, leaks a dropped page and misses a widened one. C's removal of the IA re-derivations is not taken: 3a removes their wrong input, and nothing else in them is a second copy that can drift. (Owned by `read-pages-from-plan`; this leaf consumes it.)
- 4a. Reason: a filtered page on a one-city walk drops the service, and a misspelled or repeated entry silently changes the page count; refuse loudly at the plan step like `OVERRIDE_STALE`. Rejected: 4b, silent.

Binding mechanisms carried into the leaves:
- `buildPhrases` writes `city/<city>/<service>` only for listed services when `plan.office_pages` is present; hubs, landings, `offices[].services` and `main_keywords` are unchanged.
- `planReads` derives both the read slice and the `service_limit` slice from the services whose city page is in `phrases.pages`; `placed` and `PAGE_UNPLACED` stay. (C final-shape D2)
- The refusals key on the presence of `office_pages`, `[]` included: a present list on a business with one distinct office city refuses. (C final-shape D3)
- `arch-create-ia/subroutines/mapping/local-pages.md` says the IA creates one `city/<city>/<service>` route per such key in `phrases.pages`, and a `geo_service` page still needs a `city_service` page at that office.
- The `overrides.yaml` example in `local-offerings.md` shows `office_pages`, and `SKILL.md` Run Rules names it among the operator's edits.

```text
1a  overrides.yaml          phrases.yaml pages
    office_pages: [a, b] -> city/x/a city/x/b
                            city/y/a city/y/b
                            service/a .. service/z
```

Correction 2026-11-25 (A's, after slots/final-shape-B.md agree and slots/final-shape-C.md D1 to D3): C's D2 and D3 adopted above. D1 adopted: on the IA-checkpoint path a dropped service sharing a saved read stays a ghost page until report.yaml and the IA take pages from the plan, so `office-pages-list` is blocked-by `read-pages-from-plan`.

Off route (recorded only): `always_page` has no reader; this fix does not make it redundant, and removing it would refuse consumer files that still hold the key. Hub-only services get no read of their own (today's `hub_term` rule). #703.

Session signposts carried (issues/chart/report-owner-sweep/forks/signposts.md `## Taken`, A's picks): 3a remove over add, 4a fix once at the owning layer, 6a deterministic test at the real boundary over fixtures and recorded output, 8a new walks only.

Standing design: /home/ivan/.akrogon/releases/e3ec4b02d76a2273f35ea2f636f81fe30b1d8b54/skills/chart-issues/assets/standing-design.md. Here: no live or paid call; the keyword stage replays the committed Buffalo DataForSEO answers and recorded groups through the real scripts (`plan-keywords.ts`, `build-phrases.ts`, `plan-reads.ts`, `report-reads.ts`, `merge-office.ts`, `check-page-plan.ts`), so no re-recording is needed; refusal and one-city cases are hand-written edge inputs; the group-terms rule is model instruction text, read by the reviewing seat, with no test holding model wording; no new test machinery; a test that asserted every service has an office page in every city is an outdated expectation only where it ran with a list, and stays valid for the absent-key path.

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `OVERRIDES_SHAPE` gains optional `office_pages: list(text)`; `PLAN_SHAPE` gains optional `office_pages` (present-or-absent, `[]` kept); a `planPins`-style checker, called in `plan-keywords.ts` beside `planPins` and `planMainKeywordPins` and before any write, validates entries against `plan.offerings` and repeats, and counts distinct office cities over every GBP office (`readGbpProfiles(business).offices`, cities by `slugify(cityOf(read_place))`, the same key `buildPhrases` dedupes on), refusing a present list when that count is 1 (A,B); `buildPhrases` filters only the `city/<city>/<service>` construction. Error codes: reuse `OVERRIDE_STALE` for an entry that is not an offering; the plan names the code for repeats and the one-city refusal.
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts`: writes `office_pages` into `plan.yaml` when present in overrides, omits it when absent (never on length).
- `mergeOffice`: unchanged; the one-office run carries the same `plan.office_pages`, so its spliced pages are the subset (criterion 5). Open for the plan: confirm `--office` runs pass the list from the base `overrides.yaml` (they pass `--overrides <deliverable_dir>/overrides.yaml`, `select-office.md`).
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` `planReads`: `readNeeds` and `limitNeeds` slice the same filtered per-office list (services whose `servicePage` is in `phrases.pages`).
- Text: `arch-research-keywords/subroutines/mapping/group-terms.md`, `subroutines/prep/local-offerings.md`, `SKILL.md` Run Rules; `arch-create-ia/subroutines/mapping/local-pages.md`.
- Own tests: the plan picks the file; the ia-spine suite (`.claude/hooks/tests/ia-spine.test.ts`) already replays the Buffalo recording through these scripts. (A,B,C)

Consumers that rely on unchanged state: `ia-plan.ts` `pageProblems`, `placeCells`, `selectPages`, `mergeProblems` read `phrases.pages`; `cityBand` and `suggestionsDue` find no read for an unlisted service's office page once `read-pages-from-plan` lands; `test-audit-live-site/scripts/plan-audit.ts` reads `offices[].services`, unchanged. Wireframe, SEO planning, writer, compositions and build read `page-plan.yaml` only.

Open for the plan: whether `admin-add-business-records` or the blueprint text describes the per-office page set in words that now need the list mentioned (search `city/<city>/<service>` and "every service" in skill and blueprint text); change only text that would now be false.

Exclusions: `read-pages-from-plan` owns report and IA read pages; `always_page` stays (Off route); no hub-only read; no migration of existing `phrases.yaml`, reads or reports (signpost 8a); #703.

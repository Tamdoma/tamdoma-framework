# Office pages for chosen services

## Question

1. Where does the operator's choice of services that get office pages live, and in what form?
   - 1a (recommended) An optional `office_pages: [<service>...]` list in `<deliverable_dir>/overrides.yaml`, carried into `plan.yaml` like `pins`, one set for every office city. Absent means every service (today). `[]` means hubs only.
   - 1b A new list in `facts/services.yaml` (business records).
   - 1c A cap by grouped volume (top N).
2. When the choice is made at the IA checkpoint, after reads exist, how does the walk get consistent files?
   - 2a (recommended) Rerun keyword research, competition research and the IA as a normal revision. The grouping step keeps an existing `groups.yaml` that still passes `check-groups.ts`, so head terms and read ids stay the same, keyword research costs $0 and only reads for newly listed pages run.
   - 2b Same rerun with no grouping rule: the grouping session runs again, may change head terms, and so new Google reads and re-marking.
   - 2c A script that drops page keys from phrases.yaml and report.yaml in place.
3. A saved read keeps the page list it had when it was read. Where do `report.yaml` and the IA take a read's pages from?
   - 3a (recommended) From the current read plan (`reads-plan.yaml`). The saved read file stays as history.
   - 3b From the saved read file (today).
4. What happens on a business with one office city, or a list naming an unknown or repeated service?
   - 4a (recommended) `plan-keywords.ts` refuses, counting distinct office cities over every GBP office (not only the planned ones), and names the bad entry.
   - 4b Ignore the list on a one-city walk.

### Carries

- Signposts (A's picks, forks/signposts.md `## Taken`): 3a remove over add, 4a fix once at the owning layer, 5a script-computed facts in one place, 6a deterministic test at the real boundary over fixtures and recorded output, 1a/8a one home per fact, new walks only.
- Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it."
- Related: Tamdoma/tamdoma-framework#703 (operator-added pages fail check-page-plan), out of scope. `issues/open/geo-reads-leave-ia-plan` edits `ia-plan.ts` geo entries (file overlap only).

## Findings

Map sources: slots/map-A.md, map-B.md, map-C.md, merged slots/map-merged.md, rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md. All read at main bc8ea67550, 2026-11-25.

Research (tier better-than-training, inspected code and skill text this repository, 2026-11-25):
- `keyword-research.ts` `buildPhrases` is the only writer of the page set; `phrases.pages` is read by `competition-reads.ts` `planReads`, `ia-plan.ts` `pageProblems`, `selectPages`, `placeCells`, `mergeProblems`. Wireframe, SEO planning, writer, compositions and build read `page-plan.yaml` only (A,B,C). Changed: the fix sits at `buildPhrases` and nothing downstream needs a new reader.
- `offices[].services` must stay whole (hub heads, `main_keywords`, office order, live-site audit rows) (A,B,C).
- `planReads` slices `office.services` by `read_services_per_office` before checking that the page exists (A,B,C). Changed: the slice counts only services with a page.
- `overrides.yaml` is the operator-edited keyword file, passed with `--overrides` on every local full and targeted run (`local-offerings.md`, `select-office.md` Procedure), validated against plan offerings (`planPins`, `OVERRIDE_STALE`) (A,B). `local-business-website.md`: keyword and competition research run with `checkpoint: false`; the first operator checkpoint after info gathering is the IA (B). Changed: the late path (2) is the main path, not an edge.
- `group-terms.md` Procedure always writes `groups.yaml`; a rerun re-judges the same candidates (B,C). `SKILL.md` Run Rules: saved answers are reused at $0. Changed: 2a's grouping rule.
- `buildReport` copies `pages` from the saved read file, and `ia-plan.ts` `readInputs` loads saved read files (B,C). The homepage term can equal a service's head term (`arch-create-ia/kit/contracts.md` Keyword Cells), so one saved read holds `home`, `city/<city>` and `city/<city>/<service>`; drop that service and the read stays planned with the dropped page frozen inside it; widen later and the saved read lacks the new page (B,C). A's first reachability claim (pins only) was wrong. Changed: question 3.
- One office city means no hubs (`cityOffices.length > 1`), so a filtered city page would be the service's only page (A,B,C). A targeted `--office` run plans one office, so the count must use every GBP office (A,B).
- `plan-keywords.ts` omits `main_keyword_pins` when empty; copying that for `office_pages` would turn `[]` into absent (B,C). Changed: present-or-absent, `[]` kept.
- Charting observation (free, 2026-11-25): `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml` holds 3 office cities (buffalo-ny, niagara-falls-ny, sanborn-ny), 12 services, 52 pages (home, 3 landings, 36 city service pages, 12 hubs); homepage term "pest control" is on home and the 3 landings only, never a service page. Limits: the leak case of question 3 needs a hand fixture.
- Slots differ: 1b (C) against 1a (A,B); C asked whether the choice is a standing business fact or project scope. C asked to remove the IA re-derivations in `cityBand` / `suggestionsDue`; B and A hold that 3a removes the ghost page those would see, and `placed` keeps refusing malformed keys.

## Taken

A's picks under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: 1a, 2a, 3a, 4a.

- 1a. Reason: the reported cap is the project's scope of work ("The project's scope of work caps the site at 80 pages"), so it belongs with the walk, in the file the operator already edits after seeing volumes, and a new walk starting fresh is correct, not a loss. One home, one reader, every later step reads `phrases.pages` (signposts 1a, 4a). Rejected: 1b, a contract scope written into shared business records and amended mid-walk through record skills; 1c, a ranking rule that cannot express a non-top pick. `[]` is allowed: present-or-absent in `plan.yaml`, never omitted when empty. `pins` stays required as today; the documented example shows `pins: {}`. Standing dissent: C prefers 1b for durability across walks.
- 2a. Reason: the choice is normally made at the IA checkpoint; keeping a checked `groups.yaml` removes a re-judgment of identical input and keeps head terms and read ids, so the rerun costs $0 in keyword research and reads only newly listed pages (operator values speed and price, signpost 3a). It adds no route and no script: one rule in `group-terms.md`. Rejected: 2b, re-judging can force new Google reads and marks for nothing; 2c, a second writer of phrases.yaml and report.yaml (signpost 1a). The IA rerun re-marks competitors as any IA revision does; that cost stays.
- 3a. Reason: which pages a read serves is a fact of the current plan; one home per fact (signposts 1a, 5a). It makes the ghost page in `cityBand` and `suggestionsDue` impossible without touching them. Rejected: 3b, leaks a dropped page and misses a widened one. C's removal of the IA re-derivations is not taken: 3a removes their wrong input, and nothing else in them is a second copy that can drift.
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

Off route (recorded only): `always_page` has no reader (A,B,C); this fix does not make it redundant, and removing it would refuse consumer files that still hold the key. Hub-only services get no read of their own (today's `hub_term` rule). #703.

Correction 2026-11-25 (A's, after slots/final-shape-B.md agree and slots/final-shape-C.md D1 to D3): C's D2 and D3 adopted above. D1 adopted: on the IA-checkpoint path a dropped service sharing a saved read stays a ghost page until report.yaml and the IA take pages from the plan, so `office-pages-list` is blocked-by `read-pages-from-plan`.

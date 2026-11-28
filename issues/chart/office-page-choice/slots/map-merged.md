# Merged map: office-page-choice (#882)

Sources: slots/map-A.md, map-B.md, map-C.md. Tags name the slots that wrote the line.

## Agreed surfaces

- `keyword-research.ts` `buildPhrases` is the only writer of the page set: `city/<city>/<service>` for every offering in every office city, `service/<slug>` hubs only with more than one office city (A,B,C).
- `phrases.pages` is read by `planReads` (`needsAt`), `ia-plan.ts` `pageProblems`, `selectPages.unread`, `placeCells`, `mergeProblems` (A,B,C). Wireframe, SEO planning, writer, compositions and build read `page-plan.yaml` only and need no change (A,B,C).
- `offices[].services` must stay whole: hub heads, `main_keywords`, `officeTotal`, live-site audit rows (A,B,C).
- `planReads` slices `office.services` by the cap before checking that the page exists, so unchosen services take read slots (A,B,C).
- `always_page` has no reader; `never_page` is read only by `wireframe-evidence.ts` `offeredMatcher` (A,B,C).
- In `local-business-website.md`, keyword research and competition research run with `checkpoint: false`. The first operator checkpoint after info gathering is the IA, which is where the #882 choice was made (B).
- `arch-create-ia/subroutines/mapping/local-pages.md` tells the IA model to create one `city/<city>/<service>` per service. That prose must follow the `phrases.pages` keys instead (B).

## Options

Q1 home of the choice
- `<deliverable_dir>/overrides.yaml`, a new optional `office_pages` key carried into `plan.yaml` like `pins` (A,B). Reason: the file the operator already edits after seeing volumes; per walk scope; `--overrides` is passed on every local full and targeted run (`local-offerings.md`, `select-office.md`); no business-record skill dispatch at a checkpoint. Cost: one optional key.
- `facts/services.yaml` (C). Reason: survives every rerun, sits beside the other service exceptions. Cost: a per-project page scope recorded as a business fact; amending it at the IA checkpoint needs the business-record skills; `issues/chart/local-page-plan/forks/geo-service-pages.md` already rejected an opt-in `services.yaml` field for having no owning skill (B).
- `data/settings.yaml` is framework-wide: rejected (A,B,C). An IA-only drop or hand edit of phrases: rejected (A,B,C).

Q2 form
- Explicit list, one set for every office city, absent meaning every service (A,B,C). A cap by grouped volume needs a ranking rule and cannot express a non-top pick (A,B,C). Per-office lists: not asked for (A,B,C).
- Empty list `[]`: hubs only, allowed (B), or refused (C asks). No code needed to allow it.

Q3 read cap
- Slice only services whose `city/<city>/<service>` page is in `phrases.pages` (A,B,C). C would also remove the `placed` and `servicePage` re-derivations in `competition-reads.ts` and `ia-plan.ts` `cityBand` / `suggestionsDue` and enumerate `pages`. A: with the pages filtered, `cityBand` already returns `unread` (pair kept) and `suggestionsDue` skips services with no read, so the outcome is the same without that change.

Q4 one office city
- Refuse a set list when the business has one distinct office city, counted from all GBP offices, not the planned ones, so a targeted `--office` run still applies it (A,B,C). Duplicates and names that are not plan offerings refuse like `OVERRIDE_STALE` (A,B,C).

Q5 the choice made at the IA checkpoint
- Rebuild, never hand-edit: rerun keyword research (saved answers, $0), competition research in the same run folder (saved reads kept, read id is place plus query), and the IA (A,B,C). B: a $0 rerun of `plan-keywords.ts` and `build-phrases.ts` over the existing `groups.yaml`. A: the default keyword route reruns the grouping session, which may change head terms and so read ids. Open: whether the rerun keeps the checked `groups.yaml`.
- A new checkpoint after keyword research: rejected, it stops every walk (B).

## Pitfalls and what removes each

- Read slots spent on services with no office page: the Q3 slice (A,B,C).
- One-city walk loses services: the Q4 refusal (A,B,C).
- Targeted office rerun brings dropped pages back: the list sits in `plan.yaml`, read by every local plan, and applies whenever present (B,C).
- Frozen `pages` in saved reads leak a dropped page into `report.yaml` (B). A checked reachability: a saved read holds two service pages only when two services share one head term at one place. Groups assign each term to one offering and city phrases are per service, so only two pins naming the same term could do it. Not reachable in normal use.
- Hub-only services never merge by evidence (`cityBand` unread, pair kept) (A,C). Keep as today (A,C O1).
- A `geo_service` page for a hub-only service fails `entryProblems` (B,C). Keep the invariant and say so in `local-pages.md` (B default, C default).
- Old `phrases.yaml` fixtures: keep the key optional and omitted when unset, like `main_keyword_pins` (B).

## Points where slots differ

- Q1 home: overrides.yaml (A,B) or services.yaml (C).
- Q3 scope: slice only (A,B) or also remove the IA and read-plan re-derivations (C).
- `always_page` removal: in scope (B), asked (C), recorded only (A: this fix does not make it redundant, and removing it would refuse consumer files that still hold the key).
- Hub reads for hub-only services: out of scope (A,B lean), not raised (C).

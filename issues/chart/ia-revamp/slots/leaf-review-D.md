# Leaf draft review: slot D

2026-11-16. Read: CHANGES.md, NEEDED-PROOFS.md, all six draft leaves (diffed against the current versions, binding fork text dropped). Checked in code, read only, no paid call, no Google load.

Short forms:
- Drafts: `kig` = keyword-intent-geo, `crs` = competition-read-skill, `isr` = ia-skill-revamp, `wsr` = wireframe-skill-revamp.
- Code: `KR` = `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (main). `CR` = `scripts/competition-reads.ts` of the read skill in the competition worktree. `SH` = `integrations/dataforseo/shared.ts`. `EUS` = `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`.

No findings on ia-page-detail-drop and wireframe-evidence.

## Open items: picks

| Code | Item | Pick | Detail |
|---|---|---|---|
| I1 | F11 path cut vs output limit | Two link calls of 5 results on the loaded page, cut raised to 140. Criterion reworded. | L4 |
| I2 | Hub query = main office head term | Yes, with two rules added. | L7 |
| I3 | Main office as `offices[0]` | Yes, by order. A targeted merge never reorders. | L8 |
| I4 | `geo_areas` on IA page-plan entries | Drop it. The writer already reads the record. | L12 |
| I5 | Rebase conflict | kig merges first. Name the three conflict places in the crs design. | L11 |
| I6 | `office_pause_seconds` 300 | 240. | L2, L3 |
| I7 | `geo_tasks_per_call` 10 | 10. | L10 |

## competition-read-skill

- L1 Offices 2 and 3 get no home read (F3, F4). `crs brief:9` gives every office "the homepage term at the office city". `crs design:296` says the same and then "The `home` page still reads at `offices[0]`".
  - Reads come only from `phrases.yaml` `pages` through `needsOf` (`CR:153-165`). `home` is the only page with the homepage term, read at `offices[0]` (`CR:154`, `CR:157`). `kig design:320` keeps `pages` "as today".
  - Geo pages then have no parent read at those offices (`isr brief:10`, `wsr design` "parent office page's stem").
  - Fix with what exists: kig adds one page `city/<city>` per office city, query = homepage term. `needsOf` already reads any `city/<city>...` page at that office (`CR:160`). The main office's `home` and `city/<city>` share one `readId` (`CR:137`), so no extra load.
  - `isr brief:10` says a geo page borrows its parent office's "reads". Name the one read: the office home read.
- L2 Criterion 3 cannot pass at 300 (`crs brief:26`: gap between offices "at most 5 minutes").
  - The wait counts from the newest saved file (`CR:237-242`), which is written after the load, the scripts and the save. Measured: 43 s per load at a 30 s pause, so about 13 s on top. Gap at 300 is about 313 s.
  - `crs design:297` says the office pause "adds". `crs brief:27` says the wait "is" `office_pause_seconds`. If it adds to the 30 s, the gap is about 343 s.
  - Pick: 240, used in place of the 30 s pause. Gap is about 253 s. The operator's words set a maximum ("5 mins, tops").
  - `pauseLeftMs` has no plan input today (`CR:237`). Plan entries do carry `office` (`CR:67`). A read replaced by a pinned term stays in `reads/` with no plan entry (`crs design:301`). State what its office counts as. Pick: same office.
- L3 A 240-300 s wait is longer than one Bash call allows by default. `wait-next.ts` sleeps inside the call (`Bun.sleepSync`). `read-google.md:20` says "Run it through Bash unchanged". No timeout is named in the skill, the agent file or `.claude/settings.json`.
  - Claude Code's Bash default is 120 s, max 600 s. This is from my own tool description, not from the repo.
  - Fix: one line in `read-google.md`: pass a 600 s timeout, and if the wait times out, run the same command again. A rerun is safe because the wait is computed from saved file times.
- L4 "Full result paths" (`crs brief:26`) is a guess for the implementer. `crs design:299` leaves the method open, and no path is "full" under a fixed output limit.
  - Size: 36 of 762 saved results in the saved attempts end at the 80 cut. Hosts: yelp 16, quora 5, cals.cornell.edu 4, realsimple 3, facebook 3.
  - Pick: links come back in two script calls of 5 results each on the same loaded page. The draft already adds a second call for titles (`crs design:298`), so it is the same pattern. Cut at 140: 5 x (140 path + about 30 host + about 20 JSON) is about 950 characters. My arithmetic, not run.
  - Criterion wording: "no saved path in the recorded run has the cut length".

## keyword-intent-geo

- L6 The all-null fallback breaks criterion 1 (F1). `kig brief:8`: when every provider-seeking term has null volume, "the existing fallback to the record name ... stays". `kig brief:23`: every head term "is in its group's `provider` list or is the added city phrase".
  - `headTerm` returns the record phrase on a null top (`KR:540`). The record phrase need not be marked.
  - This is the usual case at Niagara Falls and Sanborn (20 of 24 entries unknown, fork facts).
  - Pick: all-null is a tie, and F1 says the bare term wins ties. Order: the record phrase if marked, else the first term of the `provider` list, else the city phrase. Flag `unknown_volume`.
- L7 Hub page (`kig brief:11`, `kig design:320`). Two gaps.
  - Today the hub term comes from volume summed over all office codes (`KR:598`, `KR:606`). `mergeOffice` keeps hubs from the base file and logs "hub not recomputed" (`KR:652`, `KR:657`). With the new rule, a pinned head term at the main office leaves the hub on the old term and the old read. Add: the merge copies the new head term to the hub when the merged office is `offices[0]`.
  - When the main office's head term is the city phrase, a page for all cities targets one city's phrase. Pick: that hub has no read and follows F8.
  - Reason for the pick I2: a separately computed hub term is one more read per service outside the F4 cap.
- L8 Office order (`kig design:329`, open). Pick: a targeted merge keeps the order and logs the totals.
  - `mergeOffice` replaces the entry at the same index and the spine test asserts it (`KR:653`, `ia-spine.test.ts:769`).
  - A reorder moves the home read place and every hub read. F2 prices an accepted suggestion at 2 loads.
  - `kig brief:14` says a pinned term "joins its group". State that it never changes `grouped_volume`. Otherwise one accepted suggestion can move the service order and the cap cut.
  - Only the competition worktree reads `offices[0]` as home (`CR:154`). Main has no such reader. Order needs no reader change, so a separate field is not needed.
- L9 No match rule for geo rows against the Ads list (`kig brief:13`). Criterion 4 (`kig brief:26`) expects a code and type per row.
  - Alden has two Ads rows with different names and types (`NEEDED-PROOFS.md:12`).
  - Pick: the existing rule, exact `location_name` equality, as `adsCode` does (`KR:261-265`). Alden then takes 9222454 Municipality.
  - Not proven: which Alden code holds the volume. Proof 1 covers Amherst and Cheektowaga only.
- L10 Geo task files (`kig design:328`).
  - No numbered task file exists in skills, workflow or integrations. `keyword-volume.md:30` runs one command on one file. The draft does not say how the subroutine learns how many files there are.
  - Pick: `cut-ideas.ts` prints one `search-volume` command per geo file and the subroutine runs each printed line. The read skill already works this way (`read-google.md:20`).
  - `runTask` is a closure inside `runPaidBatch` (`SH:394`, guard at `SH:410`), not a function an implementer can find by name at top level.
  - The `ANSWER_MISSING` text names `volume-tasks.json` only (`KR:454`). It will mislead when a geo answer is missing.
  - I7: at $0.09 the guard lets 11 tasks through. 10 leaves one task of room. Settings hold no per-task price to derive it from (`settings.yaml:12` is the only cost key), so a setting with its source is the smallest option. A lowered cap ends the command with exit 1 and the rest skipped (`SH:580-609`), and `build-phrases.ts` then fails `ANSWER_MISSING`. Add no extra check.
- L11 Rebase (I5). kig first, as the draft's blocked-by says. The crs design should name the rebase step, because the conflict is certain:
  - `keyword-research.ts` settings shape: main `KR:100-101` holds the two old keys, and the worktree adds `google_load_pause_seconds` on the next line and exports helpers main keeps private.
  - `data/settings.yaml:15-23`.
  - `CR:199-200` read both removed keys and halve them (`Math.floor(value / 2)`). The new key counts services, so the halving goes.
  - Rule: take main's side in both keyword files, then add back the pause keys and the exports.

## ia-skill-revamp

- L12 `geo_areas` on location and office service entries (`isr design:379`) is a second source no reader uses (I4).
  - The writer already takes places from the record: a location page covers every row of its own `geo-areas.md` (`EUS:731`), and every other area-using unit covers every place of its location (`EUS:733`).
  - What F10 needs and no draft has:
    - A unit is area-using only when a wireframe section asks for local area content (`EUS:729`). No draft gives office service pages such a section. Owner: wsr.
    - A geo page falls under `EUS:733` and would get every place of its office. It needs its own case: a geo page covers its own area. Owner: isr, which owns this file (`isr design:378`).
- L13 The area name join is left open (`isr design:380`).
  - `check-local-facts.ts` checks entries against `scope.places` only (`:141`). It never compares places with `geo-areas.md` rows, and a model writes the places.
  - A name mismatch reads as "no fact" and the page is dropped.
  - Pick: compare with the keyword script's `compareText`. An eligible area that matches no place halts the run.
- L14 The fixture source has no path (`isr design:381`): "the client project's `.spec/shared/business/facts/local.md`". The fixture's `business/facts/` holds only `gbp-profiles.yaml`, `market.yaml` and `trust.yaml`. Name the absolute path. The copy passes criterion 5 only if its place names match the fixture's rows (L13).
- L15 Criterion 6 needs model runs that are not counted. `isr design:374` makes title suggestions a model stage shown on hand-written reads. `isr design:386` counts 5 runs (criteria 1, 5, 9, 11, 12). Criterion 6 has four cases: agree, disagree, bare business-type phrase, thin. Count them (9 of 10), or make "agree" a script rule with an exact definition.

## Not checked

- The Bash timeout in the reader's own session (L3).
- Whether Ads `location_name` values are unique in the list (L9).
- The 140-character arithmetic against the real extension limit (L4).

## Most important

L1, L3 and L6 block a run or a criterion as drafted. L1: two offices have no home read. L3: the office wait is killed at 120 s. L6: the fallback fails criterion 1 at the two small offices.

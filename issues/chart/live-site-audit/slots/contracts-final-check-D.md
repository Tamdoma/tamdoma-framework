# Contracts final-shape check, slot D

2026-11-21. Defects only, against `slots/contracts-final-shape.md`. No repository file edited, no paid call. Local checks ran with `bun -e`, `jq` and `grep` from the repo root and wrote nothing. Paths are relative to the framework repo root.

Tiers: T1 committed file read or run today. T5 my reasoning.

Five defects. X1 and X2 change what L1 and L2 must do. X3 and X4 block a step as written. X5 is small.

## X1. Item 3: the manifests' `created` is not the volume date

This corrects my own D2.

- T1: `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/` holds 12 manifests, `created` from 2026-11-15T21:37 to 2026-11-16T20:49.
- T1: the last four manifests hold only `reused` rows, with no `time`. The office-code `search_volume` tasks were answered once, at 2026-11-16T16:10:07 (`time` on the `answered` rows).
- T1: `ManifestTaskRow` in `integrations/dataforseo/shared.ts` has `state`, `time` and `fingerprint`. `Manifest.created` is the batch start.

Consequence: every $0 rerun of the keyword run writes a new manifest. "The manifests' `created`" is then either ambiguous (12 values) or the newest one, which is later than the data. The printed date moves forward while the numbers stay old.

What removes it: the volume date is `time` on the `answered` row of the `search_volume` task sent at that office's `ads_location_code`. Rows link across manifests by `fingerprint`.

Related, low confidence (I read grep lines only): a targeted office run uses `<deliverable_dir>/targeted/<office>/` as its run folder and merges into `<deliverable_dir>/phrases.yaml` (`subroutines/targeted/select-office.md` step 2, `apply-change.md` step 1). Its new answers and `plan.yaml` may sit outside the folder the audit is given. If no `answered` row is found for a volume, the report prints "date not recorded".

## X2. Item 3: the page-id join gives the phrase, not the office

T1, counted today over the buffalo `page-plan.yaml` and `phrases.yaml` fixtures:

- `phrases.yaml` `pages[]` entries hold `page` and `queries` only. No office, no volume.
- Volumes sit under `offices[].services[].terms[]` and differ per office. "bed bug exterminator" is 390 in buffalo-ny, 40 in niagara-falls-ny, 10 in sanborn-ny.
- 33 of 36 `SERVICE-LOCATION` queries and 11 of 12 `SERVICE` queries have more than one volume across offices.
- A `SERVICE-LOCATION` route names its office only through `parent.route`, which points at a `LOCATION` route with `offices[].office`.
- The 12 `SERVICE` routes (`service/bed-bugs`) and the home route have no office at all.
- The home query and the 3 `LOCATION` queries ("pest control") have no volume under any office's `terms`.
- The 25 `SERVICE-AREA` routes have no `pages` key, so they have no query.

Consequence: L2 cannot pick a volume for 45 queries without an office rule. L1 cannot count pack tasks for the 13 pages with no office, so the preflight task count is undefined. "One search point per office" has no office to use for them.

What removes it, stated once in the design:

- Office of a page: the route's own `offices[].office`, else its `parent.route` followed to a `LOCATION` route.
- A page with no office is read at every office and shows one volume per office. Most of those tasks are the same as the office pages' tasks, so they reuse at $0.
- A query with no recorded volume prints "volume not recorded".
- A route with no `pages` key is listed as "no query planned", beside the `keyword: '-'` skips.

## X3. Items 5 and 7 conflict: the SERP list needs a path or a country, and neither is an input

- T1: item 5 reads `locations-<country>.json`. Item 7's inputs are site URL, two run folders and the business folder.
- T1: `facts/gbp-profiles.yaml` holds `read_place` and no country or code (`.claude/hooks/tests/fixtures/ia-spine/buffalo/business/facts/gbp-profiles.yaml`).
- T1: `arch-research-keywords/SKILL.md` takes the list as an input, `serp_list`. `integrations/dataforseo/README.md`: `locations --country <country>`.

Consequence: L1 cannot name the file, and the halt cannot name the command to run, because `--country` is unknown.

What removes it: a fifth explicit input, the SERP list path. The halt names the path it expected.

Same item, smaller: the shape names the location form for `serp` only. `business-info` also requires one location field. The committed `business-info-live.json` was sent with `location_code` 1022764, so the same resolved code covers both. State it.

## X4. Item 8: the final proof cannot run on the committed recordings as written

- T1: `fingerprintTask` in `shared.ts` hashes the endpoint and the whole task. An answer is reused only on an exact match.
- T1: `serp-live.json` was sent with keyword "exterminator buffalo ny". No `pages[].queries` entry in the buffalo `phrases.yaml` holds that phrase.
- T1: the committed `business-info` recordings use `cid:` or a name keyword. None uses `place_id:`, which is what L1 writes.
- T1: the fixture keeps answers beside the run folder (`phrases/buffalo/answers/`), not inside it. `subroutines/output/write-phrases.md` uses `<run>/answers`, which is what item 3 expects.

Consequence: L1's real task files match no saved answer. The proof then either dispatches paid tasks, which the locks forbid, or is quietly run on hand-picked tasks and stops proving that L1's output feeds L2.

What removes it: signposts 5a already allows synthetic fixtures. The proof uses synthetic answers built from the recordings and saved under L1's task fingerprints, a run-folder fixture with `answers/` inside it, and page HTML from committed files through an injected fetch. A live GET in a committed proof is not repeatable.

## X5. Item 6: a cited business record is outside what the check accepts

- T1 (final shape text): the check accepts "an evidence row or a saved file in the run folder". The same item says a record-settled fix "cites the record". Records sit under `.spec/shared/business/`, outside the run folder.

Consequence: an item whose source is the record file fails the check, or the check is later widened to any path.

What removes it: L2 already reads the records (item 8). It writes each compared record value as an evidence row with its record path. The item's source is that row.

## Checked and found sound

- Item 1: `approval_required` on a skill phase. The SKIP refusal in `hook-state-checkpoint.ts` tests only the flag, and `.claude/docs/phase-lifecycle.md` allows it on any checkpoint phase.
- Item 7: all 12 fixture manifests carry `language_code: en` on every task.
- Item 3: volumes are per office, so `plan.yaml` office `ads_location_code` is the right place once X2 names the office.

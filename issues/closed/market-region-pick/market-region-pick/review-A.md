# review-A — market-region-pick (check.review, initial)

Base: `9948b97f87` · Reviewed head: `6ab8f396e8` · Verdict: **fix**

Evidence read: `git diff 9948b97f87..6ab8f396e8` (21 files), plan.md, brief.md, design.md, implementation/report.md, kept logs (`check mr-c1/mr-c2/mr-c2-check/mr-c6/ia-spine-full/bfc-full/cheap` all exit 0; `verify leaf 6ab8f396e8: green`).

## Fix

### F1 — Pick is restricted to the rank-top region; a lower-ranked covering region can never win

- **Location:** `keyword-research.ts` `buildPhrases`, `marketRegions` computation (~line 795).
- **Defect:** the code checks `covering(rankedRegions[0])` only. When the top-ranked region does NOT cover every office but a lower-ranked one DOES, `market_regions` records every candidate in rank order — the covering region loses instead of winning.
- **Design/brief violated:** seed decision #697 — "Pick the region that covers every office. Among those, pick the one people know and search the most" (the pick set is regions covering every office, ranked by volume); design point 4 — "regions covering every office, ranked by volume … `market_regions` holds the winner." Brief criterion 4's "stdout names each region's coverage and the reason it won" implies the winner is picked from covering regions, not that `market_regions[0]` dictates coverage.
- **Realistic source:** `market.yaml` with `{name:'North Towns', offices:[buffalo-ny]}` volume 40 ahead of `{name:'Western New York'}` (full-cover) volume null — a real record the records skill accepts (mr-c2 tests prove the forms are accepted). `build-phrases` on this business emits `market_regions` with no winner: `/` and `/<service>` cells then print bare terms even though a fully-covering region exists — wrong IA keywords today (criterion 6 consequence).
- **Repair direction:** pick `rankedRegions.find(covering)` as winner when one exists; keep-all only when no region covers every office.

### F2 — No criterion proof covers the defect in F1

- The `[mr-c1]` hand test's `partial` case has no covering region, and `[mr-c6]`'s `mixed` case (`partial` first, covering second) asserts the bare term — it encodes the buggy rule. A correct-rule proof needs a case where a non-first-ranked covering region wins (e.g. partial volume 40, covering volume null → covering wins). Same-criterion case, existing runner/fixtures; no new machinery.

## Nits

- `handInputs` still emits `homepage.region: null` in stage-4 hand files — parses under the now-optional key and matches "absent region" semantics; only cosmetic (deferred: touching it churns every hand test for no behavior change).
- `PLAN_SHAPE` drops `refused_regions` outright while `PHRASES_SHAPE` tolerates legacy `homepage.region` — asymmetric, but old `plan.yaml` is never re-read after regeneration (D8). No consequence today.

## AREA.md

None in the reviewed diff.

## Notes

- One self-review defect found after commit; no seat commits during check.review, so F1/F2 go to repair (check.repair routes per the repair split; the proof change is a criterion-case correction B can make with unchanged product code… F1 needs product code + proof → likely `Handed to A` pair under the routing rule).
- `homepage.region` readers: confirmed only `placeCells` (now `market_regions`); `competition-reads.ts` uses `homepage.term` only. Matches plan D9.
- Fingerprint verified at planning; emitted task `['pest control western new york','pest control buffalo niagara']@21167` → `7c3e1b1b3f188988` = copied N9 answer.

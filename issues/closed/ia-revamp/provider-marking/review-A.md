# Review A: provider-marking (check.review)

Base `d35f2003ad`. Reviewed head `d402d72d5a` (tree equal to `62a3157324`; `d402d72d5a` is a trailer-only empty commit).

Verdict: `nits`.

## Diff against plan

- D1/D2 `group-terms.md`: Local bullet keeps "`provider` is required, and `{}` is allowed", "Every marked term sits in that service's own group", "A service may have none", "never add them here"; adds provider words from business records, T1-T4 as in the brief, failing terms stay in their group with volume, best-first. Example marks no "ant control", uses a plumbing `drain-cleaning` offering, one rejected term per test. No settings list; `check-groups.ts` and `checkGroups` unchanged. Matches.
- D3 `localHeadTerm`: `compareText` key removed; volume, then `namesCity`, then stable list order; all-null branch untouched; comment updated. Matches.
- D4 `hubHead`: sort by `summed` only, null as -1, same ordering as `byVolume` without its text key; `byVolume` kept for its other callers. Matches.
- D7 README:41 exception sentence present. Matches.
- D6 only `phrases/buffalo/**` re-recorded; national and e-commerce untouched (`git diff --exit-code` green in report).

## Criterion 1: T1-T4 verdict per head (A's own read)

City-phrase heads: none. Pinned heads: none. Every distinct office head and every hub page query in the re-recorded `phrases.yaml` (listing via the plan's `bun -e` command and a pages read):

| Head | Where | Verdict |
|---|---|---|
| bed bug exterminator | 3 offices, hub | pass |
| rodent exterminator | buffalo, hub | pass |
| rodent control near me | niagara falls, sanborn | pass (job name + near me) |
| ant exterminator | buffalo, hub | pass |
| ant exterminator near me | niagara falls, sanborn | pass |
| bee removal near me | 3 offices, hub | pass (job name + near me) |
| cockroach exterminator | 3 offices, hub | pass |
| wasp exterminator | buffalo, niagara falls, hub | pass |
| wasp exterminator near me | sanborn | pass |
| mouse exterminator near me | 3 offices, hub | pass |
| mosquito control near me | 3 offices, hub | pass (job name + near me) |
| rat exterminator | 3 offices, hub | pass |
| flea exterminator | 3 offices, hub | pass |
| fly exterminator | 3 offices, hub | pass |
| tick exterminator | 3 offices, hub | pass |

The old heads named in the brief ("pest control for rats", "mosquito mosquito control", "exterminator and fleas", "carpenter ant control", "wasp nest disposal", "mouse pest control") are gone from office heads and hub queries. Home stays "pest control" (homepage rule, unchanged by this leaf).

## Grouping side effects

Compared old and new `groups.yaml` assignments: one term changed group ("rat rodent control" now in rats), unfit 259 to 263. Broad pest-control and exterminator terms sit in the same groups as before, so grouped volumes and service order did not shift from the new example.

## Verification evidence

From `implementation/report.md`, checked against log files in `implementation/`:
- Criterion 2: `check pm-c2-final: 0` on `62a3157324`, after the last change to the test and `keyword-research.ts`. Red before the fix: `check pm-c2-red-head: 1`. Plan K1-K4 red logs present.
- Criterion 3: `check pm-c3: 0` (kig-c1, 6 pass) on the re-recorded outputs.
- Criterion 4: `check pm-c4-replay-final: 0`, `check pm-c4-bytes-final: 0`; README sentence read above.
- Criterion 5: `check pm-c5-cost: 0` (prints `true`), `check pm-c5-no-paid-answer: 0`, `check pm-c5-groups: 0` (prints `ok`); `run/log.md` lists spent $0 for both new manifests.
- Criterion 6: `check pm-c6: 0` (stage 2, 28 pass).
- Checks: `akrogon verify` green on `62a3157324`, receipt reused for `d402d72d5a` (same tree).
- Grant count audit: one `check-pm-buffalo-r1-*.log`, one `pm-buffalo-r1` start/end pair in `issues/timings.jsonl` (exit 0, 198.6 s); matches L1 (grants[1] 1 of 3, grants[0] $0). No unexplained paid activity.
- No reruns by this seat: no code change since the proofs and no specific concern.

## Docs

`group-terms.md` is the changed doc and matches the brief. `SKILL.md` states no tie order or marking rule beyond "marks the terms a searcher types to hire a provider", still true. No `AREA.md` or index pointer touched. No other documented behavior changed.

## Nits

- N1 Some marked non-head terms are weaker than the heads, for example "flea control exterminator" (two provider words, odd order) and "exterminator for roaches". Deferred: criterion 1 judges heads only and every head passes. Promote to a Fix if a recorded head or hub query fails T1-T4.
- N2 The example places "plumber near me" in the `drain-cleaning` group to show a T2 reject, while the grouping rule says a term goes to the one offering a searcher wants. A model could read this as "put wider-trade terms in a service group". Deferred: in this run broad terms kept their old groups. Promote if a re-record moves broad trade terms into service groups and shifts grouped volume.
- N3 `meta.json` `dataforseo` still reports $0.63 / 7 because `dataforseoSpend` sums the seeded older manifests (plan D9, pre-existing driver behavior). Deferred: outside this leaf's owned paths; the real cost is proven from the new manifests. Promote if a criterion or consumer reads `meta.json` as the run's cost.

# Brief: provider-marking

## What

Tightens local provider marking in the merged `arch-research-keywords` skill (keyword-intent-geo, merged at d35f2003ad) so a local head term is a query a searcher types to hire a provider. A defect in merged work goes in a new leaf, so this leaf edits that code in place (provider-marking Facts). Local route only. National and e-commerce mark nothing and do not change. (A,B,C,D)

- Marking rule (PM1): the rule lives in `subroutines/mapping/group-terms.md` text and example only, with no settings word list and no word check in `check-groups.ts`. A marked local term passes four tests, judged by the model. T1: it names a provider of this trade, or says "company", "service" or "near me"; a trade's own job name counts with "service" or "near me". T2: it names the whole service, with no subtype and no wider trade. T3: it has no extra word (best, cheap, 24 hour, a place in the home or yard). T4: normal words in normal order, none repeated. A failing term stays in its group with its volume. The example drops the "ant control" mark and shows one rejected term per test, using examples from trades other than pest control. (B,D)
- Tie order (PM2): on an exact volume tie, the term not naming the office city still wins first; the last tie-break moves from text order to the model's `provider` list order, and the model lists provider terms best-first. The all-null fallback is unchanged. (C,D) `hubHead` uses the same list-order tie-break (PM7).
- City phrase fallback (PM3): a service with no passing term gets the office city phrase with `city_only`, as today. (D)
- Tests (PM4): the Buffalo keyword run is recorded again from seeded saved answers (DataForSEO $0). The national and e-commerce recordings stay, and the fixture README's re-record rule gains a local-only exception. (D)

## Why

The operator saw the Buffalo tests read informational queries: "Why is it searching for these things in tests again. Didn't we change what it will do (only search commercial types of queries)?" and "in fact, I want you to change the testing, and redo it. This is not good." then "But only for local businesses." The merged instruction teaches broad marking: its example marks "ant control", and the recorded Buffalo heads include "pest control for rats" (Google shows the county health department first), "mosquito mosquito control" and "exterminator and fleas". A hiring-word list alone still leaves odd heads and text-order ties ("exterminators near me for rats" beats "rat exterminator" at 20) (D F2). (A)

## Done-criteria

1. Check slot B reads every head term in the re-recorded Buffalo `phrases.yaml` against T1-T4 and records one verdict per head in the check report. A head that is the city phrase or a pinned term is recorded as such. Any failing head sends the `group-terms.md` text back for a fix and a new recording inside the grant. No exact head list is expected. (B,C,D)
2. A hand-written `localHeadTerm` case: two provider terms with equal volume, listed as `[rat exterminator, exterminators near me for rats]`, pick "rat exterminator" against text order, and the reversed list picks the other. A tie between a provider term and a term naming the office city still picks the term without the city. The all-null fallback still picks the marked record phrase, else the first listed term, else the city phrase. (C,D) `hubHead` with two equal-volume bare provider terms picks the first listed. (PM7)
3. The existing stage 2 test "every head term is a provider term or the office city phrase" (`.claude/hooks/tests/ia-spine.test.ts`:846, kig-c1) passes on the re-recorded Buffalo outputs. (D)
4. The national and e-commerce phrases replays pass with their recordings byte for byte unchanged, and `.claude/hooks/tests/fixtures/ia-spine/README.md` states that a change to the local route's provider rule re-records only the Buffalo case. (D)
5. The Buffalo re-record logs DataForSEO cost $0, and every grouped term is still in its group or in `unfit` (the existing `check-groups.ts` membership checks). (C,D)
6. The phrases stage of the IA spine passes on the re-recorded Buffalo outputs. (A)

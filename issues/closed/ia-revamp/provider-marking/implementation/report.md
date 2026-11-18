# Implementation report: provider-marking

Mode: serial-solo (every plan wave holds one unit); A implemented with no workers.

Base `d35f2003ad`. Committed head `d402d72d5a` (tree equal to `62a3157324`).

Commits:
- `7668ab04a6` test: pm-c2 tie-order case (plan.synthesis, red first).
- `e340b1a03f` U1: provider rule, tie order, README exception.
- `62a3157324` U2: Buffalo re-record (16 `Test-Change:` trailers, one per changed, added or deleted recording file).
- `d402d72d5a` trailer-only empty commit: the first `check.review` move refused the old pretool capture path, which git had counted as a rename. `akrogon verify` on it reused receipt `bdb87461-be6f-4d8b-b83e-62e0d64bc276` (same tree); `akrogon phase provider-marking check.review --slot A` printed `moved check.review`.

## Refresh

- Implement start: fetched origin, `origin/main` = `d35f2003ad`, rebase "up to date", head `7668ab04a6`, `AKROGON_BASE` `d35f2003ad`. No movement.
- Implement end: fetched origin, `origin/main` = `d35f2003ad`, rebase "up to date", head `62a3157324`. No movement.

## Changed files

- `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md` (D1, D2): Local route bullet keeps its rules, adds provider words from the business records, T1-T4, failing terms stay in their group, provider terms best-first. Example replaced by a plumbing `drain-cleaning` offering with two marked terms and one rejected term per test.
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (D3, D4): `localHeadTerm` drops the `compareText` key, so the stable sort keeps provider-list order after volume and the no-city key. `hubHead` sorts by summed volume only, keeping list order. Comments updated. `byVolume` and `checkGroups` unchanged.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` (D7): re-record rule gains the local-only Buffalo exception.
- `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/**` (D6): one recorded run.

## Grant count lines

Prior use read from `plan.md`: P1 planned, not launched; count 0.

- L1 grants[1] recorded skill runs, bound 3, count so far 0, unit launch; grants[0] DataForSEO, bound $1.00, so far $0. Launch: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo` on head `e340b1a03f` (U2). Outcome: exit 0, `check pm-buffalo-r1: 0 implementation/check-pm-buffalo-r1-1794862325633-2326889.log`, wall 199 s, session `3616928b-f887-4f40-b87c-cf77ba5be052`, model cost $1.0499, DataForSEO $0 / 0 attempts (2 new manifests `manifest-20261116T204917.257-8b9500c0.json`, `manifest-20261116T204921.878-64bbe61e.json`, both spent 0; `meta.json` shows $0.63 / 7 from the older seeded manifests, D9). grants[1] after: 1 of 3. grants[0] after: $0.

## Implement A's T1-T4 read of the recorded heads (pre-read for check slot B)

No head is the city phrase and none is pinned. 15 distinct heads over 36 office/service rows:

| Head | Offices | T1 | T2 | T3 | T4 |
|---|---|---|---|---|---|
| bed bug exterminator | all 3 | provider | whole service | none | ok |
| rodent exterminator | buffalo | provider | whole | none | ok |
| rodent control near me | niagara falls, sanborn | job + near me | whole | none | ok |
| ant exterminator | buffalo | provider | whole | none | ok |
| ant exterminator near me | niagara falls, sanborn | provider | whole | none | ok |
| bee removal near me | all 3 | job + near me | whole | none | ok |
| cockroach exterminator | all 3 | provider | whole | none | ok |
| wasp exterminator | buffalo, niagara falls | provider | whole | none | ok |
| wasp exterminator near me | sanborn | provider | whole | none | ok |
| mouse exterminator near me | all 3 | provider | whole | none | ok |
| mosquito control near me | all 3 | job + near me | whole | none | ok |
| rat exterminator | all 3 | provider | whole | none | ok |
| flea exterminator | all 3 | provider | whole | none | ok |
| fly exterminator | all 3 | provider | whole | none | ok |
| tick exterminator | all 3 | provider | whole | none | ok |

All pass, so no second run was launched; 2 of 3 granted runs remain for a B send-back. Buffalo rats now heads "rat exterminator" (20), replacing "pest control for rats".

## Proofs (all on head `62a3157324` unless noted)

- Criterion 1: judged by check slot B (pre-read above). Listing command in `plan.md`.
- Criterion 2: `akrogon run-check --name pm-c2-final -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "pm-c2|kig-c1"`: `check pm-c2-final: 0 implementation/check-pm-c2-final-1794862357221-2336284.log`. Red before U1: `check pm-c2-red-head: 1` (plan.md). Green on U1 head `e340b1a03f`: `check pm-c2: 0 implementation/check-pm-c2-1794862116503-2324842.log`.
- Criterion 3: `akrogon run-check --name pm-c3 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "kig-c1"`: `check pm-c3: 0 implementation/check-pm-c3-1794862349036-2333204.log` (6 pass).
- Criterion 4: `check pm-c4-replay-final: 0 implementation/check-pm-c4-replay-final-1794862355460-2335934.log` (kig-c8, 3 pass); `check pm-c4-bytes-final: 0 implementation/check-pm-c4-bytes-final-1794862355591-2336203.log` (national and e-commerce trees equal to base). README diff in `e340b1a03f`.
- Criterion 5: `check pm-c5-cost: 0 implementation/check-pm-c5-cost-1794862349160-2333801.log` (prints `true`); `check pm-c5-no-paid-answer: 0 implementation/check-pm-c5-no-paid-answer-1794862349282-2333870.log`; `check pm-c5-groups: 0 implementation/check-pm-c5-groups-1794862349416-2333940.log` (prints `ok`). `run/log.md` "DataForSEO cost": keyword-ideas answered 0, reused 3, spent $0; search-volume answered 0, reused 4, spent $0.
- Criterion 6: `akrogon run-check --name pm-c6 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 2: phrases"`: `check pm-c6: 0 implementation/check-pm-c6-1794862354811-2334010.log` (28 pass).
- Checks: `check cheap: 0 implementation/check-cheap-1794862114820-2314809.log` on `e340b1a03f` (wall 19 s); `akrogon verify` on `62a3157324`: `verify leaf 62a315732400d335eb0d833e8550e2f8339ee138: green` (wall 22 s).
- Targeted during U1: `check u1-pm-c2: 0` (stage 2, 28 pass), `check u1-typecheck: 0` (skills and hooks typecheck, skill shape scan).

## Limitations

- Model marking varies per run; the fixture holds one run.
- Some marked non-head terms are weaker than the heads (for example "flea control exterminator", "bed bug eradication companies"); criterion 1 judges heads only.
- Model cost of the run was $1.05, above the $0.86 estimate; grants[1] bounds run count, not dollars.
- Criterion 1 is unverified until check slot B records its verdicts.

# Plan: provider-marking

Base `d35f2003ad`. Worktree `/home/ivan/.akrogon/worktrees/framework/provider-marking`. Planned test commit `7668ab04a6`.

No brief/design conflict found. The design has no `Open for the plan:` list; the choices below settle the remaining implementation details inside the locked scope.

## Read first

- `docs/reference-index.md:11`: IA spine test and fixture README.
- `.claude/hooks/tests/fixtures/ia-spine/README.md`: stage 2 recording, capture command (:33-37), restart boundary (:39), re-record rule (:41).
- `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md:22-41`: grouping rules, Local route bullet (:28), Local example (:31-41).
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `checkGroups` :605-636 (stays membership only), `localHeadTerm` :657-671, `buildPhrases` :703-790, `hubHead` :770-776, `byVolume` :549-552, `compareText` :176, `hasWord` :174.
- `.claude/hooks/tests/ia-spine.test.ts`: `replayCase` :516, `handRun` :739, kig-c1 Buffalo recording :846, kig-c1 hand-written ties and all-null :895, new pm-c2 case :917, kig-c8 national/e-commerce :1306.
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts`: seeding :163-173, `dataforseoSpend` :212-220 (sums every manifest, seeded ones too).
- `issues/open/ia-revamp/keyword-intent-geo/design.md`: still binding outside this fork.
- `issues/open/ia-revamp/keyword-intent-geo/implementation/report.md:125`: last Buffalo $0 capture (session e65eaa1d, 134 s, 2 new manifests spent 0, meta.json still shows $0.63 from older manifests).
- Lessons used: `learnings/LESSONS.md:13` (record one real run and replay it); akrogon `learnings/LESSONS.md:55` "background wait fails the leaf" (run slow paid captures in the foreground). Resource gaps: none.

## Decisions

- D1 (PM1) `group-terms.md` Local route bullet keeps its current sentences ("`provider` is required, and `{}` is allowed", "Every marked term sits in that service's own group", "A service may have none", "never add them here") and adds: the model takes the trade's provider words from the business records; a marked term passes T1-T4 as stated in the brief; a failing term stays in its group with its volume; list each service's provider terms best-first. No settings list, no `check-groups.ts` or `checkGroups` change.
- D2 (PM1) The Local example drops the "ant control" mark and uses a trade other than pest control (for example a `drain-cleaning` offering of a plumbing business): marked terms such as "drain cleaning service" and "drain cleaning company", and one rejected grouped term per test with its test named, for example T1 "drain cleaning" (job name without "service" or "near me"), T2 "plumber near me" (wider trade), T3 "24 hour drain cleaning service" (extra word), T4 "drain cleaning drain service" (repeated word). Rejected terms stay in `assignments` and are absent from `provider`. Exact wording is the implementer's.
- D3 (PM2) `localHeadTerm` sort keys become volume, then `namesCity`, then nothing: the `compareText` key is removed, and `Array.prototype.sort` stability keeps `unique([...marked, cityPhrase])` order, so the provider-list order decides and the city phrase sorts after every listed term. The comment at :657-658 says "then provider-list order". The all-null branch :669-670 is unchanged.
- D4 (PM7) `hubHead` sorts `marked` by `summed` volume only (null last), with no `compareText` key, so stable sort keeps list order. `byVolume` stays unchanged for its other callers (`cut-ideas` :574, `headTerm` :646, service `terms` :739). The hub comment at :770 says "then provider-list order".
- D5 (PM3) No code change for the city phrase fallback: `city_only` stays as computed at :728.
- D6 (PM4) Re-record only Buffalo with `capture-phrases.ts --case buffalo` from a clean committed head holding D1-D4 and D7. National and e-commerce recordings are not touched.
- D7 (PM4) `README.md`:41 gains one sentence: a change limited to the local route's `provider` rule in `group-terms.md` re-records only the Buffalo case, because the national and e-commerce runs write no `provider` map and their plans and candidate lists, which the replay checks, do not change.
- D8 Recording budget: implement A launches at most 2 recorded runs (one expected, one more only if A's own T1-T4 read of the heads finds a failing head), keeping at least 1 of the 3 granted runs for a check slot B send-back. Each launch runs in the foreground through `akrogon run-check`; when a run may outlast one tool call, A waits on it inside the same turn and never ends a turn while it runs.
- D9 Criterion 5 cost proof reads the manifests the new run adds and the run log's "DataForSEO cost" section, not `meta.json`, because `dataforseoSpend` sums the seeded older manifests too ($0.63 from earlier runs). `capture-phrases.ts` is not changed.
- D10 Every changed old file under `.claude/hooks/tests/fixtures/` (the Buffalo recording files and `README.md`) is a `src/test-files.ts` path, so each commit changing one carries a `Test-Change:` trailer per changed old file, citing this leaf's brief PM4 and the real run (session id) for the recording, and brief criterion 4 for the README.

## Interfaces

- `localHeadTerm(marked, cityPhrase, recordPhrase, city, volumeOf): { head_term; volume }` keeps its signature.
- `groups.yaml` shape unchanged: `provider: { <service>: [<term>, ...] }`, now read as best-first.
- Capture: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo`. The `.env` is consumed only by that process. `akrogon status provider-marking` shows no `Missing:` line, so DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD are present.

## Units and waves

Serial-solo: every wave holds one unit, so A implements the plan itself with no workers.

- Wave 1, U1 rule and tie order. Owns `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md`, `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`, `.claude/hooks/tests/fixtures/ia-spine/README.md`. Shared test resource: none (hand-written inputs). Prerequisite: none. Delivers D1-D5, D7.
- Wave 2, U2 Buffalo re-record. Owns `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/**`. Shared test resource: the Buffalo fixture, grants[0] (DataForSEO) and grants[1] (recorded runs). Prerequisite: U1 committed (the capture archives HEAD and needs a clean worktree). Before launch A runs the free stage 2 filter on the U1 head; it must be green on the old recording (it was green with the D3/D4 change applied: `check pm-c2-temp-decision-green: 0`). Delivers D6, D8-D10.

Checklist:

- [ ] U1 `group-terms.md` Local bullet and example (D1, D2): criterion 1.
- [ ] U1 `localHeadTerm` and `hubHead` (D3, D4): criterion 2.
- [ ] U1 fixture `README.md`:41 local-only exception (D7): criterion 4.
- [ ] U2 Buffalo recording (D6, D8-D10): criteria 1, 3, 5, 6.
- [ ] Implement A writes its own T1-T4 table of the recorded Buffalo heads in `implementation/report.md` before `check.review`.

Docs, one line each:

- `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md`: agent doc, the rule itself (U1).
- `.claude/hooks/tests/fixtures/ia-spine/README.md`: re-record rule (U1).
- `.claude/skills/arch-research-keywords/SKILL.md`: unaffected; its "marks the terms a searcher types to hire a provider" still holds and it states no tie order.
- `docs/reference-index.md`: unaffected.

## Grant count lines

No launch in plan.synthesis. Prior use for this leaf: none (no earlier artifact holds a count line; the grants are new on 2026-11-16).

- P1 grants[1] recorded skill runs, bound 3, count so far 0, unit launch; grants[0] DataForSEO, bound $1.00, so far $0. Planned for implement U2: capture-phrases.ts --case buffalo, expected DataForSEO $0. Not launched.

## Criteria, observations and proof

### Criterion 1: check slot B's T1-T4 verdict per Buffalo head

- Boundary: the model's `provider` marks in the re-recorded `phrases/buffalo/run/groups.yaml` as turned into `head_term` values in `run/phrases.yaml`.
- Before: heads include "pest control for rats", "mosquito mosquito control", "exterminator and fleas", "best backyard mosquito control" (fail T2-T4). After: each head passes T1-T4, or is the city phrase (`city_phrase: true`) or pinned (`pinned: true`).
- Catches: an instruction that still teaches broad marking.
- Observation: B reads every `offices[].services[].head_term` in the re-recorded `phrases.yaml` and records one verdict per head in the check report. Listing command (no yq on this host): `bun -e 'const y=require("js-yaml");const p=y.load(require("fs").readFileSync(process.argv[1],"utf8"));for(const o of p.offices)for(const s of o.services)console.log([o.office,s.service,s.head_term,s.volume,s.city_phrase,s.pinned].join("\t"))' .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`. A failing head sends `group-terms.md` back for a text fix and a new recording inside grants[1].
- Proof is a judged verdict (function over form); no exact head list and no word test.
- Size: minutes. Rerun trigger: any re-record of Buffalo. Model-facing inputs: `arch-research-keywords` SKILL.md, its subroutines (`group-terms.md`), `data/settings.yaml`, `plan-keywords.ts`, `cut-ideas.ts`, `buffalo/business/`, the saved location lists, the skill model pin. Recording: `phrases/buffalo/**`. Real consumers that replay it: the stage 2 Buffalo tests in `ia-spine.test.ts` (kig-c1 :846, kig-c2 :972, kig-c4, kig-c6, kig-c7 targeted and full runs, kig-c12, homepage criterion 3).
- Restart boundary: answers already in `phrases/buffalo/answers/` are seeded before the session (README:39); a failed run saves its answers there.

### Criterion 2: tie order in `localHeadTerm` and `hubHead`

- Test: `stage 2: phrases > hand-written groups: an exact volume tie picks the first listed provider term, a term naming the office city still loses, the hub follows list order [pm-c2]` (`ia-spine.test.ts`:917), plus the existing kig-c1 hand-written test :895 for the city phrase tie and the all-null fallbacks.
- Command: `akrogon run-check --name pm-c2 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "pm-c2|kig-c1"`.
- Boundary: the real `check-groups.ts` and `build-phrases.ts` CLIs on the real Buffalo plan with hand-written groups and answers (three offices, so hub pages exist).
- Before: text order breaks the tie ("exterminators near me for rats" wins at 20). After: provider-list order breaks it.
- Catches: a head or hub term chosen by spelling instead of the model's best-first order.
- Size: seconds. Rerun trigger: `keyword-research.ts` (`localHeadTerm`, `hubHead`, `buildPhrases`), `build-phrases.ts`, `check-groups.ts`.
- Red at planning on base (text order): `check pm-c2-red-base: 1 implementation/check-pm-c2-red-base-1794861872178-2236422.log`, failing at :933, expected head "rat exterminator", received "exterminators near me for rats". Same red on the test commit: `check pm-c2-red-head: 1 implementation/check-pm-c2-red-head-1794861910444-2300887.log`.

Conditions checked (each traced from `groups.yaml` through `GROUPS_SHAPE` `list(text)`, `provider[service]`, `unique`, the stable sort, to `head_term` and the hub page query):

- K1 Equal volume, list `[rat exterminator, exterminators near me for rats]` picks "rat exterminator" (D3). Case: pm-c2 :933. Red: base code is the violation, log above.
- K2 The reversed list picks the other term, so list order and not another fixed preference decides (D3). Case: pm-c2 :934. Red by a temporary edit on top of D3/D4 replacing list order with a record-phrase preference: `check pm-c2-red-v2-record-phrase-not-list: 1 implementation/check-pm-c2-red-v2-record-phrase-not-list-1794861899201-2298691.log`, failing at :934, received "rat exterminator".
- K3 The no-city key stays before list order: a listed-first term naming the office city loses an equal-volume tie, and at offices whose city it does not name it wins by list order (D3). Case: pm-c2 :936 ("buffalo mouse exterminator" listed first, 40 each). Red by a temporary edit on top of D3/D4 dropping the `namesCity` key: `check pm-c2-red-v1-no-city-key: 1 implementation/check-pm-c2-red-v1-no-city-key-1794861897977-2297162.log`, failing at :936, received "buffalo mouse exterminator" at buffalo-ny.
- K4 The hub picks the first listed of two equal-volume provider terms (D4). Case: pm-c2 :939-940. Red by a temporary edit on top of D3/D4 restoring `byVolume` (text order) in `hubHead`: `check pm-c2-red-v3-hub-text-order: 1 implementation/check-pm-c2-red-v3-hub-text-order-1794861899834-2299381.log`, failing at :939, received "exterminators near me for rats".
- K5 A tie between a provider term and the city phrase picks the provider term (D3). Traced reason D3 cannot break it: the city phrase always names the office city (`plan-keywords` makes it the record phrase plus the city, or the record phrase when it already names the city, keyword-research.ts:379), so `namesCity` orders it last before list order is read; it is also last in `unique([...marked, cityPhrase])`. Existing case: kig-c1 :901 (ants, 50 and 50).
- K6 The all-null fallback still picks the marked record phrase, else the first listed term, else the city phrase. Traced reason D3/D4 cannot break it: the branches at :669-670 and :775 read `marked` and `recordPhrase` directly and never read the sort. Existing case: kig-c1 :903-907 (bees, wasps, ticks).
- With D3/D4 applied temporarily, pm-c2 and kig-c1 were green: `check pm-c2-temp-decision-green: 0 implementation/check-pm-c2-temp-decision-green-1794861886775-2294388.log` (7 pass). All temporary product edits were discarded before the test commit; `keyword-research.ts` is unchanged at `7668ab04a6`.

### Criterion 3: existing kig-c1 Buffalo recording test passes on the re-recorded outputs

- Test: `stage 2: phrases > Buffalo recording: every head term is a provider term or the office city phrase ... [kig-c1]` (`ia-spine.test.ts`:846). Existing test, no new test.
- Command: `akrogon run-check --name pm-c3 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "kig-c1"`.
- Boundary: `replayCase('buffalo')` rebuilds plan and candidates from records and answers, runs `check-groups.ts` and `build-phrases.ts` on the recorded groups.
- Before: green on the old recording. After: green on the new recording, with the head volume equal to the highest known volume among marked terms and the city phrase.
- Catches: a recording whose heads are not provider terms or the city phrase, or a stale plan or candidate list.
- Size: seconds. Rerun trigger: any change to the Buffalo recording or `keyword-research.ts`.

### Criterion 4: national and e-commerce untouched, README states the local-only exception

- Tests: `stage 2: phrases > national: ... [kig-c8]`, `e-commerce: ... [kig-c8]` (:1306) and `national: a record phrase within one Ads bucket ... [kig-c8]`.
- Commands: `akrogon run-check --name pm-c4-replay -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "kig-c8"` and `akrogon run-check --name pm-c4-bytes -- git diff --exit-code d35f2003ad -- .claude/hooks/tests/fixtures/ia-spine/phrases/national .claude/hooks/tests/fixtures/ia-spine/phrases/ecommerce`.
- README: B reads `git --no-pager diff d35f2003ad -- .claude/hooks/tests/fixtures/ia-spine/README.md` and judges that it states the local-only re-record exception (D7).
- Before/after: both replays green, both recording trees byte for byte equal to base.
- Catches: a change that silently shifts national or e-commerce heads, or a re-record outside grants[1]'s stop line.
- Size: seconds. Rerun trigger: `keyword-research.ts`, national or e-commerce fixtures.

### Criterion 5: re-record cost $0 and membership holds

- Commands, after the U2 commit:
  - `akrogon run-check --name pm-c5-cost -- sh -c 'git diff --name-only --diff-filter=A d35f2003ad HEAD -- .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers | grep manifest- | xargs -r jq -e -s "length > 0 and all(.totals.spent == 0 and ([.tasks[].attempts | length] | add) == 0)"'`: every manifest the run added has spent 0 and 0 attempts.
  - `akrogon run-check --name pm-c5-no-paid-answer -- sh -c 'test -z "$(git diff --name-only --diff-filter=AM d35f2003ad HEAD -- .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers | grep -v manifest-)"'`: no keyword-ideas or search-volume answer was added or changed.
  - The run's `run/log.md` "DataForSEO cost" section lists spent $0 for each manifest (read by B).
  - Membership: `akrogon run-check --name pm-c5-groups -- bun .claude/skills/arch-research-keywords/scripts/check-groups.ts --plan .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/plan.yaml --candidates .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/candidates.yaml --groups .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/groups.yaml` prints `ok`; `replayCase` in criterion 3 runs the same check.
- Catches: a seeding miss that pays DataForSEO, or a marking change that drops or duplicates a grouped term.
- `meta.json` `dataforseo` keeps the older manifests' $0.63 (D9); it is not the run's cost.
- Size: seconds. Rerun trigger: any Buffalo re-record.

### Criterion 6: phrases stage passes on the re-recorded outputs

- Command: `akrogon run-check --name pm-c6 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 2: phrases"`.
- Baseline on base: `check baseline-ia-spine-phrases: 0 implementation/check-baseline-ia-spine-phrases-1794861790620-1849789.log` (27 pass, about 8 s). After the test commit the stage holds 28 tests and pm-c2 is red until U1 lands.
- Catches: any Buffalo consumer test (pins, targeted runs, volumes, homepage, geo areas) broken by the new recording.
- Size: seconds. Rerun trigger: any change to `keyword-research.ts`, the stage 2 scripts or any phrases recording.

## Limitations kept

- Model marking varies per run and the fixture holds one run; a wrong head on a real project is fixed by a pin after the IA stop (design Risks).
- Head volumes drop and more heads become the city phrase, often with unknown volume.
- A natural hiring query can still return a mixed results page; wording does not promise the page's make-up.

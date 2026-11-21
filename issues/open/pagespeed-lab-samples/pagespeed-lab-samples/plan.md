# Plan: pagespeed-lab-samples

Slot A plan.synthesis, 2026-11-21. Sources: leaf `brief.md` + `design.md`, fork `issues/chart/seo-audit-lane/forks/pagespeed-samples.md` `## Taken` + Correction 2026-11-21. No `Open for the plan:` questions in the design; the choices below resolve implementation detail without reopening locked scope.

## Read-first

- `integrations/pagespeed/commands/collect.ts` — `labPass`, `runPsiSlot`, `persist`, `refreshSummary`, `checkIdenticalFailure`, `collect` orchestration.
- `integrations/pagespeed/shared.ts` — `LabSlot`/`PagespeedFile` types, `RETRIED_STATUSES`, `parsePagespeedFile` (boundary parser pattern to mirror), `setPagespeedRuntimeForTests`.
- `integrations/tests/pagespeed.test.ts` — stubbed-fetch harness (`installRuntime`, `calls`, `seedRun`, `readResult`), quota/resume tests to update.
- `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` — real PSI 200 body; `lighthouseResult.fetchTime` `2026-10-14T01:14:01.244Z`, LCP 11815.98, score 0.63. Derived copies mutate `fetchTime` and `audits['largest-contentful-paint'].numericValue`.
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — `rankPagespeed` consumer; reads `pagespeed.json` only, writes `pagespeed-ranked.json` (tmp + rename).
- `integrations/pagespeed/README.md` — human doc describing one fetch per slot; affected, updated by D9.

## Decisions

- **D1 — Sidecar shape.** `pagespeed-samples.json` in the run folder: `{ "lab": { "<url>": { "<strategy>": LabSampleSlot } } }` where `LabSampleSlot = { open: boolean, attempts: { slot: LabSlot, fetch_time: string | null, counted: boolean }[], spread: Record<string, { low: number; high: number }> }`. Every recorded attempt is a `runPsiSlot` result (`measured` or `page_error`) with its verdict kept in `counted` (a `measured` slot whose `fetch_time` repeats an earlier counted sample of that slot is `counted: false`; a missing `fetchTime` counts and is never a duplicate). `spread` is recomputed over counted samples per `LAB_METRIC_IDS` after each counted sample. No field-slot data; the sidecar is lab-only.
- **D2 — Closure and eligibility.** A sidecar entry is created on the first recorded attempt with `open: true` and closes when `attempts.length === 5` or `(attempts.length - counted) === 2` (the 2 duplicate extras). Sampling eligibility comes from the sidecar only: entry `open === true`, else (no entry) lab status in `RETRIED_STATUSES` — which covers `pending`, `api_error`, `quota_exhausted` and pre-change folders. A closed entry is final whatever the lab status holds (e.g. `api_error` written after the last recorded attempt).
- **D3 — Projection.** For each lab slot holding a sidecar entry, `pagespeed.json`'s lab slot is rewritten at collect start: representative sample when `counted > 0` (counted samples sorted by `largest-contentful-paint` ascending, index `floor((n-1)/2)`; score, all metrics, opportunities, run_warnings, lighthouse_version, fetch_time, lcp_diagnosis all from that one sample), else `page_error` (every recorded attempt is `page_error` when counted is 0 — api_error/quota are never recorded). This is the rebuild path: sidecar present + `pagespeed.json` absent/stale rebuilds lab state with zero PSI calls.
- **D4 — Round-robin `labPass`.** Eligible slots are ordered by `file.urls` index then `STRATEGIES` order. Rounds run until a round makes no PSI call or quota stops: in each round each open slot makes one call in order. Per call: `runPsiSlot` → `'quota'` sets the quota flag, records nothing, slot's JSON slot becomes `quota_exhausted`; `api_error`/`page_error`/`measured` writes the JSON slot; measured/page_error also appends the attempt to the sidecar and recomputes spread. After every call: persist sidecar by tmp + rename first, then `persist(file, filePath)`. When the quota flag is set, every not-yet-visited eligible slot is written `quota_exhausted` and persist follows (today's marking, kept). HTTP retries inside `callApi` and `quota`/`api_error` results never touch the sidecar.
- **D5 — `processed`.** `refreshSummary` gains the samples object: `file.processed = !retried && !anySidecarSlotOpen` so an open slot (quota stop, duplicate-early close under the bound, interrupted run) keeps `processed` false; `full_lab_coverage` is unchanged (over `pagespeed.json` statuses).
- **D6 — Old folder.** No sidecar file → eligibility falls back to `RETRIED_STATUSES` on the lab slot exactly as today; a `measured` slot never gets a call and no entry is created for it.
- **D7 — `checkIdenticalFailure`/`recordSlot` stats.** `stats.attempted` counts PSI calls (unchanged). `measured` results append to `stats.measured`; `api_error` results append to `stats.apiErrors`. Identical-failure HoldError behavior is unchanged.
- **D8 — Boundary parser.** `parsePagespeedSamplesFile` in `shared.ts`, mirroring `parsePagespeedFile`'s require-style validation (`open` boolean, `attempts` array of `{ slot: validateLabSlot, fetch_time: string|null }`, `spread` record of `{low, high}` numbers). Called on the sidecar text at collect start; a malformed sidecar is a `pagespeedError` and stops the run — never silently re-sampled.
- **D9 — Docs.** `integrations/pagespeed/README.md` gains the up-to-5-samples/median-LCP behavior and the sidecar file description. No other doc names the one-call behavior; no agent doc is affected.
- **D10 — Serial-solo structure.** Two units sharing `collect.ts`-area code land serially (U2 depends on U1's parser); the README unit is disjoint and shares wave 1 with U1. Every wave holds ≤ 2 units; since no two product units can run together, A implements solo or with at most the wave-1 pair.

## Units and waves

| Wave | Unit | Owns | Depends on |
| --- | --- | --- | --- |
| 1 | U1: sidecar contract | `integrations/pagespeed/shared.ts` (`PagespeedSamplesFile` types, `parsePagespeedSamplesFile`, `representativeSample`/`spread` helpers if they live there) | — |
| 1 | U3: README | `integrations/pagespeed/README.md` | — |
| 2 | U2: sampling collect | `integrations/pagespeed/commands/collect.ts` (`labPass` rounds, projection/rebuild, `persist`/`refreshSummary` samples param, `collect` sidecar load/write) | U1 |

The leaf's test cases in `integrations/tests/pagespeed.test.ts` are written and committed by A in this pass, before product code.

## Criterion → proof map

Proof runner for every criterion: `akrogon run-check --name <label> -- bun test --isolate ./integrations/tests/pagespeed.test.ts` (the brief's named suite; runner exists at AKROGON_BASE). All new cases are red now (no sidecar exists); the two updated cases are red on their changed assertion only.

- **C1** (rounds, 5-sample stop, median-LCP representative, sidecar holds every attempt + per-metric low/high): new test `lab sampling > collects up to 5 samples per slot in rounds and writes the median-LCP sample`. Observation: decode `url`+`strategy` of `psiCalls()` → each slot's k-th call precedes every other slot's (k+1)-th call; per-slot call count ≤ 5; `pagespeed.json` lab slot equals the sample with median LCP (score + all metrics + `lcp_diagnosis` node_label from that one derived copy); sidecar attempts length, counted flags, and `spread` low/high recomputed independently in the test. Boundary: stubbed fetch → real collect → files. Size: seconds. Rerun trigger: any diff to `labPass` or the sidecar.
- **C2** (fetchTime duplicate rule; no-fetchTime counts; ≤2 duplicate extras): new test `lab sampling > a repeated fetchTime is an uncounted duplicate and two extras close the slot`. Observation: slot fed identical `fetchTime` twice → sidecar counted 1, 2 attempts, `duplicate_of` markers; a queue [dup, counted, dup, dup] → slot closed at 3 counted + 2 extras after exactly 5 calls (not 7); a `fetchTime`-deleted variant counts every time. Condition check: the equality test is against *counted* samples only — a dup of a dup still burns budget (variant A, dup-of-A, dup-of-A asserts extras 2 while counted stays 1). Boundary: same as C1. Size: seconds.
- **C3** (attempt = recorded measured/page_error result; HTTP retries inside `runPsiSlot` not attempts; `api_error`/`quota` not attempts and keep `RETRIED_STATUSES`/`checkIdenticalFailure`; closes after 5 attempts + extras; all-`page_error` slot is `page_error`): new test `lab sampling > page_error attempts count and api_error/quota are not attempts`. Observation: one slot queued `500,500,500,500` (api_error) → sidecar attempts unchanged, lab slot `api_error`; a 404-lighthouse slot → 5 attempts, lab `page_error`, and a second collect makes 0 PSI calls for it (final); api_error slot closed by attempts keeps lab `api_error` and gets no rerun call. The transient-500-then-200 sub-case asserts the api_error consumed no attempt (subsequent counted variant is sample #2). Condition check: 4 `runtime.fetch` calls per api_error prove retries are not attempts. Boundary: same. Size: seconds.
- **C4** (post-quota slot with counted samples written measured, stays open in sidecar; rerun takes only remaining attempts, including zero for a slot stopped at its last allowed attempt): new test `lab sampling > a quota stop keeps counted samples measured and a rerun completes only remaining attempts`. Observation: slot0 gets 5 variants then slot1 gets 2 then 429 → after run 1 slot0 `measured`+closed, slot1 `measured` (projection from 2 samples) with `open: true`, untouched slots `quota_exhausted`, `processed` false; run 2 serves distinct fetchTimes → slot0 0 calls, slot1 exactly 3, untouched slots exactly 5 each; final `processed` true. Condition check: recorded-attempt non-repeat verified by slot0's zero calls and by unique fetchTime per rerun call. Boundary: two real collects over the same run dir. Size: seconds.
- **C5** (sidecar first, rebuild without PSI call): new test `lab sampling > deleting pagespeed.json rebuilds it from the sidecar with no PSI call`. Observation: after run 1 delete `pagespeed.json`, run 2 → `psiCalls()` 0, file rebuilt with all six slots' measured projections and counts; `.tmp` files absent. Boundary: real rerun. Size: seconds.
- **C6** (pre-change folder: measured stays final, retriable sampled from zero): new test `lab sampling > a run folder without the sidecar keeps measured final and samples retried slots`. Observation: run 1 (with sidecar), delete the sidecar, rewrite two lab slots to `api_error` and one field slot to `pending` → run 2 makes PSI calls only for the `api_error` slot (5), CrUX only for the `pending` slot (1); a `measured` slot untouched. Condition check: fallback eligibility is `RETRIED_STATUSES`, proven by `api_error` sampling while `measured` stays silent. Boundary: real rerun. Size: seconds.
- **C7** (`parsePagespeedFile` + `rankPagespeed` same ranked shape): new test `lab sampling > the new collect output parses and ranks to the same shape`. Observation: collect, `parsePagespeedFile` on the output, `rankPagespeed(runDir)` → `pagespeed-ranked.json` parses, has `rules.{source,checked}`, and every lab metric the rules cover carries `band ∈ {good,needs_improvement,poor}` + `source: 'lab'` exactly as the single-sample shape. Boundary: product output through both real consumers. Size: seconds.

Updated existing cases (same file, same commit): `quota, retries and resume` first test — rerun PSI call count 6 → 30 (per-call distinct `fetchTime`); `rerun never repeats a final slot` — sidecar deleted to simulate the pre-change folder and PSI calls 1 → 5; `collectMobileSlot` — per-call distinct `fetchTime` so all 5 attempts count.

## Red evidence (plan.synthesis, before product code)

One run `akrogon run-check --name plan-samples-tests2 -- bun test --isolate ./integrations/tests/pagespeed.test.ts` → exit 1, 29 pass / 7 fail; log `check-plan-samples-tests2-1795276610786-86955.log` in the leaf `implementation/` folder. (An earlier label `plan-samples-tests` failed on a missing `node_modules`; `bun install --frozen-lockfile --backend=copyfile` was run in the worktree, the rerun above is the recorded red.)

- C1 test — red: `Expected length: 30, Received: 6` (one call per slot, no rounds).
- C2 test — red: `Expected length: 28, Received: 6`.
- C3 test — red: `ENOENT` on `pagespeed-samples.json` (no sidecar written).
- C4 test — red: `ENOENT` on `pagespeed-samples.json`.
- C5 test — red: `Expected length: 0, Received: 6` (no rebuild; pending lab slots fetched).
- Quota update — red: `Expected: 30, Received: 6`.
- Rerun-final update — red: `ENOENT` deleting the not-yet-written sidecar (the intended assertion cannot be reached on old code; after the sidecar lands it stands in for the pre-change folder).
- C7 test — green on old code as intended: it guards the unchanged ranked shape, which today's output already satisfies; it proves the new output keeps the consumer contract, a guard, not a missing-behavior red.

## Condition checks traced (skill rule)

| Condition (criterion) | Decision it could break | Case or traced reason |
| --- | --- | --- |
| C1 "sample k of every slot before k+1 of any slot" | D4 round loop | T1 asserts strict round-robin order over decoded calls; an interleaved/serial implementation turns this red |
| C2 "spends at most 2 extra calls" / "equals an earlier counted sample" | D2 budget math, D1 counted-set | T2 closes at exactly 5 calls on 2 extras and counts a dup-of-a-dup against the same counted sample |
| C3 "HTTP retries inside it are not attempts" | `callApi` retry loop vs attempt append | T3 counts fetch calls (4 per api_error) while sidecar attempts stay unchanged |
| C4 "repeats no attempt recorded in the sidecar" | D2 eligibility vs D3 projection | T4: closed slot at last attempt gets zero rerun calls; a `measured`-but-open slot gets exactly its remainder |
| C5 "written first by temp file and rename" | D4 persist order | T5 proves the observable result (rebuild with 0 calls); tmp-and-rename mechanism mirrored from `persist`, no `.tmp` residue asserted |
| C6 "retriable slot is sampled from zero" | D6 fallback | T6 seeds `api_error` → 5 fresh calls, `measured` → 0 |

## Implementation notes

2026-11-21 (check.fix): B's check.repair handed A three missing proof cases on the same existing runner and helpers — a median order where the middle call is not the LCP median (C1, strengthens the C1 case's LCP order), an early slot closing at its attempt bound before quota marks later slots (C4, new case), and a stop between the sidecar rename and the `pagespeed.json` write observed through the real write boundary (C5, new case). No plan decision changes.

## Known-red / flake notes

None planned. Suite is stubbed-fetch, temp dirs only, no paid or live call.

## Environment

`env: []`, `env_names: []` — no credential is consumed. `akrogon status pagespeed-lab-samples` shows no `Missing:` lines. The test suite injects `SENTINEL_KEY` via `makeContext`; no `.env` is read.

## Implementation notes

- 2026-11-21, slot B repair F1. Separate the five regular attempts from duplicate extras in the stop calculation, as required by brief C2–C3 and the design's five-plus-two bound.
- 2026-11-21, slot B repair F2. Restore a counted sample displaced by an earlier API error when quota ends the run, as required by brief C4.
- 2026-11-21, slot B repair F3. Publish the lab projection and update the in-memory sample state only after the sidecar rename succeeds, as required by brief C5.

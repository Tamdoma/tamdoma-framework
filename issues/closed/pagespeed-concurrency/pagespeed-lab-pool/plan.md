# Plan: pagespeed-lab-pool

Leaf: port the operator's two decided speed changes into `integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/README.md`, `integrations/tests/pagespeed.test.ts`, starting byte-for-byte from `issues/chart/ownerless-reports/slots/955-port.patch` (verified in this pass: full patch applies cleanly to the worktree head 62a67b1670, and the test-file part and product part each apply independently under `git apply --include`).

## Read-first

- `integrations/pagespeed/commands/collect.ts` — the ported surface (`labPass`, `fieldPass`, `collect`, `persist`, `persistSamples`).
- `integrations/pagespeed/shared.ts` — slot types, `RETRIED_STATUSES`, `parsePagespeedFile`/`parsePagespeedSamplesFile` (strict shape proofs), `setPagespeedRuntimeForTests`.
- `integrations/tests/pagespeed.test.ts` — the whole proof surface; `installRuntime`, `queueHandler`, `measuredCall`, `measuredQueues`, `slotKey`, `slotCalls` live inside `describe('lab sampling')`.
- `integrations/tests/fixtures/pagespeed/` — recorded PSI/CrUX bodies, `internal_all.csv` (3 eligible URLs), handwritten 429/5xx/hold bodies.
- `integrations/pagespeed/README.md` — the doc the patch extends (+6 lines).
- `issues/chart/ownerless-reports/slots/955-port.patch` — the port bytes.
- `package.json` — `test:integrations` (`bun test --isolate ./integrations/`) is how the repo runs this file inside `framework:verify:core`.

## Open-for-the-plan answer (design's one open question)

Confirmed by reading the base code: `labPass` writes only `entry.lab[strategy]` and `samples.lab` (plus `persist`/`persistSamples`); `fieldPass` writes only `entry.field[formFactor]` and `file.origin_field[origin][formFactor]`. `persist` is fully synchronous (`refreshSummary` + `writeFileSync` + `renameSync` over the whole live `file` object), and JavaScript runs it atomically between microtasks, so whichever pass persists, the write snapshots both passes' latest in-memory fields. A persist from one pass can never drop the other pass's fields: the other pass's updates are already in the same object before its own persist lands, and each write carries the whole object. No defect in the port on this point; nothing to change.

A second checked point, no defect: `refreshSummary`, `statusCounts` and the final `collected` entry are derived from the whole `file` at write time, so concurrent passes cannot skew them.

## Decisions

- D1: Product bytes are the patch's, byte-for-byte, applied with `git apply --include='integrations/pagespeed/commands/collect.ts' --include='integrations/pagespeed/README.md'` at implement time. No rewriting. The one exception the brief itself carves out: nothing — criteria are provable against the port as written.
- D2: The test file at implement time is the patch's test hunks (applied with `git apply --include='integrations/tests/pagespeed.test.ts'`) plus the new cases below, already committed by this planning pass (see commit order).
- D3: Proofs are own-test form over the stubbed runtime: `setPagespeedRuntimeForTests` fetch/sleep/now, recorded fixture bodies, no live PSI or CrUX call, no new proof machinery. The collect boundary (`collect(makeContext())` writing real files in a temp project root) is the real boundary the existing suite already uses; new cases extend the same file.
- D4: A module-scope `installTrackedRuntime(handler)` next to `installRuntime`: same stubbed runtime, plus a logical clock (monotonic counter), a per-call event log `{api, key, start, end}`, `maxInFlight` over concurrent PSI target URLs, and `sameUrlOverlap` when a PSI call starts for a URL already in flight. Existing cases keep `installRuntime` untouched so their timing is undisturbed.
- D5: The "more than six URLs" input is derived in memory from the recorded `internal_all.csv` (insert `https://example.com/spa`, `/med`, `/dental`, `/estate` after the `/about` row). No new fixture file; the extra rows are derived copies of a recorded row, consistent with the file's fixture rule. CSV order (eligible rows): example.com/, /about, /spa, /med, /dental, /estate, sub.other.org/ — positions 3-6 of the pool are the four inserted URLs, position 7 is sub.other.org/.
- D6: Criterion 1 and criterion 2 are proven by one pooled test (T1): the cap (`maxInFlight` exactly 6 over 7 URLs) and per-URL serialization (`sameUrlOverlap` false) share the same run; one test may prove several criteria.
- D7: Criterion 3's overlap proof (T3) is event order, not wall time: `firstCrux.start < lastPsi.end` on the logical clock, plus strict-parse shape proofs of both output files. The unchanged-behavior umbrella of criterion 3 is the rest of the existing suite passing unchanged (the two designed behavior changes excepted, carried by the patch's own case edits).
- D8: Criterion 4 lab-quota is proven by the deterministic T4b: instant 429 responses for url1's mobile chain (quota lands inside the first microtask drain, before any real timer can fire) plus measured responses for url2/url3 mobile gated behind a 25 ms real timer. This needs no test-driven orchestration: the quota outcome is applied before the in-flight mobiles resolve, so their finish-after-quota and their desktop never starting are both forced, not raced. Plus the patch-version uniform-429 case extended with field-completion assertions (T4a).
- D9: Criterion 4 lab-hold is proven by T5 (7 URLs): the holding URL makes exactly one call, the six pool positions already in flight when the hold lands (positions 1-6 — they all start before the first response resolves, a traced structural fact of the pool: `failed` is only set in a response's continuation, by which time every worker has pulled its item) each complete their current round and nothing more, the seventh position is never called, the field pass completes, collect throws after both passes settle, and both files' bytes are unchanged 50 ms after the throw (the no-write-after-return clause).
- D10: Criterion 4 field-hold is proven by T6: first CrUX response is the recorded invalid-key body, all PSI slots complete, exactly one CrUX call is made, collect throws. On the base this behavior is identical (serial lab completes before field even starts), so there is no natural red; the red is shown by violation edit only (see condition table).
- D11: New tests carry names that state their criterion; all run inside `describe('lab sampling')` for the harness helpers. `parsePagespeedSamplesFile` is added to the test file's imports for strict shape parsing of the sidecar.
- D12: Rounds structure is preserved by the port (the strategy loop runs inside one round's pool item), so the existing round-interleaving and per-slot ordering assertions keep their meaning and need no edit. Verified by reading the patch: `runPool(roundUrls, ...)` is inside the `for (;;)`, the per-URL strategy loop is unchanged.

## Interfaces needed (all exist)

- `setPagespeedRuntimeForTests`, `parsePagespeedFile`, `parsePagespeedSamplesFile` — `integrations/pagespeed/shared.ts`, already exported.
- `git apply --include` — verified working against this patch in this pass.
- `bun test <file> -t <regex>` — name-pattern filter, verified in `bun test --help`.
- No env input is needed: `akrogon status` `Missing:` lines are absent and no proof makes a live call. The `GOOGLE_OAUTH_*` env names in state belong to other leaves' surfaces, not this one; nothing in this leaf reads them.

## Units and waves

One unit, serial-solo: the leaf is one small diff across three owned files whose cases all run in one test file; splitting adds coordination for no independence.

- U1 (owns `integrations/pagespeed/commands/collect.ts`, `integrations/pagespeed/README.md`, `integrations/tests/pagespeed.test.ts`; no shared test resource): apply the product patch byte-for-byte, keep the planning pass's committed test file, run the criterion proofs. No prerequisite units.

Since the only wave holds exactly one unit, the run is serial-solo: A implements the plan itself with no workers.

## Done-criteria verification

All sizes are seconds (the whole file runs in seconds; filtered runs are faster). Rerun trigger for every proof: any edit to the three owned files. No proof is paid; no grant is needed; no model-facing inputs exist (recorded-output rule does not apply — there is no model or outside stage in this leaf).

### Criterion 1 — at most six URLs in flight, at least two when more than one remains

- Test: T1 `lab calls pool across at most six URLs at once, never overlapping one URL's two strategies` (new, in `describe('lab sampling')`).
- Observation: stubbed-fetch event log at the real collect boundary over 7 URLs: `maxInFlight` is exactly 6 (cap held, parallelism real — at least two, in fact six), `sameUrlOverlap` false, exactly 70 PSI fetches (7×2×5), every slot closed with 5 counted attempts, `processed` true. Catches: serial implementation (maxInFlight 1), over-wide pool (7+), missing pool (per-URL chains without a cap).
- Proof command: `bun test integrations/tests/pagespeed.test.ts -t 'at most six URLs'`.
- Condition check: the pool-cap condition can be broken by the runPool size decision — violation edit V1a `LAB_CONCURRENCY = 100` (cap breach: maxInFlight becomes 7) and V1b `LAB_CONCURRENCY = 1` (parallelism lost: maxInFlight stays 1). Both shown red on the ported code, discarded.
- Natural red on base: serial base has `maxInFlight` 1 — red output recorded below.

### Criterion 2 — one URL's mobile and desktop never overlap

- Test: same T1 run (`sameUrlOverlap` assertion) — the violation it catches is the strategies being raced per URL.
- Proof command: same as criterion 1 (one test proves both).
- Condition check: violation edit V2 `Promise.all` over the two strategies inside the pool item — `sameUrlOverlap` turns true. Shown red on the ported code, discarded.
- Natural red: same run as criterion 1.

### Criterion 3 — field starts before lab ends; both passes land in the same shapes

- Test: T3 `the field pass starts before the lab pass ends and both passes land their shapes` (new): standard 3-URL input, measured queues, tracked runtime; asserts `firstCrux.start < lastPsi.end`, then strict-parses both files: every lab slot measured with 5 closed counted attempts, every field slot measured, `processed` true. The output-shape clause is further proven by the unchanged existing cases now running under concurrency: `collects only text/html status-200 rows…` (full final file content), `parsePagespeedFile boundary` round-trip, `the new collect output parses and ranks to the same shape` (rank consumer), and every sampling/quota/resume case's final-file assertions.
- Observation: event order on the logical clock plus the parsed final files. Catches: sequential passes (violation edit V3 `await labPass(…); await fieldPass(…)` reverts the ordering — firstCrux.start lands after lastPsi.end), and any pass dropping the other's fields (shape assertions fail).
- Proof command: `bun test integrations/tests/pagespeed.test.ts -t 'field pass starts before the lab pass ends'`; shape umbrella: `bun test integrations/tests/pagespeed.test.ts` (whole file, green in implement-end proof).
- Natural red on base: base runs the passes serially — `firstCrux.start < lastPsi.end` is false. Recorded below.

### Criterion 4 — stops per kind

Quota (lab):

- Test T4b `a lab quota lets in-flight calls finish, starts no new lab call and lets the field pass complete` (new, 3 URLs): url1 mobile queue is four instant 429s; url2/url3 mobile queues are measured responses behind a 25 ms timer; desktop queues empty so any desktop start is loud. Asserts: exactly 6 PSI fetches (4+1+1), zero desktop calls for every URL, url2/url3 mobile recorded measured post-quota (sample attempts length 1, open, projected measured in `pagespeed.json`), url1 mobile and every desktop `quota_exhausted`, all field slots measured (10 CrUX calls), collect resolves ok.
- Observation: in-flight completion after the quota event and the absence of new calls, at the real collect boundary. Catches: quota aborting in-flight chains, quota not gating new calls (violation edit V4 — delete `quotaHit ||` from the strategy guard — desktops start, fetch count explodes), quota propagating into the field pass.
- Test T4a: the patch's version of `429 marks only that API's unfinished slots quota_exhausted…` extended (before the `calls.length = 0` reset) with: `cruxCalls()` exactly 10 and every field slot measured in the first collect — the uniform lab quota (total PSI outage) still lets the whole field pass complete and quota reporting stays as today (the test's pre-existing assertions, carried by the patch).
- Proof commands: `bun test integrations/tests/pagespeed.test.ts -t 'in-flight calls finish'` and `-t '429 marks only that API'`.
- Natural red on base for T4b: serial base hits quota on url1 mobile before url2/url3 are ever called — no measured samples for them, fetch count 4 not 6. Recorded below. T4a's addition is green on base by design (behavior preserved, not changed); its red is the missing-behavior red of the port absent — n/a, it guards a kept behavior.

Lab hold:

- Test T5 `a lab hold starts no new URL, fails the collect after both passes settle and writes nothing after return` (new, 7 URLs): url1 mobile's first response is the recorded invalid-key body; every other slot measured. Asserts: throw matching `/API_KEY_INVALID/`, exactly 11 PSI fetches (positions 1-6 complete their current round: the holding url1 mobile 1 + five sibling mobiles and desktops; no second round for anyone), zero calls to the seventh pool position, all field slots measured, the final file parsed at throw time carries the completed field pass, and file bytes identical after a 50 ms real-time drain (no write after the collect returns).
- Observation: the pool stop at failure boundary, settle-before-throw, and byte stability. Catches: pool continuing after failure (violation edit V5 — remove `!failed` — positions 4-7 get called), throw-before-settle (violation edit V6 — `Promise.all` — bytes unstable / file incomplete at throw).
- Proof command: `bun test integrations/tests/pagespeed.test.ts -t 'a lab hold starts no new URL'`.
- Natural red on base: serial base dead-stops at the first hold — zero calls for url2/url3, field pass never runs. Recorded below.

Field hold:

- Test T6 `a field hold lets the lab pass complete, then fails the collect` (new, 3 URLs): first CrUX response is the recorded invalid-key CrUX body, PSI all measured. Asserts: throw, exactly one CrUX call, all 30 PSI slot fetches made, every lab slot measured with closed samples, field slots never written measured.
- Observation: lab completion despite the field failure. Catches: the field failure aborting the lab pass (violation edit V6 shared — early rethrow leaves the lab incomplete at throw time).
- Proof command: `bun test integrations/tests/pagespeed.test.ts -t 'a field hold lets the lab pass complete'`.
- No natural red exists (base outcome identical by design); red is the V6 violation edit, recorded below. This is the deliberate-break evidence the criterion can have.

### Whole-file umbrella

- `bun test integrations/tests/pagespeed.test.ts` green in the implement-end proof covers every behavior the existing cases cover (criterion 3's "every other behavior unchanged"), including the two designed changes as edited by the patch.

## Docs

- `integrations/pagespeed/README.md` — updated by the patch (+6 lines: six-at-a-time, 429 behavior, one-collect-per-folder note).
- No other doc affected: `integrations/docs/*` describe the integration contract, not collect concurrency; the one skill mentioning pagespeed (`test-audit-technical-seo/SKILL.md` lines 372/412) references only `pagespeed doctor` and setup flow, which this leaf does not touch.

## Commit order

1. This pass commits the test file only (patch test hunks + new cases) on the leaf branch, message naming the criteria, with `Test-Change: integrations/tests/pagespeed.test.ts <source and reason>` trailer (existing file cases added and two existing cases edited per the brief's designed behavior changes).
2. Implement pass applies the product patch (collect.ts + README) byte-for-byte in its own commit(s).

## Red evidence

Every new or edited case was shown red as required, all through `akrogon run-check` (logs under `implementation/`). Natural reds run against the base product at 62a67b1670 with the final committed test file; violation-edit reds run against the ported product with the one named edit, discarded after each run. Green calibration: `check ps-green-fullfile-port: 0` — 52/52 pass in 3.0 s on the ported product.

| Case / condition | Command (all `bun test integrations/tests/pagespeed.test.ts -t <pattern>`) | Red kind | Result | Key output |
|---|---|---|---|---|
| T1 natural (criterion 1 cap and parallelism missing) | `-t 'at most six URLs'` | base | `check ps-red-t1-final-base: 1` | `maxInFlight` Expected 6, Received 1 |
| T1 violation V1a cap too wide (`LAB_CONCURRENCY = 100`) | same | edit | `check ps-red-v1a: 1` | Expected 6, Received 7 |
| T1 violation V1b pool serialized (`LAB_CONCURRENCY = 1`) | same | edit | `check ps-red-v1b: 1` | Expected 6, Received 1 |
| T1/T2 violation V2 strategies raced (`Promise.all` over strategies) | same | edit | `check ps-red-v2: 1` | `sameUrlOverlap` Expected false, Received true |
| T3 natural (passes serial on base) | `-t 'field pass starts before the lab pass ends'` | base | `check ps-red-t3-final-base: 1` | firstCrux.start < lastPsi.end: Expected < 60, Received 61 |
| T3 violation V3 (`await labPass; await fieldPass` sequential revert) | same | edit | `check ps-red-v3: 1` | Expected < 60, Received 61 |
| T4b natural (no in-flight completion on serial base) | `-t 'in-flight calls finish'` | base | `check ps-red-t4b-final-base: 1` | psiCalls Expected length 6, Received length 4 |
| T4b violation V4 (`quotaHit ||` gate deleted) | same | edit | `check ps-red-v4: 1` | psiCalls Expected length 6, Received length 14 |
| T5 natural (base dead-stops at first hold) | `-t 'a lab hold starts no new URL'` | base | `check ps-red-t5-final-base: 1` | in-flight url mobile Expected length 1, Received length 0 |
| T5 violation V5 (`!failed` gate deleted — pool keeps starting URLs) | same | edit | `check ps-red-v5: 1` | never-called url mobile Expected length 0, Received length 1 |
| T5 violation V6 (`Promise.all` — throw before settle) | same | edit | `check ps-red-v6-t5: 1` | cruxCalls Expected length 18, Received length 3 |
| T6 violation V6 (same edit — lab incomplete when field hold rethrows early) | `-t 'a field hold lets the lab pass complete'` | edit | `check ps-red-v6-t6: 1` | psiCalls Expected length 30, Received length 6 |
| patch concurrency test natural | `-t 'never a URL'` | base | `check ps-red-portconc-final-base: 1` | maxInFlight Expected 3, Received 1 |

T6 has no natural red: on the base the field pass never starts until the lab is complete, so the criterion's outcome holds by construction; its deliberate-break red is V6 above. T4a's added field-completion assertions guard behavior unchanged between base and port (uniform lab quota never touched the field pass), so they are green on both by design; the run `check ps-green-fullfile-port: 0` covers them. No criterion test depends on calendar time: all waits are logical-clock events or fixture-driven, and the 25/50 ms real timers gate response resolution, not expected values.

## Implementation notes

- 2026-12-01 (planning): T5's expected call counts were corrected during red-proof calibration. The pool pulls all six positions before the first response resolves (workers' first fetches are created synchronously in pull order, and `failed` can only be set inside a response continuation), so the in-flight set at any round-1 hold is positions 1-6, each completing its full round. The test as first drafted assumed positions 1-3; the corrected assertions match the traced structure exactly and are deterministic. No product change involved; recorded here because the first red run on the ported product was a test bug, not a port defect.
- 2026-12-01 (check.fix round 1): F1 (review-B) is a named defect, so the byte-for-byte rule yields per its own escape hatch: `collect.ts` deviates from the port by the `stopRetry` predicate threaded from the round's `quotaHit` into `callApi`'s retry loop (a retry waking after the stop makes no request), and the README wording deviates to name retry exhaustion as the stop trigger. Red `check fix-red-repro: 1`, green `check fix-green-repro: 0`, details in `implementation/report.md`.
- 2026-12-01 (check.fix round 2): F1 round 2 extends the deviation: the stop publishes inside `callApi`'s terminal-429 classification (a `QuotaStop` object replaces the round-1 predicate), closing the two-continuation window B's same-turn probe exposed. Red on head without `publish` (url2 mobile 2 vs 1), green with it; details in `implementation/report.md`.

# Plan: pagespeed-cause

## Scope note

The brief and design agree; no conflict to record. The design holds no `Open for the plan:` questions. Real open limitations preserved: (1) whether a model following the new triage rules names the right component or cause is a model choice, proven by no test and no paid call — the reviewing seat reads the text, per brief criterion 4; (2) an `unused-javascript` audit whose LCP saving is 0 can fall out of collect's top-5 opportunities, so its URLs never reach triage (charting proof P1) — a stated limit, no change to the top-5 rule.

## Decisions

- D1 (locked by brief/design): `LabOpportunity` in `integrations/pagespeed/shared.ts` gains the optional field `urls?: string[]`. The parser in `parsePagespeedFile`/`parsePagespeedSamplesFile` is untouched: it validates `opportunities` as an array only, so old run folders and samples files without the field parse unchanged.
- D2 (locked result, plan-shaped means): in `parsePsiMeasured` (`integrations/pagespeed/commands/collect.ts`), each kept opportunity carries `urls` built from `audit.details.items[].url` entries: each URL stripped to origin plus path via `new URL(raw)` (`u.origin + u.pathname`, dropping query and fragment), deduplicated after stripping in first-seen order, capped at 3. The key is omitted when the resulting list is empty (no items, or no item carries a `url` string). Item order in `details.items` is preserved. The top-5 selection by `metricSavings.LCP` is unchanged.
- D3 (locked result, plan-shaped means): `rank-pagespeed.ts` reads `<run>/pagespeed-samples.json` when it exists, parsed through the existing `parsePagespeedSamplesFile` (a corrupt file halts the run naming the file — same as `pagespeed.json` today). For every URL entry's lab slot with status `measured`, when `samples.lab[url][strategy].spread` holds `largest-contentful-paint`, the slot gains `lcp_spread: { low, low_band, high, high_band }`. When `low_band` differs from `high_band`, the slot also gains `slowest_sample_opportunities`, a verbatim copy of the highest-LCP counted measured sample's `opportunities` array. Field slots, origin slots, and non-measured lab slots gain nothing.
- D4 (plan choice): the "highest-LCP sample" is the attempt with the maximum `largest-contentful-paint` metric value among attempts where `counted` is true and the slot status is `measured`. Uncounted and page_error attempts never feed the pick, matching how the spread itself is built in `spreadOfSamples`.
- D5 (plan choice): `low_band`/`high_band` reuse the existing `bandFor(value, rules.metrics.LCP)` — the same lab LCP banding the slot's own metric gets. `lcp_spread` carries no `source` key: the field is defined as lab samples only.
- D6 (plan choice): exact field names are `lcp_spread` (`{ low, low_band, high, high_band }`, ms values as recorded) and `slowest_sample_opportunities` (array of the same shape as a slot's `opportunities`, including optional `urls`).
- D7 (locked by design): `scripts/ingest-spider-findings.ts` gets no edit — it copies the slot whole (`result: slot`), and the design says edit only if the case shows a field dropped. The criterion-3 case is a guard, green before and after; no red-first is claimed, per the brief.
- D8 (plan choice): the four triage rules distribute across the three existing `pagespeed` Rule Table rows in `subroutines/validation/spider-findings-triage.md` — the rows stay the severity carriers and existing banding on the metric's own `band` is unchanged:
  - element-naming rule (name a source file only when the LCP element's snippet is found in a component the failing route renders, otherwise name the element): guidance of the `band` `poor` row and the `band` `needs_improvement` row — the rows where LCP diagnosis work happens.
  - unstable rule (a slot whose LCP low and high fall in different bands is unstable; the finding names the opportunities and URLs seen on its slow samples, i.e. `slowest_sample_opportunities`): guidance of all three rows — instability can ride any band.
  - candidate-cause rule (an opportunity with LCP savings on a poor slot is a candidate cause, named with its URLs): guidance of the `band` `poor` row — it fires only on poor slots.
  - cross-run rule (a lab value from another run is never called a regression or improvement or tied to a change; both runs are stated with their collection times; confirming a suspected lab regression needs both builds tested side by side at the same time): guidance of all three rows — comparison temptation exists at every band.
- D9 (plan choice): no edit to the triage Process steps or to `spider-findings-ingest.md` — the rules name their own evidence (`lcp_diagnosis` element/snippet, `lcp_spread`, `slowest_sample_opportunities`, opportunities with `urls`) inside the finding the model already reads; the design's "owned" marking enables but does not require the edit. `docs/consumer-design-notes.md` needs no edit: it enumerates categories, never slot-level keys. `integrations/pagespeed/README.md` gains one sentence on opportunity item URLs where it already describes the opportunities/median-sample behavior. No process step reads `pagespeed-samples.json` anywhere new — rank is its only new reader (one home per fact stays the samples file; the ranked copy is derived output).

## Read-first paths

- `integrations/pagespeed/commands/collect.ts` — `parsePsiMeasured` opportunities construction (~line 215), the real boundary for D2.
- `integrations/pagespeed/shared.ts` — `LabOpportunity` (~line 26), `parsePagespeedSamplesFile` (~line 330), `spreadOfSamples`/`representativeSample` for the counted/median semantics D4 mirrors.
- `integrations/tests/pagespeed.test.ts` — the collect test harness (`psiVariant`, `installRuntime`, `seedRun`, `readResult`); the recorded fixture replay pattern.
- `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` — the recorded PSI fixture holding `unused-javascript` items with gtm.js/gtag/js (charting proof shape, Lighthouse 13.x).
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — banding pass and output write; the sole consumer of D3/D4.
- `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` — `minimalFile`/`seedRun`/`runScript` helpers, the recorded-run fixture cases.
- `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` — the `pagespeed findings carry metrics.value` case the criterion-3 guard extends.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the three `pagespeed` Rule Table rows (lines 151–153 today).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — Run Artifacts table (pagespeed row: shape description, unchanged per D9).
- `.claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml` — LCP good ≤2500 ms, poor >4000 ms; the bands D5 uses.
- `.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts` — preflight calls `rankPagespeed` when `pagespeed.json` exists; D3's tolerant reading keeps every tier's preflight working.
- `integrations/tests/fixtures/pagespeed/recorded-run/` — old-shape fixture: no `pagespeed-samples.json`, no `urls`, no `lcp_diagnosis`; the "ranks as today" control.
- `integrations/pagespeed/README.md` — the collect behavior description D9 extends by one sentence.
- `learnings/LESSONS.md` — consulted; applied: 2026-11-21 async-expect (no `.rejects` wrapping in the new tests), 2026-09-18 `as unknown` fixture casts (assertions read output through structural casts only, fixtures are plain data).
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/charting-proofs.md` P1 (absolute path: `issues/` exists only in the registered checkout, not in worktrees) — the live PSI contract: `audits["unused-javascript"].details.items[].url` with gtm.js/gtag/js; LCP saving can be 0 (stated limit).

## Needed interfaces

None new. `parsePagespeedSamplesFile` already exists in `integrations/pagespeed/shared.ts` and `rank-pagespeed.ts` already imports from that module. No credentials, no paid calls, no live runs: `akrogon status pagespeed-cause` shows no `Missing:` lines and the leaf declares no env inputs (readiness.yaml `inputs: []`). All proofs run over recorded fixtures and synthetic JSON. Paid-test budget: none — no paid launch exists in this leaf (n 0, m 0).

## File/criterion checklist

Three units in one wave: owned paths are disjoint, no shared test resource (no live fixture, account or test site), no execution ordering — all field names and shapes are fixed by this plan (D1–D6), each unit's fixtures are self-contained JSON, and no unit's code imports another unit's new output.

### Wave 1 (sole wave) — U1: collect opportunity URLs

Owns:
- `integrations/pagespeed/shared.ts` — `LabOpportunity.urls?: string[]` (D1)
- `integrations/pagespeed/commands/collect.ts` — `parsePsiMeasured` opportunities item URLs (D2)
- `integrations/pagespeed/README.md` — one sentence (D9)

Shared test resources: none. Prerequisites: none.

### Wave 1 — U2: rank-pagespeed sample spread and slow-sample opportunities

Owns:
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — D3/D4/D5/D6

Shared test resources: none. Prerequisites: none (fixtures hand-built JSON embedding the plan-locked shapes).

### Wave 1 — U3: triage pagespeed rules

Owns:
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the three pagespeed rows (D8)

Shared test resources: none. Prerequisites: none.

Docs affected, one line each:
- `integrations/pagespeed/README.md` — gains the item-URLs sentence (U1).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the artifact under change (U3).
- No other doc is affected: `spider-findings-ingest.md` Run Artifacts shape line is generic ("each measured Core Web Vitals value carrying `band` and `source`") and stays true; `consumer-design-notes.md` enumerates categories only; the blueprint names only `pagespeed doctor`; `.claude/skills/AREA.md` files do not describe the pagespeed slot shape (checked 2026-11-28 in the worktree).

## Done-criterion proofs

### Criterion 1 — `collect` keeps at most 3 item URLs per kept opportunity, stripped of query and fragment, and an opportunity without items keeps no URL field

- Mechanical behavior observed: `pagespeed.json` lab slot opportunities after a real `collect` run over the recorded PSI fixture at the `parsePsiMeasured` boundary — the exact JSON consumers read. Before state: opportunities carry `{id, savings_ms}` only. After state: `unused-javascript` carries exactly the three stripped first-seen item URLs (gtag/js, gtm.js, fbevents.js — lens.tamdoma.ai dropped by the cap), and an audit whose items carry no URLs keeps no `urls` key. Product failure caught: query-string/tracker parameter bloat reaching triage findings (pitfall in the design), more than 3 URLs per opportunity bloating findings, a `urls: []` or `urls` key inventing evidence for an audit PSI gave no items for.
- Proof command: `akrogon run-check --name plan-c1-collect-urls -- bun test --timeout=30000 --isolate ./integrations/tests/pagespeed.test.ts` from the worktree root. Runner exists at the leaf base (bun:test configured toolkit; the file's 41 tests pass in 1.9 s at planning). No new proof machinery.
- Test names in `integrations/tests/pagespeed.test.ts`, new describe `opportunity item urls`:
  - `a kept opportunity carries at most 3 distinct item URLs stripped of query and fragment`
  - `an opportunity without item urls keeps no urls field`
- Size: seconds (1.9 s for the whole file). Rerun trigger: any edit to `collect.ts`, `shared.ts` or the test file; no model-facing inputs, no recordings, no paid calls.
- Condition tracing (criterion conditions vs D2):

  | Condition | Decision that can break it | Case | Demonstration |
  |---|---|---|---|
  | at most 3 URLs | D2 dropping the cap | test 1 fails: array holds all 4 distinct stripped URLs | C1-V1 |
  | stripped of query | D2 keeping raw URLs | test 1 fails: entries carry `?` | C1-V2 |
  | stripped of fragment | D2 keeping the fragment | test 1 fails: entries carry `#` | C1-V2 (same run) |
  | dedupe after strip (cap counts distinct) | D2 dropping dedupe | test 1 fails: planted duplicate survives | C1-V3 |
  | an opportunity without items keeps no URL field | D2 emitting `urls: []` when empty | test 2 fails: key present with `[]` | C1-V4 |

  Demonstrations: each violation was implemented as a temporary edit on top of a correct scratch implementation of D2, shown red, then discarded; the correct scratch implementation also ran once as a green control so a red means the violation, not a broken test. All temporary edits lived in `collect.ts`/`shared.ts` only, never in the test file, and were reverted before the test commit.
- Red-before-commit evidence (all runs `akrogon run-check` in the worktree; logs under `implementation/`):

  - Missing-behavior red, whole file, exit 1, 41 pass / 2 fail, both new tests failing for missing behavior: `check plan-c1-collect-urls-red: 1 implementation/check-plan-c1-collect-urls-red-1795884625272-559096.log`
  - Green control, scratch implementation in place, exit 0, 43 pass / 0 fail: `check plan-c1-green-control: 0 implementation/check-plan-c1-green-control-1795884676085-610009.log`
  - C1-V1 cap removed, exit 1: array holds all 4 distinct stripped URLs (`+ "https://lens.tamdoma.ai/widget-runtime.js"` over the cap): `check plan-c1-v1-no-cap: 1 implementation/check-plan-c1-v1-no-cap-1795884686377-611676.log`
  - C1-V2 stripping removed, exit 1: entries carry raw URLs with query and the planted `#frag` fragment (`gtag/js?id=G-1KJQKFJ8GC&cx=c&gtm=4e6ac1&dup=1#frag`): `check plan-c1-v2-no-strip: 1 implementation/check-plan-c1-v2-no-strip-1795884705151-614588.log`
  - C1-V3 dedupe removed, exit 1: the stripped duplicate `gtag/js` survives twice inside the cap and pushes `fbevents.js` out: `check plan-c1-v3-no-dedupe: 1 implementation/check-plan-c1-v3-no-dedupe-1795884712250-616208.log`
  - C1-V4 omit-empty removed, exit 1: `expect(unused['urls']).toBeUndefined()` receives `[]`: `check plan-c1-v4-empty-urls: 1 implementation/check-plan-c1-v4-empty-urls-1795884719218-619211.log`

### Criterion 2 — `rank-pagespeed` writes each lab slot's LCP low, high and their bands from the samples file, and a run folder without the samples file or without the new collect field still ranks as today

- Mechanical behavior observed: `pagespeed-ranked.json` written by the real `rankPagespeed` CLI over synthetic run folders plus the committed old-shape recorded-run fixture — the exact file ingest and triage read. Before state: only per-metric `band`/`source` on measured values. After state: measured lab slots with a samples-file spread carry `lcp_spread {low, low_band, high, high_band}`; a two-band spread also carries `slowest_sample_opportunities` from the highest-LCP counted sample (holding opportunities the median sample lacks, including their `urls`); one-band spreads carry no slow-sample opportunities; the old fixture (no samples file, no `urls` keys) ranks exactly as today. Product failure caught: triage reading a median-only picture and missing fast/slow sample instability (#929's invisible spread), wrong-sample attribution (slow-sample evidence taken from the median or an uncounted attempt), or a hard failure on every old run folder.
- Proof command: `akrogon run-check --name plan-c2-rank-samples -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` from the worktree root (bun:test; the file's 20 tests pass in 0.3 s at planning). No new proof machinery.
- Test names in `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts`, new describe `rank-pagespeed lcp sample spread`:
  - `a two-band LCP spread carries low, high, their bands and the highest-LCP counted sample's opportunities`
  - `a one-band LCP spread carries low, high and their shared band with no slow-sample opportunities`
  - `a run folder without pagespeed-samples.json ranks unchanged with no lcp_spread fields`
- Size: seconds (0.3 s). Rerun trigger: any edit to `rank-pagespeed.ts`, `shared.ts` parsers, `cwv-thresholds.yaml` or the test file. No recordings, no paid calls.
- Condition tracing (criterion conditions vs D3/D4/D5):

  | Condition | Decision that can break it | Case | Demonstration |
  |---|---|---|---|
  | low and high written with correct bands | D5 banding wrong (e.g. constant band) | test 1 fails on `lcp_spread` | C2-V1 |
  | low/high written at all | D3 dropping the spread attach | tests 1–2 fail on missing `lcp_spread` | C2-V2 |
  | opportunities carried when bands differ | D3 dropping the carry | test 1 fails: `slowest_sample_opportunities` absent | C2-V2 (same run) |
  | no opportunities carried when bands agree | D3 inverting the gate (carry whenever spread exists) | test 2 fails: `slowest_sample_opportunities` present | C2-V3 |
  | highest-LCP sample's opportunities (not the median's) | D4 picking the wrong sample | test 1 fails: cache-insight URLs absent | C2-V4 |
  | counted samples only feed the pick | D4 including uncounted attempts | test 1 fails: `uses-mobile-snapshot` present | C2-V5 |
  | a run folder without the samples file still ranks | D3 reading without an existence guard | test 3 fails: non-zero exit on the recorded fixture | C2-V6 |
  | a run folder without the new collect field still ranks | — | traced reason: the copy is verbatim JSON, no code path reads or requires `urls`; test 2's own opportunities carry no `urls` keys and pass — the missing-field shape is exercised inside test 2 | no separate violation possible |

  A count over compliant cases proves nothing; each demonstration makes the violation itself. Temporary edits on `rank-pagespeed.ts` only, never committed.
- Red-before-commit evidence (all runs `akrogon run-check` in the worktree; logs under `implementation/`):

  - Missing-behavior red, whole file, exit 1, 21 pass / 2 fail — the two-band and one-band spread tests red, the no-samples-file test green by construction (absent fields match absent implementation): `check plan-c2-rank-samples-red: 1 implementation/check-plan-c2-rank-samples-red-1795884631974-588543.log`
  - Green control, scratch implementation in place, exit 0, 23 pass / 0 fail: `check plan-c2-green-control: 0 implementation/check-plan-c2-green-control-1795884746951-624410.log`
  - C2-V1 constant band, exit 1: `high_band` computed as `good` instead of `poor` for a 4800 ms high: `check plan-c2-v1-flat-bands: 1 implementation/check-plan-c2-v1-flat-bands-1795884755842-626531.log`
  - C2-V2 attach dropped, exit 1: `lcp_spread` is `undefined` (the slowest-opportunities carry fails with it): `check plan-c2-v2-no-attach: 1 implementation/check-plan-c2-v2-no-attach-1795884761618-627296.log`
  - C2-V3 inverted gate, exit 1: `slowest_sample_opportunities` present on a one-band spread (`expect(...).toBeUndefined()` receives the array): `check plan-c2-v3-inverted-gate: 1 implementation/check-plan-c2-v3-inverted-gate-1795884777895-630320.log`
  - C2-V4 first-attempt pick, exit 1: the first counted sample's opportunities replace the slowest one's — `savings_ms` 900/300 instead of 1500/1050 and the fbevents.js URL absent: `check plan-c2-v4-wrong-sample: 1 implementation/check-plan-c2-v4-wrong-sample-1795884787554-635189.log`
  - C2-V5 uncounted attempts in the pick, exit 1: the 9000 ms uncounted attempt's marker `uses-mobile-snapshot` lands in `slowest_sample_opportunities`: `check plan-c2-v5-uncounted-in-pick: 1 implementation/check-plan-c2-v5-uncounted-in-pick-1795884794314-636666.log`
  - C2-V6 unguarded samples read, exit 1: the recorded old run folder exits non-zero on `readFileSync` ENOENT instead of ranking: `check plan-c2-v6-unguarded-read: 1 implementation/check-plan-c2-v6-unguarded-read-1795884801276-637972.log`

### Criterion 3 — ingest carries the new slot fields into the pagespeed finding

- Mechanical behavior observed: `findings.json` pagespeed finding `evidence.result` after a real `ingest-spider-findings` CLI run over the triage-rule-edges bundle plus a hand-written `pagespeed-ranked.json` carrying `lcp_spread`, `slowest_sample_opportunities` and item `urls`. Ingest copies the slot whole (`result: slot`); the case is a guard, green before and after — no red-first is claimed, per the brief. Product failure caught: a future ingest edit mapping or filtering slot keys and silently dropping the unstable-spread evidence before triage.
- Proof command: `akrogon run-check --name plan-c3-ingest-guard -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` from the worktree root (bun:test; the file's 11 tests pass in 5 s at planning). No new proof machinery.
- Test name: `pagespeed finding evidence carries lcp_spread and slowest_sample_opportunities verbatim` in `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`.
- Size: seconds (~5 s for the file). Rerun trigger: any edit to `ingest-spider-findings.ts` or the test file.
- Condition tracing: no condition the criterion states can be broken by a decision of this leaf — no unit edits `ingest-spider-findings.ts` (D7). The guard exists against future edits, and its green output is recorded as evidence.
- Green-at-planning evidence: whole file exit 0, 12 pass / 0 fail, the new guard test passing before any implementation as the brief predicts (ingest copies the slot whole): `check plan-c3-ingest-guard: 0 implementation/check-plan-c3-ingest-guard-1795884637133-589360.log`

### Criterion 4 — the triage pagespeed rows carry the four rules in What and the existing rows still band on the metric's own `band`

- Model-choice reading: what the triage rows cause a model to write (which component, which cause, whether a regression is claimed) is a model choice — no test, case or deliberate break holds an expected value for it, and no paid call is bought, per the brief and standing-design's model-choice line. What is proven mechanically: nothing beyond the text's existence — the brief assigns the proof to the reviewing seat reading `spider-findings-triage.md`. The rows' mechanical parts (the three rows exist, severity/fixability cells unchanged, banding on the metric's own `band` unchanged) are not machine-tested: no test of static doc prose exists for rule-table guidance, and the brief's named proof is the seat read.
- Proof: the reviewing seat reads `subroutines/validation/spider-findings-triage.md` lines 151–153 region after U3. The reviewing seat reads the diff, not a recording: no recording holds a pagespeed finding (design, B R3 — zero `"category": "pagespeed"` in recorded findings), so no recorded property is reached and 7a re-recording does not trigger. What stays unproven and is stated: whether a model following the rules names the right component or cause.
- Rerun trigger: none mechanical; the seat reads at review.
- Supporting evidence at implement end: `test-audit-technical-seo` file-local doc tests that read the triage file (`criterion 7` and `missing-CSP row keeps warning/review-needed class` inside `ingest-spider-findings.test.ts`) must stay green — they are rerun by the criterion-3 proof command on the same file. Size: seconds.

## Implementation notes

- 2026-11-28 (implement A): criterion 4 is recorded as a model-choice reading per the plan-issue rule — what a model following the triage rows writes (which component, which cause, whether a regression is claimed) is a model choice; plan.md criterion 4 keeps no case for it, the function checks are the two existing doc tests reading `spider-findings-triage.md` (`criterion 7` and the missing-CSP row test), and the proof stays the reviewing seat's read of the file. No implementation-only constraint beyond the plan was found: the field shapes, wave grouping and doc edits are all fixed by D1–D9.
- 2026-11-28 (check.fix A, review-B F1): D2's "entries" reading refined — only item entries whose `url` parses as an http(s) URL count as entries. Realistic source (review-B): Lighthouse 13.x `unused-css-rules` rows carry a stylesheet text preview in `details.items[].url` for inline styles, and `new URL` throws `ERR_INVALID_URL` on it, aborting the whole PSI parse; non-http schemes strip to `"null"` origin noise. The locked results hold unchanged: at most 3 URLs, stripped, deduped, first-seen, key omitted when empty. A skipped entry never consumes a cap slot. No criterion text changes: criterion 1's "stripped of query and fragment" and "at most 3" are unaffected.
- 2026-11-28 (check.fix A, review-B F2): D3's "with status `measured`" condition is corrected to "for every URL entry's lab slot, whatever its status" — the spread and slow-sample opportunities attach whenever the samples-file spread holds `largest-contentful-paint`, while the slot's own status and banding behavior stay untouched (`bandLabSlot` is unchanged). Realistic source (review-B): `collect` writes `api_error` to the main slot after retries while earlier counted samples stay in the sidecar (the existing collect test at `integrations/tests/pagespeed.test.ts:639` covers that state), and the measured-only gate dropped the good-to-poor range criterion 2 requires for every lab slot. The pick itself keeps its counted+measured-attempt condition unchanged: attempts are per-sample measurements whose shape never changes. D3's old-folders-rank-unchanged requirement is unaffected (the guard is the samples file's existence, not the slot status).

## Negative: what this leaf does not do

- No change to the top-5 opportunities cap or the median-LCP projection (the 0-saving `unused-javascript` limit is stated, not fixed).
- No edit to `ingest-spider-findings.ts` unless the criterion-3 guard shows a dropped field (D7).
- No edit to triage Process steps, `spider-findings-ingest.md`, `consumer-design-notes.md` or any blueprint (D9).
- No new recording, no paid call, no live PSI/CrUX traffic: charting proof P1 already observed the contract.
- No migration or rewrite of existing run folders: optional fields mean old folders parse and rank as today.
- No `prior_audit_path` work (design: off route).
- No `merge_checks` or whole-suite requirement: the brief names none.
- No spread fields on field or origin slots, no new metrics, no observed-timestamps machinery (4b rejected in the design).

## Restart boundaries

Not a slow-run leaf: total work is minutes; no restart boundaries needed.

# Plan: satellite-lighthouse-repeat

Synthesized from `brief.md` and the locked design (satellite-only repeat, every run recorded and named). Base: 96998448691a551a577187c5fa1bb36202e498c9.

## Read first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLighthouse`, `runLighthouse`, `collectLighthouseEvidence`, `score`, `LighthouseRecordedOutput`, `sampledPageFiles`, `pageKindEntries`, `slugForHtml`, `withDistHttp`, `AuditHalt`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `installLighthouseStub`, `lighthouseStubReport`, `liveLighthouseHandoff`, `lighthouseRecorded`, `withEnv`, `expectHalt`, `perSiteHandoff`, `makeSite`, `reset`, `writeBaseConfig`, `captureCase`, `readJsonFile`, the `LIGHTHOUSE_*` cases, `sitemapNoindex`/`noindexMeta` site options.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` and `subroutines/validation/check-lighthouse.md` — the human docs that describe the floor check.
- `.claude/workflow/scripts/capture-chain-evidence.ts` `collectSiteEvidence` — consumer of `collectLighthouseEvidence`; writes `lighthouse.json` evidence unchanged, next capture simply carries `runs`.
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` and `run-fixture-network.ts` — the recorded-evidence replay path; committed `audit-evidence/*/lighthouse.json` files carry no `runs` and must keep replaying (criterion 7).
- Lessons: `learnings/LESSONS.md` 2026-10-29 (repeat a failing page, judge its best run — the design's picked rule), 2026-10-24 (`Test-Change:` trailers one line each).
- Grounding gaps: none found.

## Decisions

- D1 One rule function `missedLighthouseFloors(scores, floors, noindex): string[]` in `audit-core.ts` returns the floor keys a single run's scores violate, skipping `seo` when `noindex` is true. `lighthouseRunMeetsFloors` is `missedLighthouseFloors(...).length === 0`. Both `runLighthouse` (rerun verdict) and `checkLighthouse` (page verdict and failure naming) call it; there is no second floor rule and no shared library (locked correction).
- D2 `runLighthouse` keeps the same sampled order, invocation, non-zero-exit warning and unparseable `LIGHTHOUSE_RUN_FAILED` halt. Per sampled page it runs the page, records the run's scores, and reruns only while no run meets every applicable floor, capped at three runs total. `pages[].scores` becomes the first passing run's scores, else the last run's; `pages[].runs` lists every run's scores in order; `user_agent` comes from the run `scores` was taken from, staying paired with the emitted scores.
- D3 `LighthouseRecordedOutput.pages[]` gains optional `runs?: LighthousePageScores[]` where `LighthousePageScores` names today's `scores` shape. Writers always emit `runs`; readers accept its absence.
- D4 The sitemap-noindex exemption moves into `lighthouseNoindexBySlug(siteRoot, dist)`, extracted verbatim from `checkLighthouse` so `runLighthouse` and `checkLighthouse` share one derivation. `runLighthouse` applies it per run, so a noindex page exempts `seo` on every run. `checkLighthouse` keeps its `LIGHTHOUSE_NOINDEX_META_MISSING` scan unchanged and calls the same helper.
- D5 `checkLighthouse` verdict: a page fails `LIGHTHOUSE_FLOOR_FAILED` only when no element of `page.runs ?? [page.scores]` meets every floor. Scores-only recordings therefore replay to today's verdict untouched (criterion 7). When a page fails, the message names every run of that page: `path:key` for each failing floor key of each run when `runs` is absent (byte-identical to today), `path#N:key` per run index when `runs` is present (all runs listed, failing or not). Drift check, noindex-meta scan and `AuditHalt` shape unchanged.
- D6 Test seam (answers the design's open question): the existing `commandResultAsync` shell-stub seam. `installLighthouseStub` stays for current cases; new `installLighthouseQueueStub(reports)` writes a queue dir `lighthouse-stub-queue/NN.json`, a cursor file `lighthouse-stub-cursor` starting at 1, and a stub script that logs `$@` to `$LIGHTHOUSE_STUB_ARGV`, cats queue file `$CURSOR` when it exists else `last.json`, then increments the cursor. `last.json` always mirrors the final report, so a rerun beyond the planned queue re-emits the last report instead of failing silently. Env per install: `LIGHTHOUSE_STUB_QUEUE`, `LIGHTHOUSE_STUB_CURSOR`, `LIGHTHOUSE_STUB_ARGV` (fresh `lighthouse-stub-argv.log` removed per install), `LIGHTHOUSE_STUB_STDOUT` unused by the queue stub, `LIGHTHOUSE_STUB_EXIT`, `LIGHTHOUSE_TEST_RECORDED_OUTPUT: ''`.
- D7 All new cases live in `run-fixtures.ts` beside the `LIGHTHOUSE_*` block, named `lighthouse repeat: ...` so `--only 'lighthouse repeat'` selects exactly them. A page's scores are driven per stub call by queue position; the audit's sampled order maps calls 1..n onto pages.
- D8 Docs: `kit/quickref.md` `LIGHTHOUSE_FLOOR_FAILED` row and `subroutines/validation/check-lighthouse.md` describe the up-to-three-runs rule and the every-run failure naming. `SKILL.md`, `check-lighthouse.ts` comments and the JSON schemas are already accurate (`runs` rides the untyped recorded-output shape; `lighthouse-floors.schema.json` validates floors, not the recording).
- Brief/design conflicts: none.

## Units and waves

- Wave 1 — U1 tests. Owns `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (queue-stub helper, `auditHaltFor`, `lighthouseStubCalls`, `lighthouseReport` builders, six `lighthouse repeat:` cases, `collectLighthouseEvidence` import). No shared test resource. No prerequisite.
- Wave 2 — U2 product. Owns `scripts/audit-core.ts` (`missedLighthouseFloors`, `lighthouseRunMeetsFloors`, `lighthouseNoindexBySlug`, rerun loop, `runs` field, `checkLighthouse` verdict/naming) plus `kit/quickref.md` and `subroutines/validation/check-lighthouse.md`. Needs U1 (tests land first).
- U2's prerequisite sits in wave 1 and U1 stands alone, so every wave holds exactly one unit: **serial-solo**; A implements the plan itself, no workers.
- Docs affected (one line each): `kit/quickref.md` floor-failed description, `subroutines/validation/check-lighthouse.md` rerun rule. No agent doc is affected.

## Done-criteria → proof

All cases run at the real boundary: `runNamedCheck('check-lighthouse', liveLighthouseHandoff(site))` and `collectLighthouseEvidence(resolve(site), config)` inside `run-fixtures.ts`, driven by the queue stub over `PATH`. The stub argv log counts `lighthouse` invocations — the observation that proves run counts. Each `--only` command below is `akrogon run-check --name <name> -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only '<filter>'` at AKROGON_BASE. Sizes: seconds each (single-figure seconds). Rerun trigger: any change to `audit-core.ts` Lighthouse surfaces or `run-fixtures.ts`; no model or outside stage, so no recording replay is named beyond the committed `audit-evidence` set under criterion 7.

1. C1 `lighthouse repeat: until a run meets every floor` — queue `[80, 90]` against the fixture performance floor 85 (other categories 100). Asserts `collectLighthouseEvidence` returns `pages[0].scores.performance === 90`, `pages[0].runs.length === 2` with `runs[0].performance === 80`, `runs[1].performance === 90`; then a second stub install + `runNamedCheck('check-lighthouse')` completes without halt and the argv log holds exactly two calls. Before the change the same first run fails `LIGHTHOUSE_FLOOR_FAILED` — the red output shows that halt. Command: `--only 'until a run meets'`.
2. C2 `lighthouse repeat: fails after three runs and names every run` — queue `[80, 80, 80]`. Asserts `AuditHalt` code `LIGHTHOUSE_FLOOR_FAILED`, message contains `index#1:performance`, `index#2:performance`, `index#3:performance`, and argv log count === 3 (no fourth run). Command: `--only 'fails after three'`.
3. C3 `lighthouse repeat: never combines categories across runs` — queue `[seo-below only, performance-below only, both below]` where the combined best would pass every floor. Asserts `LIGHTHOUSE_FLOOR_FAILED`, message names `index#1:seo` and `index#2:performance`, argv count === 3. Command: `--only 'never combines'`.
4. C4 `lighthouse repeat: noindex page exempts seo on every run` — site with `sitemapNoindex: ['page-2']`, `noindexMeta: ['page-2']`. Sub-case A: queue `[all-100, seo-30/perf-100]` → no halt, argv === 2 (page-2 passes in one run despite seo below floor). Sub-case B: queue `[all-100, seo-30/perf-80, seo-30/perf-80]` → `LIGHTHOUSE_FLOOR_FAILED` naming `page-2#2:performance` and `page-2#3:performance`, never `page-2#N:seo`, argv === 3. Command: `--only 'noindex page exempts'`.
5. C5 `lighthouse repeat: page meeting every floor runs once` — queue `[all-100]`. Asserts no halt and argv count === 1. Command: `--only 'runs once'`.
6. C6 `lighthouse repeat: unparseable second run halts LIGHTHOUSE_RUN_FAILED` — queue `[80, 'not json']`. Asserts `AuditHalt` code `LIGHTHOUSE_RUN_FAILED` and argv count === 2: the first below-floor run is recorded, the unparseable second halts at once and is not counted as a run, and no third call fires. Command: `--only 'unparseable second run'`.
7. C7 `lighthouse repeat: recorded runs replay names every run` — `lighthouse-recorded.json` written into the site with `runs` present (two runs, all perf 80) and `scores` = last run; `runNamedCheck('check-lighthouse', perSiteHandoff('site-1', site))` asserts `LIGHTHOUSE_FLOOR_FAILED` naming `index#1:performance`, `index#2:performance`. Legacy scores-only replay keeps today's verdict: covered by existing cases `LIGHTHOUSE_FLOOR_FAILED` (recorded 70 → halt) and `sitemap noindex flag exempts only the seo floor` (recorded 63 → pass on the noindex page, `page-2:performance` when perf fails) — unchanged formats, rerun by the full-suite regression command (see Regression checks). Command: `--only 'recorded runs replay'`.

Checked conditions per decision (traced from criterion wording):

- D2 `scores`/`runs` pairing (C1) — case asserts `scores` equals the passing run, `runs` ordered; red at base because `runs` is absent.
- D2 rerun bound of three (C2, C3) — argv count === 3 catches a fourth run; message `#N` naming catches a verdict that stops listing runs.
- D5 never-combine (C3) — the queue is constructed so only cross-run category combination could pass; any combined verdict fails the expected halt.
- D4 per-run exemption (C4) — sub-case A guards the rerun-side exemption (a missing rerun exemption → `LIGHTHOUSE_FLOOR_FAILED`, not the asserted pass); sub-case B guards the check-side naming (a missing check exemption → `page-2#N:seo` in the message, `index` argv count unchanged).
- C5 positive guard passes at base and is red under the planned temporary edit (second unconditional `commandResultAsync` call → argv 2); the edit is shown red at planning and discarded before the test commit.
- C6a existing `LIGHTHOUSE_RUN_FAILED` case covers the unparseable-first-run arm unchanged; C6's new case is red at base because the base treats `not json` as a floor-failing score set (`LIGHTHOUSE_FLOOR_FAILED`, code mismatch).
- C7 legacy arm passes at base as the regression guard; a deliberate break that drops scores-only support (verdict over `runs` only) turns the existing `LIGHTHOUSE_FLOOR_FAILED` case red.

## Red evidence

All runs at base 96998448691a551a577187c5fa1bb36202e498c9, each through `akrogon run-check`:

- C1 `check lh-repeat-c1: 1 .../check-lh-repeat-c1-1793516072867-730152.log` — `condition failed: scores = passing run, runs records both runs in order`. On base `collectLighthouseEvidence` returns `scores.performance === 80` with no `runs`, and the check run halts `LIGHTHOUSE_FLOOR_FAILED` on the first report — the same first run that fails before the change.
- C2 `check lh-repeat-c2: 1 .../check-lh-repeat-c2-1793516080763-739664.log` — `condition failed: failure names every run`; base halts `LIGHTHOUSE_FLOOR_FAILED` after one call with `index:performance` (no `#N` naming, no three-run bound to observe).
- C3 `check lh-repeat-c3: 1 .../check-lh-repeat-c3-1793516084127-747519.log` — `condition failed: failure names every run`; same single-run verdict shape.
- C4 `check lh-repeat-c4: 1 .../check-lh-repeat-c4-1793516177995-840037.log` — sub-case A (noindex page with only seo below floor) passes at base with 2 calls, the check-side exemption already live; sub-case B red: `condition failed: failure names every run`.
  - Exemption-violation break `check lh-repeat-c4-break: 1 .../check-lh-repeat-c4-break-1793516199294-858491.log`: dropping the noindex term from `checkLighthouse`'s floor filter turns sub-case A red with `error: page-2:seo`. The temporary edit is reverted; the same unguarded rerun verdict would halt instead of passing.
- C5 `check lh-repeat-c5: 0 .../check-lh-repeat-c5-1793516215973-869021.log` — passes at base (1 call), regression guard.
  - Double-run break `check lh-repeat-c5-break: 1 .../check-lh-repeat-c5-break-1793516211344-866135.log`: a duplicated unconditional `commandResultAsync` in `runLighthouse` turns the case red with `condition failed: passing page ran exactly once`. Reverted.
- C6 `check lh-repeat-c6: 1 .../check-lh-repeat-c6-1793516184853-844223.log` — `error: index:performance` thrown as `LIGHTHOUSE_FLOOR_FAILED` from `checkLighthouse` (audit-core.ts:1303): base counts the unparseable `not json` report as a floor-failing score set instead of halting `LIGHTHOUSE_RUN_FAILED` — the criterion's violation exactly.
- C7 `check lh-repeat-c7: 1 .../check-lh-repeat-c7-1793516185182-844538.log` — `condition failed: replay names every run`; base verdict on the with-`runs` recording reads `scores` only and reports `index:performance`.

Log paths are under `implementation/` in the leaf folder; the `check <label>: <exit>` lines above are the run-check citations.

## Regression checks

- `bun run test:audit-satellite-network` — the full fixture suite plus bun tests; it alone covers the legacy recorded-replay cases (`LIGHTHOUSE_FLOOR_FAILED`, `sitemap noindex flag exempts only the seo floor`, `LIGHTHOUSE_RUN_FAILED`, `lighthouse sample is a minimum over page kinds`), which `--only lighthouse` skips because the runner matches case-sensitively on `name.includes(ONLY)` and those names are capitalized. The `--only 'lighthouse'` filter remains useful for the lowercase lighthouse set only.
- Configured `cheap` check runs at merge; this plan adds no `merge_checks`.

## Verification

- Typecheck: `bun run skills:typecheck` (covers `audit-core.ts`/`run-fixtures.ts` compile) via the cheap stage at merge.
- Grep guards: `grep -n "LIGHTHOUSE_RUN_FAILED" audit-core.ts` shows only the run paths; `grep -n "runs" audit-core.ts` shows `runs` only inside `LighthouseRecordedOutput` and `runLighthouse`/`checkLighthouse`.
- The `--only` commands above are the criterion proofs; each failing-at-base red is recorded under "Red evidence" with its `akrogon run-check` log citation.

## Implementation notes

2026-11-01
- Proof-command corrections (check.fix, review-B F1; equivalence evidence in implementation/report.md): C1's command `--only 'repeat until a run meets'` corrected to `--only 'until a run meets'` — the original substring missed the `lighthouse repeat:` name and selected zero cases. The regression command corrected from `--only lighthouse` to `bun run test:audit-satellite-network` — the case-sensitive filter skipped every capitalized legacy Lighthouse case it claimed to cover.
- C1 test correction: the second stub report emits 90, matching the brief's "80 then 90" (was all-100, which made `scores === 90` unfalsifiable).
- C4 test correction: page-2's failing runs hit the three-run cap, so the queue gains a third failing report, total calls are 4 (index once + three), and the named runs are `page-2#1`-`#3` (run indices are per page). Was queued for two failing runs, asserting `#2/#3` and 3 calls.
- `reports.forEach` gained a block body for lint `useIterableCallbackReturn`; no expectation changed.

## Open limitation

`runs` records scores only, not `user_agent` per run; `user_agent` stays paired with `scores`. Recorded evidence with `runs` but a `scores` that names no run is trusted input, same as today's malformed-score handling (`undefined < floor` → pass). A fourth invocation is never issued, so load bound is three runs per failing page per site.

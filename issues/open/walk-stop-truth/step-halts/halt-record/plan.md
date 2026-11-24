# Plan: halt-record

One exit path writes the rendered-review log through `writeLogFacts` on every post-handoff exit; completion surfaces the log's `halt` code; a returned-without-log run is recorded `NO_LOG: returned without its log`.

## Design↔brief check

No conflicts. Design "Open for the plan" items are answered under Decisions.

## Decisions

- D1 — `halt` is a new optional frontmatter fact in `log-facts.ts` (`FACT_KEY_HALT = 'halt'`), on `LogFacts`/`LogFactsWrite` as `halt?: string`. Present: must be a non-empty string and requires `result: FAILED` (any other outcome carrying it is `UnresolvedLogFacts` on `result`/`halt`). `OUTCOME_VALUES` stays `DONE|PARTIAL|FAILED` (locked design). `renderFactsYaml` emits `halt` when set; `renderLogFactsContract()` gains one bullet, so `.claude/skills/_shared/log-facts-contract.md` is regenerated to match (byte-identity test).
- D2 — `verify-rendered-review.ts`: `verifyRenderedReview` reads the gate handoff first (unchanged); every exit after that resolves `outputs.log_path` and writes via `writeLogFacts`. Success: `result DONE`, `coverage complete`, JSON stamp body as today. `GateHalt`: `result FAILED`, `coverage complete`, `halt: <code>`, body = `error.message` (`HALT: CODE: detail` without the `HALT:` prefix). A `GateHalt` thrown inside `readGateHandoff` (INVALID_GATE_HANDOFF) writes nothing — design: no log path exists yet. Non-GateHalt throws write no log (design Q1.1 covers halts only). A failed log write is swallowed; the halt still propagates (`main().catch` prints message, exit 1) — criterion 2. The hand-written log block at the tail is deleted.
- D3 — `prepare-rendered-review.ts` mirrors D2 through `initializePrepLog` (which already reads the handoff, deletes the stale log and resolves `outputs.log_path`): `prepLog !== null` → catch `PrepHalt` → `writeLogFacts(logPath, {skill, outcome FAILED, coverage complete, halt: code}, error.message)`; swallow write errors; rethrow. `writePrepLog`'s success write moves to `writeLogFacts` (identical rendered output: skill/result/coverage/inventory + JSON stamp body). Halts before `prepLog` exists (unreadable handoff = INVALID_PREP_HANDOFF) write no log.
- D4 — Collected halt: `mergeReviewFindings` collects instead of throwing for `PAGE_CONTENT_REPAIR_REQUIRED`, `PHOTO_REPAIR_REQUIRED` (site findings/verdicts), `REVIEW_FINDINGS_MISSING`; signature `(networkId, siteIds, reviews) → { repairs, halts: {code, detail}[] }`. The convergence block collects `{code:'PHOTO_REPAIR_REQUIRED', detail:'home photos converge\n...'}` per halting group (one entry per group, all group members = halting sites). After `mergeVarietyFindings` + the request/blocked writes, if `halts.length > 0` throw one `GateHalt(code, detail)`: code = the single collected code when `halts.length === 1`, else `REPAIR_REQUIRED`; detail = each class's `code: <route detail>` blocks plus `design-review-request.json written for <sites>` / `blocked rows for <sites>` lines. No `repairs.json` write (unchanged: envelope only on success).
- D5 — `mergeVarietyFindings` gains `haltingSites: ReadonlySet<string>`: a `same_design` pair whose `pair.sites` intersect `haltingSites` is skipped entirely (no request, no blocked row, no allowance). All other rows unchanged; per-site `designFindings` merge untouched.
- D6 — `skill-completion.ts` log branch: `facts.outcome === 'FAILED' && facts.halt !== undefined` → logFailure `{code:'HALT', field:'halt', evidence:'halt <CODE> in log: '+path, detail:'HALT: '+facts.halt+': '+body}` (body = `removeFrontmatter(log bytes)` trimmed). `CompletionFailureCode` union unchanged — the halt code travels in `detail` (answers "Open for the plan: halt code transport": a `halt` fact field beside the outcome, not a widened union; the notice line reports `HALT — halt: <CODE>: <message>`). FAILED without `halt` stays `LOG_RESULT_FAILED`.
- D7 — `NO_LOG` record: `failure_evidence` = `NO_LOG: returned without its log (resolved <r>, declared <d>)`; `recordSkippedUnknowns` reason `NO_LOG: returned without its log`; `clearKilledSkillRun` → `recordReturnedNoLog` emitting `('INFO','returned-no-log','Skill returned without writing its log')`; `recordUnattributedFailureProblem` hint gates on `/^(killed run:|NO_LOG:)/`.
- D8 — Readers of the old prefix read both: `recheck-completion.ts` `replayKind` killed leg → `/^(killed run:|NO_LOG:)/`; `advance-phase.ts` `isKilledRecord` → both prefixes; `stop-excluded-worker.ts` `findAttestation` regex → `/taskstop|killed run|NO_LOG:/i`. Dead-session close keeps `killed run: session <id> ended` (hook-state-tracking.ts L1661, unchanged).
- D9 — `rewindChecked` and `design-review-request.json` (Open for the plan): **kept**. `rewindChecked` deletes hook-state records only; `stageDeletedDispatchFiles` only writes `held_files` entries — no workspace file is touched, so the request survives a rewind to `network-photo-gate` as an on-disk artifact. No code change.
- D10 — Deleted assertions: (a) `run-fixtures.ts` case `a photo finding halts before any design request is written` — its two `design-review-request.json` absence asserts pin the old merge-after-halt order; the case stays with the request/assertion fixed to the new order. (b) `preplog-retry-halt` case's `!existsSync(logAbs)` pins halt-writes-no-log; replaced by `FAILED+halt` asserts. Both deletions recorded here per criterion 3 / design interpretation.
- D11 — In `verify-rendered-review.test.ts`, `mergeReviewFindings` tests become collect-shape asserts (`halts` entries + repairs), and `mergeVarietyFindings` tests gain the `haltingSites` param coverage.

## Interfaces

- `log-facts.ts`: `FACT_KEY_HALT`, `LogFacts.halt?: string`, `LogFactsWrite.halt?: string`; `writeLogFacts` signature unchanged.
- `verify-rendered-review.ts`: `mergeReviewFindings` → `{ repairs, halts: { code: string; detail: string }[] }`; `mergeVarietyFindings(findings, sites, designFindings, haltingSites)`.
- `prepare-rendered-review.ts`: `PrepLogTarget` unchanged; halt write inside `prepareRenderedReview` around the post-`initializePrepLog` body.
- `skill-completion.ts`: `LogFailure.code` union gains `'HALT'`; `blockedResult(..., 'HALT', logPath, 'halt', detail, logPath)` verdict order unchanged (logFailure position already precedes gates).
- Record text (locked): `NO_LOG: returned without its log`; emit code `returned-no-log`.

## Waves

Serial-solo: every wave holds one unit (each unit's prerequisite lands in the wave before it).

| Wave | Unit | Owned paths | Needs first |
|---|---|---|---|
| 1 | Log fact + satellite scripts | `.claude/hooks/infrastructure/log-facts.ts`, `.claude/skills/test-audit-satellite-network/scripts/{verify,prepare}-rendered-review.ts`, `test/run-fixtures.ts`, `test/verify-rendered-review.test.ts`, `.claude/skills/_shared/log-facts-contract.md`, subroutine docs `rendered-review-{verify,prep}.md` | — |
| 2 | Completion | `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/scripts/recheck-completion.ts`, `hooks/tests/{dispatch-outcome,posttool-skill,residue-gate-runner,subagent-stop-handler,unit-outcome-consumers,lost-receipt-replay}.test.ts` | wave 1 (`LogFacts.halt`, `NO_LOG:` record shape) |
| 3 | Readers | `.claude/workflow/scripts/{advance-phase,stop-excluded-worker}.ts`, `hooks/tests/{phase-advance-replays,stop-excluded-worker,phase-close-obligations,close-attempt-records}.test.ts`, `hooks/tests/fixtures/outcome-spine/stage-7/hook-state.json` | wave 2 (`NO_LOG:` record shape) |

## Criterion → proof

| Criterion | Proof (test → command) |
|---|---|
| 1 halted step leaves a completion-readable halt log | T1: `run-fixtures.ts` case `verify halt writes FAILED+halt log` — `expectVerifyHalt`-style SITE_REVIEW_MISSING run, then `parseLogFacts(log)` → `outcome FAILED`, `halt === 'SITE_REVIEW_MISSING'`; T2: same on `prepareRenderedReview` (SITEMAP_PAGE_MISSING halt) asserting `result FAILED` + `halt`; T3 (completion leg): `dispatch-outcome.test.ts` — seeded dispatch + a `halt: CODE` FAILED log → `completeDispatch` blocks `HALT` with `<CODE>` in detail and `failure_evidence` naming the code. Commands: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only halt log`, `bun test --isolate ./.claude/hooks/tests/dispatch-outcome.test.ts` |
| 2 failed log write never replaces the halt | T4: `run-fixtures.ts` case — stage a verify halt with `outputs.log_path` into a nonexistent, uncreatable path (`/proc/unwritable/gate.log`) → `verifyRenderedReview` throws `GateHalt` with the original code/message (no wrapper). Same shape for prep. Command: fixtures `--only unwritable log` |
| 3 one halt names every class + route; request written; no repairs.json | T5: `run-fixtures.ts` — designed network, site-1 `page_content` finding, site-2 fail photo verdict + `design` finding: single `REPAIR_REQUIRED` halt listing `PAGE_CONTENT_REPAIR_REQUIRED`/`PHOTO_REPAIR_REQUIRED`/design route tokens, `site-2/05-design-system/design-review-request.json` written, `!existsSync(repairs.json)`; existing `expectVerifyHalt` envelope-absence stays. Command: `--only one halt` |
| 4 same_design pair touching a halting group writes nothing | T6: `run-fixtures.ts` — converged group + `same_design` pair with no per-site finding → neither `design-review-request.json` nor `homepage-design-blocked.json`; unit-level `mergeVarietyFindings` haltingSites case in `verify-rendered-review.test.ts`. Commands: `--only convergence` + `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` |
| 5 `NO_LOG:` record replays and counts like killed | T7: `dispatch-outcome.test.ts` `failure_evidence` `NO_LOG:` (edited); T8: `posttool-skill.test.ts` emit `returned-no-log` (edited); T9: `phase-advance-replays.test.ts` killed-run seeds → `NO_LOG:` (edited, replay still passes); T10: `stop-excluded-worker.test.ts` NO_LOG attestation (new small case); T11: dead-session still `killed run:` (existing `stop-excluded-worker.test.ts` L553 assertion, kept). Commands: `bun test --isolate` per file |

Doc checklist: `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (log-on-halt + one-halt order); `rendered-review-prep.md` (log-on-halt); `.claude/skills/_shared/log-facts-contract.md` (new `halt` bullet, regenerated). No other doc affected.

## Condition check (decisions vs done-criteria)

- C1 "completion reports that code" — D6: `facts.halt` parsed before verdict; code rides `detail`. Case: T3 asserts `detail` contains `SITE_REVIEW_MISSING`-style code; a FAILED log without `halt` still yields `LOG_RESULT_FAILED` (unchanged leg, T3 second assert).
- C2 "halt's own code and message" — D2/D3: log write inside try/catch that swallows only the write error and rethrows the original error object; T4 is the red-for-missing case (today: hand-written block also throws, but the catch is new — no existing test proves the swallow).
- C3 "one halt … design-review-request.json written … no repairs.json" — D4/D5 ordering; T5 lists both file assertions; `expectVerifyHalt`'s envelope-absence still guards every other halt.
- C5 "dead-session close still records `killed run:`" — `closeSessionEndedAttempt` untouched; existing `stop-excluded-worker.test.ts` asserts `^killed run: session` (kept green = no accidental rename).
- Freshness of `failure_evidence` across reruns: `recordDispatchFailure` overwrites per completion — no staleness condition stated.
- `halt` fact on a DONE log: refused at write by D1's contradiction leg (script cannot emit it); a hand-written DONE+halt log reads `UnresolvedLogFacts` → `LOG_FACTS_UNRESOLVED`, never HALT — condition held, case T3 third assert in log-facts.test.ts.

## Red-at-planning

- T1/T2 red today: scripts write no log on halt (hand-written blocks, success only). Temporary break: none needed — the failing parse/log-absence is the red.
- T3 red today: `LogFacts` has no `halt` field; FAILED→`LOG_RESULT_FAILED`. Temporary break: `halt: SITE_REVIEW_MISSING` frontmatter key parses as ignored extra → outcome FAILED path.
- T5/T6 red today: halts throw inside `mergeReviewFindings`/convergence before writes.
- T7/T8 red today: record text is `killed run: …`, emit `killed-run-no-log`.
- T9 red today: `replayKind` matches only `killed run:` → `NO_LOG:` record replays as `completion`, not `killed`.
- T10 red today: `/taskstop|killed run/i` ignores `NO_LOG:`.

Recorded red outputs (current head ebf3f03):

- T1 `halt-record: a halted gate writes a FAILED log carrying its halt code` — `condition failed: halted gate wrote no log`
- T2 `rendered-review prep writes a FAILED halt log on halt and no log without a handoff` — `condition failed: halted prep wrote no log`
- T4 `halt-record: a halted gate whose log write fails still exits with its own code and message` — PASS at planning: current code writes no log at all, so the intended write path cannot exist to swallow the halt; the guard exists for the path this leaf adds (necessarily-red shape kept per criterion 2; the swallow leg is proven by T1/T2 once the write exists).
- T5 `halt-record: one halt names every repair class and route after the design requests are written` — `condition failed: halt misses photo class HALT: PAGE_CONTENT_REPAIR_REQUIRED: site=site-1 url_path=/laser: phone number stale` (today's first-thrown halt names one class only)
- `a photo finding halts before any design request is written` (edited) — `condition failed: request not written before the photo halt: site-1`
- `photo convergence: a never-deployed converged network halts PHOTO_REPAIR_REQUIRED before any design request and again on rerun` (edited) — `condition failed: first run: halted gate wrote no log`
- `log-facts.test.ts` — 4 fails: `result FAILED carrying a halt code parses the halt fact`, `halt on a non-FAILED result names both facts`, `empty halt value is unresolved naming halt`, `writeLogFacts emits a halt fact that parses back and refuses halt on DONE`
- `dispatch-outcome.test.ts` — 2 fails: `returned without its log records NO_LOG failure_evidence` (record shows `killed run:`), `FAILED facts carrying a halt fact report the halt code` (notice shows `LOG_RESULT_FAILED`)
- `posttool-skill.test.ts` — 2 fails: emit `killed-run-no-log` vs expected `returned-no-log` (both no-log cases)
- `stop-excluded-worker.test.ts` — 1 fail: `normal confirmation rejects a retry admitted during stillness` (NO_LOG record missed by `/killed run/i` attestation)
- `subagent-stop-handler.test.ts` — 1 fail: `2f: stop with no log is non-success` (evidence `killed run:` vs `NO_LOG:`)
- `unit-outcome-consumers.test.ts` — 1 fail: `a killed run (no log on disk) still records every unit unresolved`
- `lost-receipt-replay.test.ts` — 1 fail: `missing log finishes killed-blocked` evidence assert
- `residue-gate-runner.test.ts` — 1 fail: `killed run records unknowns for applicable gates`
- `phase-close-obligations.test.ts` — 1 fail: `AC2` blocked-advance status 0 vs 1 (isKilledRecord misses NO_LOG:)
- `verify-rendered-review.test.ts` — 4 fails: collect-shape asserts (`out.halts`/`out.repairs` on the thrown shape)
- `all-kind-review.test.ts` — 1 fail: `a same-design pair touching a halting site writes no request and no row`
- `phase-advance-replays.test.ts` NO_LOG-seeded killed replays and the new retro-prefix replay — PASS at planning: replayKind's killed leg routes identically to completion for these seeds; the regex update stays (design-locked record wording) but these tests cannot pin it red. `close-attempt-records` TTL seed+assert pair moved to NO_LOG: together (record-shape fidelity; evidence text is data, not reader surface here).

Check-run analysis is out of scope: `akrogon config` surfaces no paid run-check for this leaf — verification is the local commands mapped above.

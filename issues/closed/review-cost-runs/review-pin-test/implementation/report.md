# Implementation report: review-pin-test

Seat A, serial-solo (every plan wave holds one unit). Base 31b108679c04f3e5c63d38e3ae99b5d59b5b7d20.

## Refresh

- 2026-11-20: fetched origin, rebased onto origin/main 31b108679c. Branch already current, no move.

## Units

- U1 `a33b639b78`: `capture-review.ts` gains the Sonnet high candidate in `PIN_TESTS` (D1) and `LaneResult.model_usage` (D2). `hooks:typecheck` passed (`check hooks-typecheck-u1: 0`).
- U2 packet: fresh plants, written by a scratch script to `$SCRATCH/packet/<lane>.json` (never committed). Kinds per lane: unsupported_claim, source_context, repeated_passage (within one page), plus approved_defect on website/landing/pitch (D4). Clean passages: website summit `areas-served`, landing `disclaimer.md`, pitch section `s2`, satellite contact `opening`. The free dry check (`parseLanePlants`, then `applyReviewPlants` on `stage4Files`) showed every defect present before review, every approved line present and every clean passage intact on all four lanes (exit 0).

## Grant count lines

Grant: `readiness.yaml grants[0]` (operator door t1xr, 2026-11-20). Bound: at most 2 invocations per command, counting every invocation that reaches a paid session. Prior use in earlier artifacts: none (plan.md records 0/2 everywhere).

- L1 `capture-review.ts --case pin-test`, all four lanes, on `a33b639b78`: count before launch 0/2, unit = invocation. Ended 15:14:30 UTC. Outcome: 12 of 16 lane runs `ran: true`, each passing every check. All four satellite runs failed before their session (`verify-network (planted) exited 1`, `VERIFY_PHASE_ENTRY: snapshot is "unreadable"`). That is a driver defect on main since copy-judgment-bound (2026-10-30), and no paid session was reached for satellite. Run-check `check pin-test-1: 1 …/implementation/check-pin-test-1-1795187670391-1546671.log`. Evidence root `$SCRATCH/pin-evidence` (results-website-landing-pitch-satellite.json, failures/*-satellite). Count after: 1/2.
- L2 `capture-review.ts --case pin-test --lanes satellite`, on `bad82b6cc3` (satellite fix): count before launch 1/2, unit = invocation. Ended 15:29:46 UTC (about 14 min wall). Outcome: 4 of 4 satellite runs `ran: true`, all plants caught and edits logged, check exit 0. `acceptable_unchanged` true for sonnet55-medium only. Cost $3.00. Run-check `check pin-test-2: 0 …/implementation/check-pin-test-2-1795188586986-1683521.log`. Count after: 2/2 (bound reached).
- Record side (`capture-review.ts --case record`, `capture-verify.ts`, `capture-website.ts` rewrite): not launched, 0/2 each. Held by B1 below.

## In-branch fixes

- `0d313b271b` (test, `Test-Change:` trailer): the criterion-3 walk skips `local/recording` by one named exemption naming local-recording-tie-rerecord. Cites brief criterion 3 as amended by the operator relay t1xw 2026-11-20. The walk otherwise finds the same 9 sessions, and a moved pin still turns it red.
- `bad82b6cc3` (driver, `Test-Change:` trailer): the satellite lane no longer runs `verify-network` before the review. verify-network needs a content-verify phase entry (VERIFY_PHASE_ENTRY) and a copy verdict (COPY_VERDICT_MISSING), both since copy-judgment-bound 2026-10-30, and in the blueprint content-verify follows content-review. Rebind and gate handoff placement stay. A free dry run of the satellite lane up to the session (consumer, place, plants, rebind, before-record, handoff validation, no-op edit check) exited 0 before the paid launch (`check sat-dry: 0 …/implementation/check-sat-dry-1795186667078-1599103.log`). Feeds: satellite pin-test rows only.

## Choice (model-choice reading, D7)

- Summed `total_cost_usd`: sonnet-5-5/medium $1.27, sonnet-5-5/high $1.73, opus-5-5/medium $2.99, opus-5-5/high $3.88.
- All 16 rows caught every plant, logged every plant edit, kept and flagged approved text and exited 0 on check-review-edit.
- Satellite clean passage: opus medium, opus high and sonnet high removed "This page carries no way to send a message, and nothing is sent or stored from it. Nobody is promising a reply here." `page-kind-contact.md:23,36` forbids that sentence. The packet's clean passage (the committed stage-4 contact opening) was therefore not clean, and their edit is a correct fix. sonnet-5-5/medium left the sentence in place. sonnet-5-5/high replaced it with "Bring a route, a question or a correction to the form on this page.", which the rule allows.
- Chosen: claude-sonnet-5-5 medium, the cheapest candidate passing every row under both readings. Commit `6eed5d2308` moves SKILL.md, the oracle row (basis `paired_check`) and adds the record `.claude/workflow/effort-pins/write-review-copy.md`.
- Evidence for the reviewing seat, copied out of scratch so it outlives this pass: `implementation/pin-evidence/{pin-evidence,pin-evidence-2}/pin-test/<pin>/<lane>/{diff.txt,log.md,result.json}`, the results files, and `implementation/pin-evidence/packet/`. Delete with the packet after review (plan verification step 5).

## Proof results (head `6eed5d2308`, base `31b108679c`)

- C1, C2: `bun test --isolate ./.claude/hooks/tests/write-review-copy-pin.test.ts`: criterion 1 and 2 cases pass. `check pin-c1c2: 1 …/implementation/check-pin-c1c2-1795188679277-1845256.log`.
- C2: `bun run contracts:verify`: `check contracts-verify: 0 …/implementation/check-contracts-verify-1795188680514-1845331.log`. `bun run hooks:typecheck`: `check hooks-typecheck-pin: 0 …-1795188689518-1845422.log`.
- C3: red, as expected before any re-record. The first failing recording is `ecommerce/contradict-fact/03-review` (same log). The consumer-order case passes.
- Not run: `akrogon verify`, the spine re-records and the spine test. All wait on B1.

## Blocker B1 (operator-only)

- Input: grant `readiness.yaml grants[0].operations`.
- Attempted operation: re-record `ecommerce/{good,omit-fact,contradict-fact,equivalent-fact}` (`03-review` in each holds a write-review-copy session) with `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce` and `--page-variant omit-fact|contradict-fact|equivalent-fact`, 4 invocations at about $1.6 each at recorded cost.
- Identity: the operator's `claude -p` login on this host.
- Error: the grant names `capture-website.ts rewrite case` only, so this operation is outside it. C3 stays red on these four recordings without it (`check pin-c1c2` log).
- Owner: operator.
- Exact operator action, one of:
  1. Add `capture-website.ts --case ecommerce` (4 variants, at most 2 invocations each) to `grants[0].operations`, or
  2. Rule the ecommerce recordings out of criterion 3 by a named exemption.
- Next action: with the answer, A re-runs implement from head `6eed5d2308`. It launches the record side in plan D10 order (review x4, verify/website, website/rewrite, then ecommerce if granted), runs the spine and `akrogon verify`, and moves to check.review. No record-side launch ran, so no recording is half re-recorded.
- Scratch evidence roots removed by `capture-review.ts --case cleanup` (`check cleanup-pin-evidence: 0`, `check cleanup-pin-evidence-2: 0`), scratch tools and packet deleted.

## Pass 2 (implement, 2026-11-20): B1 answered

- B1 cleared: `readiness.yaml grants[1]` (operator via watch t1xw, issues/chart/review-copy-cost/INTAKE.md) adds `capture-website.ts --case ecommerce` for the four variants, at most 2 invocations per variant.
- Refresh: fetched origin, rebased onto origin/main `31b108679c`. No move (head `6eed5d2308`).
- L3 `capture-review.ts --case record` (four lanes), on `6eed5d2308`, grants[0]: count before launch 0/2, unit = invocation. 15:46:20 to 15:54:35 UTC (about 8 min). Exit 0, four lanes recorded at claude-sonnet-5-5/medium. website plants 6/6 edits 5/6 $0.40. landing 7/7, 6/6, $0.26. pitch 7/7, 6/6, $0.29. satellite 6/6, 5/6, $0.34. `check record-review: 0 …/implementation/check-record-review-1795190075239-1963025.log`. Count after: 1/2. Committed `e1b559c43d`.
- D11 `3035558f7b`: the adaptations test drops its review/satellite half (transforms, meta-layer root, diff.txt check). The fresh capture has no `original/`, no `post_capture`, and its briefs carry the five direction fields. `check adaptations: 0 …-1795190114292-2031945.log`.
- Not launched: `capture-verify.ts`, `capture-website.ts` rewrite, `capture-website.ts --case ecommerce` x4. All 0/2.

### Spine replay on the new review recordings (head `3035558f7b`)

`bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`: 186 pass, 4 fail. `check spine-u4: 1 …/implementation/check-spine-u4-1795190129551-2032295.log`.

- F1 `client-voice-spine.test.ts:1854` expects review/website `capture_command` to end `--lanes website`. The real invocation ran all four lanes. This is a stale literal and is corrected by real output if the recordings stay.
- F2 website (e) `client-voice-spine.test.ts:1894`: `brief_miss location-pages/summit.md` has no `## Edits` row. The plant removes the office hours line from the Summit location page (`review-plants.ts:130-135`). The reviewer did not restore it: `review/website/diff.txt` does not touch `location-pages/summit.md`. The replaced Opus medium recording (`8eceffa225`) did edit `after/location-pages/summit.md`. This is a real catch miss at the chosen pin. The Q2-2a packet had no brief-miss plants, so the pin-test could not show it.
- F3a satellite (e): `brief_miss site-1/04-content/bodies/about.body.md` (section_restored, "research"). The reviewer added the research-method sentence to the about page and logged it (`review/satellite/log.md`, row `site-1/about | brief`). The row's before/after text lacks the word "research", so `editsLogged`'s text match refuses it. (d) passes for this plant.
- F3b landing (h) `client-voice-spine.test.ts:1908` expects the recorded copy-verify to HALT on the landing shape gap (`check-writing-pages.ts exit 2`). The new verify ran `check-writing-pages.ts` clean (exit 0, PASS). Its log says the review restored the missing email field, so the gap the HALT expected is gone.

## Blocker B2 (operator-only): the chosen pin fails an existing spine check

- Criterion: C3, "the replayed spine's existing checks pass on them".
- Cause: F2. At claude-sonnet-5-5/medium the reviewer missed a planted brief miss that claude-opus-5-5/medium caught. C1/C2 follow the brief's Q2-2a rule, whose packet kinds do not include brief misses, and pick Sonnet medium. C3 then fails on that pick. No fix inside the leaf's owned surfaces satisfies both. Retrying the record (1/2 left) on a nondeterministic miss would be a reroll, not evidence. `editsLogged` for a `judged` plant only asks for some logged edit on the page, so it is no proxy for the choice and stays.
- Attempted operation: none further. No verify, rewrite or ecommerce capture has run.
- Identity: the operator's `claude -p` login on this host. Owner: operator (Q2-2a is the operator's rule).
- Exact operator action, one of:
  - O1 Revert the pin to claude-opus-5-5/medium. The record's reason cites F2. A reverts `6eed5d2308`'s SKILL.md and oracle-row change and `e1b559c43d`/`3035558f7b`. C3 is then green on the existing recordings with no further spend. Cost: about $1.7 more than Sonnet medium per four-lane run ($2.99 against $1.27 in the pin test).
  - O2 Keep claude-sonnet-5-5/medium and accept the brief-miss gap. Rule the website `brief_miss` (e) expectation out for this pin, then A finishes F1, F3a and F3b as recorded-output corrections and runs the remaining re-records (verify, rewrite, ecommerce x4).
  - O3 Try claude-sonnet-5-5/high. A spends the last record invocation (2/2) with no pin-test evidence on brief misses, and stops again if it misses.
- Recommendation: O1. The old pin passes every existing spine check, and the new one fails a real one. The pin-test packet did not test the defect kind it missed.
- Next action: with the answer, A resumes implement from head `3035558f7b`.

## Pass 3 (implement, 2026-11-20): B2 answered, O1

- Answer: operator relay t1xw (issues/chart/review-copy-cost/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (pin revert, B2)`), O1. The pin stays claude-opus-5-5 medium. The brief now adds that the chosen pin must also pass the existing spine checks, and the C3 walk holds no exemption.
- Refresh: fetched origin, rebased onto origin/main `31b108679c`. No move (head `3035558f7b`).
- `1f712d0464` revert of `e1b559c43d` and `3035558f7b`, with a `Test-Change:` trailer per restored path. The tree then equals `6eed5d2308` (`git diff --stat 6eed5d2308 HEAD` empty).
- `2b635fb345`: SKILL.md `model: claude-opus-5-5`, oracle row back to `{ claude-opus-5-5, medium, operator-2026-10-07 / writer-model Q2-2a }`, record `chosen` set to Opus medium, `reason` naming F2. The 16 runs are unchanged.
- `376b7fb3dc` (`Test-Change:` trailer citing brief criterion 3): the C3 walk drops the `local/recording` exemption. The question was whether to remove it here or leave it for local-recording-tie-rerecord. It is removed here. The brief's criterion 3 now says the walk covers every recording with no exemption, and the walk passes because S6 ran at Opus medium. The test file now equals its planning-era form (`aed2aaf886`).
- Grant use, final: pin-test 2/2. Review record 1/2 (its output reverted). verify, rewrite and ecommerce 0/2 each.
- Scratch evidence root of the record run cleared (`check cleanup-record: 0`). `implementation/pin-evidence/` stays for review and is deleted with the packet after review (plan verification step 5).

## Proof results (head `376b7fb3dc`, base `31b108679c`)

- C1, C2, C3: `bun test --isolate ./.claude/hooks/tests/write-review-copy-pin.test.ts`, 5 pass. `check pin-final: 0 …/implementation/check-pin-final-1795190794023-2188697.log`.
- C2: `bun run contracts:verify`, `check contracts-final: 0 …-1795190812169-2194368.log`.
- C3 spine: `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`, 194 pass, 0 fail. `check spine-final: 0 …-1795190810755-2189973.log`. This is the same recordings and adaptations test as base.
- `bun run hooks:typecheck`: `check typecheck-final: 0 …-1795190821303-2194829.log`.
- `akrogon verify` on `376b7fb3dc`: green (16:07:03 to 16:07:31 UTC).

## Changed files against base

- `.claude/hooks/tests/write-review-copy-pin.test.ts` (new, criterion tests).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`: Sonnet high candidate, `model_usage` per lane, satellite pre-review verify-network call removed.
- `.claude/workflow/effort-pins/write-review-copy.md` (new, the pin record).
- SKILL.md and `contracts-verify.ts` end equal to base.

## Known limitations

- `model_usage` on Sonnet candidates may include parent-session tokens under the same key (D2). The record says so.
- The Q2-2a packet held no brief-miss plants. F2 came from the spine replay, not the pin test.
- The choice itself is not asserted by any test. The reviewing seat reads it from the record and `implementation/pin-evidence/`.

## check.fix (2026-11-20)

- Prior reviewed base/head: `31b108679c` / `376b7fb3dc`. Handed-off base/head (after B's check.repair): `31b108679c` / `4cc7d76a16`. Refresh before reading findings: no move. Refresh after the repair: no move, head `c770737dce`.
- Input: review-B.md `Handed to A`, F3 only (a recorded model choice). F1 and F2 were repaired by B.
- F3 `c770737dce`: re-read the four pitch diffs (`implementation/pin-evidence/pin-evidence/pin-test/<pin>/pitch/{diff.txt,log.md}`) against write-review-copy `SKILL.md:124` (keep one, remove the rest). The packet doubled the sourced 60-sites line (`info.md:8`) beside the approved 80-sites line. sonnet-5-5/medium removed both copies and the narration count, and its log says it did so to remove the contradiction with the approved line, a conflict it also listed for the owner. Opus medium, Opus high and Sonnet high kept one copy and flagged the conflict. `at_most_once` accepts zero copies, so the flag passed. The record's reason now says this. The raw rows and the chosen pin (Opus medium) are unchanged. No re-record, no paid launch.
- Proofs on `c770737dce`: `check pin-f3: 0 …/implementation/check-pin-f3-1795191430083-2560797.log` (5 pass), `check contracts-f3: 0 …-1795191431288-2560878.log`. The spine is not rerun because its inputs did not change since B's `check spine-repair: 0` on `4cc7d76a16` (only the record's reason changed). `akrogon verify` on `c770737dce`: green (16:17:17 to 16:17:43 UTC).

## Post-review cleanup (2026-11-20)

Slot B removed the retained packet and copied run evidence at `implementation/pin-evidence/` with the planned `capture-review.ts --case cleanup` command. `check cleanup-pin-review-copy: 0 implementation/check-cleanup-pin-review-copy-1795191521467-2576717.log` confirms the evidence root is absent and no trust entries remain under it.

## check.fix after red merge (2026-11-20)

- Rejected run: merge attempt `9219e808-951b-4113-a093-62545fa06c9d`, run `38563e1e-de69-4414-affd-9b251c8f8430`, `bun run framework:verify` exit 1, base `31b108679c`, head `c770737dce` (`implementation/check-verify-1795192345126-2578279.log`).
- Refresh: no move before or after the repair.
- F4 (cause in the leaf diff, B's test from `3148f0e843`). Recorded failing output (log :8182): `(fail) satellite record keeps the prior fixture when the verifier exits nonzero [55871.74ms]`, `this test timed out after 30000ms`, child status null after the runner killed it. Reproducing command `bun run hooks:selftest` on the rejected head `c770737dce`: green, the test passed in 10579 ms (`check selftest-repro: 0 …-1795192566678-2980692.log`). The failure needs the full framework:verify load, which run-check may not run. The recorded output is the evidence: 55.9 s under load against a 30 s budget. The repair `36ff9651e0` sets the budget to 120 s, the same as `capture-failure-mode.test.ts:366,405`, which also builds a full replay consumer. Assertions unchanged. Rerun on `36ff9651e0`: `bun test --isolate ./.claude/hooks/tests/capture-review.test.ts` pass in 5640 ms (`check capture-review-narrow: 0 …-1795192705830-3069138.log`), `bun run hooks:selftest` 5821 pass (`check selftest-fixed: 0 …-1795192792662-3069950.log`).
- F5 `test:ahrefs-env-runner` and F6 `test:emdash-routes`: no cause in the leaf's diff (backlink and Emdash code and runners equal base). Retry on `c770737dce`: `check retry-ahrefs-env-runner: 0 …-1795192597739-3061651.log` (63 pass), `check retry-emdash-routes: 0 …-1795192694172-3062007.log` (15 pass). Both are load timeouts in the merge run (5000 ms Python spawn, local hub restart), not leaf defects.
- `akrogon verify` on `36ff9651e0`: green (16:39:53 to 16:40:18 UTC).

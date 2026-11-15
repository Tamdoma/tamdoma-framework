# Brief 5b: U4b research test upkeep (arch-discover-providers + route pin)

## 1. Goal
Existing research (pool build, dilutor-fit, topic-facts, ownership) tests get explicit ownership or the new plain-build/--check behavior, and the pinned finalize route test follows the new route (plan D4, D5, D6, D9).

## 2. Acceptance criteria
1. Every test in the owned files passes with the commands in section 7, except failures that also fail at base 048383df93 (show the base run for any you claim).
2. No owned test passes by weakening the not-live ownership requirement or changing a recorded output.


## 3. Read first
- /home/ivan/.claude/skills/implement-issue/ponytail.md
- .claude/skills/arch-discover-providers/test/ownership-helpers.ts
- the sweep logs listing current failures: /home/ivan/Work/infra/tamdoma/framework/issues/open/topic-theme-fit/theme-owned-research-plan/implementation/check-sweep-*.log (read with akrogon log <path>)

## Binding facts (landed on the lane, read the code)
- Not-live networks now plan only from a bound `00-network/pools/topic-ownership.json` (D1). `previewSiteDraws` (`.claude/skills/_shared/scripts/site-draws.ts`) loads it once and throws `TopicOwnershipStop` (`HALT: TOPIC_OWNERSHIP_<MISSING|UNREADABLE|INVALID|STALE>: ...`) when absent or bound to other config/stock. Live networks (deployed site or `deploy_pending.json`) never read it.
- Binding = `{config_sha256: <seed hash: ledger config_hash, or configHash(config) with no ledger>, page_records_sha256, qa_topics_sha256, qa_questions_sha256}` (sha256 of the frozen files' bytes). Editing the config or pools after writing the record makes it stale.
- `build-pools.ts` plain build (no `--ownership`) is now a stock freeze: pool checks, writes pools and citations, SKIPS the draw/fit gate, prints `ownership binding: <json>` (D4). The draw gate (`POOL_DRAWS_FAILED`, `POOL_FIT_SHORTAGE`, `POOL_DRAWS_UNCERTIFIED`) runs only with `--ownership <judgments>`, which then writes `pools/topic-ownership.json`. `--check --pages plan` on a not-live network prints `MISSING topic-ownership.json` / `STALE topic-ownership.json <axis>` / `INVALID topic-ownership.json <detail>` and exits 4 before the eligibility verdict (D5).
- Shared test helper `.claude/skills/arch-discover-providers/test/ownership-helpers.ts`: `readFrozenStock(net00)`, `frozenBinding(configPath, net00)`, `wholeKindRows(configPath, net00)` (each site owns its whole kind, split by group among same-type sites), `writeBoundOwnership(configPath, net00, rows?)` (binds through the real binder, writes `pools/topic-ownership.json`), `writeRawOwnership(net00, record)`. Use it; do not write a second binding computation. Whole-kind ownership on the main fixture network gives a byte-identical preview to the old theme-blind draw (D8), so expectations about drawn pages should not move.

## Upkeep rules
- This is the brief's required fixture upkeep (brief.md What: "Other not-live planner and pool test setups get explicit ownership"). Change setups, not product code. For each failing test: add explicit ownership after the last config/pool write (setups that write pools directly: `writeBoundOwnership`); a test that expects the draw gate from a plain build now runs the plain build, writes judgments (`wholeKindRows` + `frozenBinding`, or its own rows) and builds again with `--ownership`.
- Change an existing expectation only when the new rule contradicts it (cite D1/D4/D5 and the brief line), never to hide a real regression. Do not weaken a not-live refusal and do not hand-patch a recorded output. If a test's expected bytes move for any reason other than an added ownership file key, stop and return a mismatch with the diff.
- Every commit that changes an existing test or test helper file ends with one trailer per changed old test file in the final trailer block: `Test-Change: <exact path> brief What bullet 3 (not-live setups get explicit ownership); <what changed>` (add `; expectation per plan D4` etc. when an expectation changed). No co-author line.
- Do not edit product code (`.claude/skills/*/scripts`, `_shared/scripts`, `workspaces/*/lib`, `workspaces/*/scripts`). A product defect found is a mismatch with evidence.
- Do not edit the planned criterion tests (`topic-ownership-plan.test.ts`, `topic-ownership-check.test.ts`, `topic-ownership-fixtures.test.ts`, `three-theme-network.test.ts`, `record-topic-ownership.test.ts`) or `ownership-helpers.ts` (return a mismatch instead).

## 4. Owned paths
- .claude/skills/arch-discover-providers/test/build-pools.test.ts, pool-parity.test.ts, dilutor-fit.test.ts, topic-facts-snapshot.test.ts, topic-facts tests, topic-ownership.test.ts (its T3 'bypassed' and T4 cases contradict the new rule: rewrite them to the new rule), topic-ownership-absent.test.ts (D9: rewrite so its absent-record case runs the live path and keeps the base hash), fit-helpers.ts (helper H2, writeAllEligible) and any local stage-and-build helper copies (H4)
- .claude/hooks/tests/satellite-live-replay-cases.test.ts line ~137: the finalize route is now ['finalize/build-providers-file','discovery/topic-ownership','finalize/build-pools-file','finalize/dilutor-fit','finalize/topic-facts'] (D6, design B1 'its row in the research SKILL.md subroutine table and route')
- any other failing file under .claude/skills/arch-discover-providers/test/ EXCEPT topic-ownership-check.test.ts and ownership-helpers.ts
Prerequisites: U1 landed (on HEAD). Shared test resource: none.

## 5. Do-not
See Upkeep rules. Reasons: tests are locked after planning and change only with a cited brief outcome; product changes belong to A. Exception: a revised brief from A.

## 6. Steps
1. bun install --frozen-lockfile --backend=copyfile. 2. Run each owned file, fix setups file by file, rerun. 3. Commit with trailers.
Advisory size: as listed, about 4 turns per file.

## 7. Commands
- akrogon run-check --name u4b-research -- bun test --isolate ./.claude/skills/arch-discover-providers/test/
- akrogon run-check --name u4b-route -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts (the print-plan case there needs the fixture runner, fixed by U5; report it)

## 8. Report
Return the commit id(s) and:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:

# Implementation report: phase-contract-tables

## Base and head

- `AKROGON_BASE`: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`
- Committed head: `00dca692dc` (F5 test-expectation repair; base now `1ad01e58c0` after B's merge-attempt rebase)
- Refresh: `git fetch origin` + rebase — branch was already up to date on `origin/main`, no moves.

## Mode

`implement: subagents`; wave 1 held 4 units so it ran as two waves (U1a+U1b+U2 parallel, U3 queued by the harness cap; U4 in wave 2 after U2/U3 landed, per its sweep dependency). Five worker worktrees (`…-u1` … `…-u5`), all removed.

## Worker returns (folded)

- U1a (`e43f29085`, lane `7d63e2cead`): contracts-verify + phase-contracts-coverage + both test files. 45+22 tests green, typecheck green. Kept both T61- numbered blocks (gates tests and mockup-publish tests) — the brief's "duplicate" phrasing was wrong, both sets are distinct and named.
- U1b (`54772462e`, lane `a8dec77f59`): scanner `BLUEPRINT_ROW_MISSING` removal. Returned T06 as a mismatch (expectation unreachable: fixture-observed violations live in `fixture_results`, not `report.violations`; an expected mismatch yields exit 0).
- U2 (`babd4dcdf`, lane `566196a149`): 13 blueprint sections deleted, 2 prose edits in journey-strategy-audit, one stray "in Phase Contracts artifact cells" in data-led-pr-campaign fixed. `! grep` green.
- U3 (`521b2f3c0b`, lane `e080186877`): 16 `extension.md` sections deleted + `fail-contracts/` dir deleted. `! grep` over its own set green (only `.claude/extensions/README.md` remained, owned by U4).
- U4 (`26547ba25`, lane `8f7858ccd3`): 12 doc/skill files. `CONTRACTS_VERIFY_FAILED` kept and reworded; Step 4.1 gate, `PHASE_CONTRACT_UPDATE_REQUIRED` halt and its exit line deleted; `## Phase Contracts Annotation` deleted.

## A's own commits

- `3d05612642` — T06 expectation correction (the plan-issue correction rule; old expected `SECTION_SHAPE_MISMATCH` in `report.violations`, new expects `FIXTURE_EXPECTATION_MISMATCH` + observed `SECTION_SHAPE_MISMATCH` in `fixture_results`; same refusal surface, `Test-Change` trailer).

## Done-criteria proof

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 (no-section pass, no table kinds emitted) | `bun test ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts` | `19c6c70fd` | green, `check c1c2-tests-corrected: 0` — T69 green; `'phase-contracts'` no longer a valid check literal so the extension gate scan cannot emit it |
| 2 (route refusals) | same file, T54-T66 + fail-subroutine fixture | `19c6c70fd` | green (inside the 67-pass run above) |
| 3 (shape mismatch refused) | `bun test ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` | `19c6c70fd` | green, `check t06-restored-green: 0` — corrected T06 proves observed mismatch is refused via `FIXTURE_EXPECTATION_MISMATCH` + exit 1; deliberate-break equivalence at `check t06-deliberate-break: 1` |
| 4 (no table/duty text left) | `grep -rln` over `.claude docs shared integrations` | `19c6c70fd` | green, `check repair-b-c4-authoring: 0` (B's repair sweep over the repaired head) and `check c4-final-sweep: 0` — only two hits, both legit: the `phase-contracts-coverage` filename import (locked path) and the T69 test name proving absence |
| checks (`cheap`) | `akrogon verify` | `19c6c70fd` | `verify leaf 19c6c70fde0b1a5e32538948e3ba974cedb223a2: green` |

No `merge_checks` run (merge-turn only).

## Changed files (all commits)

- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` — reduced to route-kind type + finding maker + path normalizer
- `.claude/workflow/scripts/contracts-verify.ts` — table checkers/parsers deleted; route checks kept
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` — `validateBlueprintRows`, `BLUEPRINTS`, `BLUEPRINT_ROW_MISSING` deleted
- `.claude/hooks/tests/{contracts-verify,extension-verify-gates,scan-section-shape-alignment}.test.ts` — table tests deleted, T69/T06 added/corrected, `phaseContractFindings` + `'phase-contracts'` + `fail-contracts` test deleted
- 13 blueprint `## Phase Contracts` sections deleted (+2 prose fixes)
- 16 `extension.md` `## Phase Contracts`/`### Coverage` sections deleted + `fail-contracts/` fixture deleted
- 12 doc/skill files cleaned (skills, README, orchestrator doc, docs)
- No `AREA.md` change needed — no naming drift.

## Known limitations

- Nothing checks promise-to-check rows any more — accepted by operator in 5a.
- `reachableScriptNames`/`collectFrameworkVerifyEvidence` kept despite losing their production caller (verify-aliases.test.ts imports them).
- U1a's brief mislabelled the second T61 block as a duplicate; the worker kept both blocks correctly. Plan corrected in substance: both sets stay.

## Late additions

- `98ad29994` — trailer-only empty commit carrying the 12 `Test-Change:` citations the phase guard requires for the fixture `extension.md`/`.yaml` files changed by U3's commit.

## Grants

None used. No paid launches, no `.env` reads, no live operations.

## check.fix additions (after review-B fix verdict)

- `19c6c70fd` (B's repair): deleted the surviving "contract artifact cells" clause in `data-led-pr-campaign.md:140`; `check repair-b-c4-authoring: 0`.
- F3 — proof-command correction (plan-issue rule): the planned command `bun test .claude/hooks/tests/contracts-verify.test.ts .claude/hooks/tests/extension-verify-gates.test.ts` treats unprefixed paths as name filters under bun 1.4.4 and ran zero tests (`check repair-b-c1c2-tests: 1`, diagnostic directs `./` prefixes; same defect already present in the earlier implementation log). Corrected command: `bun test ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts` → `check c1c2-tests-corrected: 0`, 67 pass / 0 fail — the full case set, so equivalence holds. Criterion 3 command corrected the same way: `bun test ./.claude/hooks/tests/scan-section-shape-alignment.test.ts`.
- F2 — T06 correction equivalence evidence: deliberate break applied to `validateSectionCase` (`if (false && detected !== expected)`), uncommitted and restored after the red run.
  - Broken: `check t06-deliberate-break: 1` — T06 fails at its `observed_violations includes SECTION_SHAPE_MISMATCH` assertion; T01 and T05 also red (the live scanner stops firing), so the corrected test still binds to real mismatch detection.
  - Restored: `check t06-restored-green: 0` — 8 pass / 0 fail, identical file content (clean `git diff`).
  - Correction record (unchanged command, old/new semantics, reason): same command as planned (`scan-section-shape-alignment.test.ts` under bun, now `./`-prefixed); old fixture asserted `SECTION_SHAPE_MISMATCH` inside `expected_violations`, new asserts `expected_violations: []` + `FIXTURE_EXPECTATION_MISMATCH` in `report.violations`; reason: `scanFixtures` records observed findings in `fixture_results` and only expectation divergence becomes a violation.
- `akrogon verify` on repaired head: `verify leaf 19c6c70fde0b1a5e32538948e3ba974cedb223a2: green`.

## check.fix round 2 (after merge attempt 31e92691 red)

- Rebase: leaf rebased onto `048383df936e0e4031a137472ba9aef0713990dc` by the merge attempt; B's `check merge-b-range: 0` confirms all nine commits replayed unchanged. Prior base `cafcde718c…` / head `19c6c70fd…`; current base `048383df93…` / head `284b3c4f8f…`.
- Rejected merge run: `akrogon verify --attempt 31e92691-d133-458e-ae21-002e17b2f30e` (`bun run framework:verify`) on tested head `7f5ec51e60` tree `e442f05c32` — `check verify: 1`, receipt `04e581a3-c112-48bb-896f-a0862ff55e66`. Three reds: `analytics config contracts hold` (leaf-caused, F4) and two `storefront-evidence.test.ts` image-evidence cases (no leaf cause).
- F4 repair `284b3c4f8f`: removed eight table-row assertions in `assertLandingOfferImportWiring` (landing-offer-import-verify row, OIV-LAND-001, gateRow produced_by/target, two handoff-row ids, verify-offer-import.js citation). Kept: phase/route/checkpoint/ordering assertions, negative old-code assertions, `offer-import-verify` gate reference, `\`analytics-apply-verify\`` diagram row. `Test-Change:` trailer cites design 5a.
- Narrow repros: red-before `check f4-analytics-red-before: 1` (assertion at line 245), green-after `check f4-analytics-green-after: 0` (5 pass). Storefront: `check f4-storefront-repro: 0` (9 pass, 45s) — not reproduced in isolation; transient under merge-suite parallelism; leaf touches neither the test nor its measurement scripts.
- C4 re-sweep on this head: `check f4-c4-sweep-proper: 0` — only `contracts-verify.ts` import path and `contracts-verify.test.ts` T69 name.
- `akrogon verify` on head: `verify leaf 284b3c4f8f440ccb180636dd9ec00dd7215c1446: green`.

## check.fix round 3 (after solo merge attempt 3825801b red)

- Rebase: B's merge pass fetched `origin/main` `1ad01e58c08fd12d4262a66594b996fd457cf9c4` and resolved the landing blueprint conflict by deleting the whole retired section (main's new build-verify row went with it). Prior base `048383df93…` / head `284b3c4f8f…`; rejected tested head `2e6bbfe34b…`, tree `c023ce81c2…`. `check merge-solo-range: 0` — all prior commits replayed unchanged.
- Rejected run: `akrogon verify --attempt 3825801b-6639-4663-8333-be042fed35bf` (`bun run framework:verify`), receipt `8b5152b5-08e6-4961-a17c-6213aa0f9bb7`, `check verify: 1`. Analytics, image-evidence and scroll-0 tests all passed; the one new red was `blueprint-phase-split.test.ts (g)` at line 260, a test added on fetched main requiring the deleted landing handoff rows (F5).
- F5 repair `00dca692dc`: removed the two Phase Contracts row assertions; kept phase existence, skill/scope/route, three inputs, checkpoint, order and Phase Index row checks. `Test-Change:` trailer cites design 5a.
- Narrow repros: red-before `check f5-split-red-before: 1` (line 260), green-after `check f5-split-green-after: 0` (7 pass).
- Test-file sweep for other table assumptions: only `contracts-verify.test.ts` retains "Phase Contracts" hits (T69's absence assertions); `blueprint-phase-split` clean.
- `akrogon verify` on head: `verify leaf 00dca692dca56da8f29ea21f4153a04b1dab33a8: green`.

## Unverified criteria

None.

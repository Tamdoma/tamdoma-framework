# Implementation report: registered-rule-loading

Serial-solo run (plan waves W1 tests, W2 engine, one unit each). Base `5319be650`, head `9762505ff` after check.fix round 1 (prior reviewed head `124794a11`).

check.fix round 2 refresh (2026-10-18): branch rebased onto `origin/main`. Prior base `5319be6502399d03d1aa668cfd3b963a0cb1afb2`, prior head `9762505ff221e480faa72ff89aabb9a1c947df96` (the reviewed head). Handed-off base `00ea78f4ceb4bc77414484f39ff8230140d59485`, handed-off head `6da1e69a5c55d42f1c2947790b31af7b9cc5ddac`. Rebase applied the three leaf commits cleanly; no conflicts, no code changed, one commit per prior commit.

## Changes

- `6191f4086` — `.claude/hooks/tests/engine.test.ts`: replaced the two cases pinning the old folder-scan refusal (rogue file, duplicate id) with the criterion tests, committed red-first with the `Test-Change` trailer.
- `124794a11` — `.claude/hooks/infrastructure/enforcement/engine.ts`: `loadRules` iterates `RULE_PRIORITIES` and requires `rules/<id>.ts` per id; deleted `ALLOWED_RULE_IDS`, the `readdirSync` scan, the unregistered-id and duplicate-id throws, and the `?? 50` sort fallbacks. New throw shapes: `Registered rule file missing: <dir>/<id>.ts`, `Failed to load rule <id>.ts`, `Rule file <id>.ts exports different id '<exported>'`, `Rule file <id>.ts exports rule '<id>' without a run function`. `getRulePriority`, `listRules`, exports and `TAMDOMA_DEV_MODE` cache clearing unchanged.
- `9762505ff` (check.fix F1) — `.claude/hooks/tests/engine.test.ts`: each `FAILURE_VARIANTS` case now also runs `pretool-skill` e2e asserting exit 2 naming `checkpoint-gate.ts` on stderr; new `runPretoolSkill` helper pins `CLAUDE_PROJECT_DIR` per call so the e2e is hermetic under any bun file order (previously ambient — the one red in `fpc rpo engine` order).

Docs: none affected — `loadRules` is internal; no doc describes the folder scan.

## Commands and results

- Red-first run at plan head `6191f4086`: `bun test ./.claude/hooks/tests/engine.test.ts` → exit 1, 11 pass / 3 fail, the intended reds (stray file, missing-registered naming, e2e stderr name). Log: `implementation/check-criterion-tests-1792310272975-1172434.log`.
- Criterion proof on `124794a11`: `bun test ./.claude/hooks/tests/engine.test.ts` → exit 0, 14 pass. Log: `check-criterion-tests-1792310307131-1213412.log` and isolate run `check-engine-isolate-1792310415230-1313266.log`.
- Deliberate break (C5): restored a `readdirSync`-driven loop in a scratch edit → exit 1, C1 test `a stray .ts file is never loaded` red plus the order and missing-file assertions; reverted. Log: `check-deliberate-break-1792310310262-1217086.log`.
- Criterion-4 command `bun test ./.claude/hooks/tests/engine.test.ts ./.claude/hooks/tests/rule-pipeline-order.test.ts ./.claude/hooks/tests/failure-path-close.test.ts` → exit 1, 23 pass / 9 fail on head `124794a11` (`check-criterion-tests-1792310354953-1264115.log`, retry `check-criterion-tests-retry-1792310372241-1280038.log`, same 9).
- Same 3-file command replayed at base `5319be650` → exit 1, identical 9 failures (`check-threefile-base-1792310364134-1271812.log`), and a `rule-pipeline-order`+`failure-path-close` two-file run at base already shows the 7 `fpc` reds — the leaf's files are unreachable from the defect. Known-red judgment: causal fit agreed, every red name fails on base at the same assertion; the leaf adds zero failures. Re-run on `9762505ff`: exit 1, 23 pass / same 9 fail (`check-threefile-literal-1792310954794-2014089.log`). Under `--isolate` (the runner `hooks:selftest` uses) all three files pass on the committed head: `check-criterion-tests-1792310906323-1926206.log` (32/32). This is the shared-process file-order quirk already in LESSONS (2026-09-26).
- `akrogon verify` on committed head `9762505ff` → `verify cheap: 0`, `verify leaf: green` (log `check-cheap-1792310996857-2020015.log`).
- `bun run hooks:verify` on head → exit 0, kept log `check-hooks-verify-1792310952313-1927980.log` (includes `hooks:selftest`: 4240 tests, 285 files, 0 fail, ~64s wall).
- F1 deliberate break: `Failed to load rule:` message with the filename stripped turns the new load-error e2e case red (stderr loses `checkpoint-gate.ts`); reverted.

## Proof map

- C1 stray never runs: `a stray .ts file is never loaded` — green on head.
- C2 fail closed: `registered rule file is missing`, three failure variants each proven at `loadRules` and at the `pretool-skill` exit-2 boundary naming the file, plus the missing-file e2e — green on `9762505ff` (32/32 isolated, `check-criterion-tests-1792310906323`).
- C3 shipped membership: `every shipped rules file is a registered rule` + planted-copy check — green on head.
- C4 suites: `bun run hooks:verify` exit 0; the literal combined `bun test` line is red at base identically (known-red, evidence above); each named file is green under the `--isolate` runner.
- C5 deliberate break: scan restore turns C1 red — observed.

## check.fix round 2 — F2 resolution — 2026-10-18

- The operator amended brief criterion 4 on 2026-10-18: the required command is now `bun test --isolate` over the same three files, matching the shipped runner (`hooks:selftest`, `.claude/hooks/AREA.md`); the shared-process run is documented as red at base from a sibling test-state leak outside this leaf. This resolves the prior human-only blocker by the requested route — the locked-decision amendment.
- `plan.md` C4 corrected to the amended command, with a dated Implementation-notes line and the executable check named.
- Proof on handed-off head `6da1e69a5` (after refresh): `bun test --isolate ./.claude/hooks/tests/engine.test.ts ./.claude/hooks/tests/rule-pipeline-order.test.ts ./.claude/hooks/tests/failure-path-close.test.ts` → exit 0, 32/32 (`check-criterion-tests-1792316110753-2289456.log`, <1s). `bun run hooks:verify` → exit 0 (`check-hooks-verify-1792316178355-2293201.log`, ~70s wall). `akrogon verify` → `verify cheap: 0`, `verify leaf 6da1e69a5: green` (`check-cheap-1792316210345-2377400.log`).

## Known limitations

None on the amended criterion-4 commands — both pass on the handed-off head. Historical note: the earlier shared-process three-file command's 9 reds were identical at base and head (a `rpo`+`fpc` two-file run at base already showed 7), pre-existing module-scope env/state leakage between `failure-path-close`/`rule-pipeline-order`, never this leaf; the operator's amendment adopted the isolate runner as the criterion command.

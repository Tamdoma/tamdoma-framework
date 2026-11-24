# Slot B review

- Phase `check.review`, 2026-11-22
- Base `79ddb36cf274e794dc52a7617dc735103143c688`
- Reviewed head `a41e1cb18feecd686669e3a4c98405633711fc37`
- Verdict `fix`

## Findings

### F1 — Check 16's positive-case test passes when the checker crashes

The test for criterion 1 at `.claude/skills/dev-build-astro/test/composition-page-map.test.ts:1153` checks that the block contains no fixture slug. The CLI prints the Check 16 heading before invoking the checker (`verify-astro-architecture.js:1447`), so the heading and a crash are enough for the test to pass. A targeted diagnostic threw during Check 16 for the positive fixture and the existing test still passed. The failure test uses a separate project and cannot cover this case. Require a completed Check 16 pass for the four positive forms and show that an interrupted run fails the assertion. [Diagnostic log](implementation/check-review-b-pass-on-crash-trace-1795355552163-2917171.log)

### F2 — Bun can select cached TypeScript ahead of the installed site copy

The registered `architecture-compliance` gate runs `verify-astro-architecture.js` using the runner's `process.execPath` (`.claude/hooks/infrastructure/verification-gates.ts:790`). The lifecycle hook runs in Bun (`.claude/settings.json:205`), so Bun's default resolver reaches the new helper. Apollo House's nested landing page and corporate-site's `website` both have a site TypeScript install and no root `node_modules`. Temporary copies of their root manifests, locks and dependency layout, using their real site TypeScript installs, reproduced the mismatch at `typescript-resolve.js:6`. Node selected the installed site copy. Bun 1.4.5 selected cached TypeScript 5.9.3 from outside the project in both cases.

The site-only layout in D2 therefore bypasses the site dependency. In a minimal root without a TypeScript pin, the same Bun command selected cached 7.0.2, which lacks `createSourceFile`, and the architecture CLI crashed at `ts.ScriptTarget.Latest` in Check 16. Preserve the locked framework-first and site-second resolution with proof using Bun, a site TypeScript install and no root TypeScript. The chart's readiness proof only established Node resolution in Buffalo's root, where TypeScript is installed. [Consumer layouts](implementation/check-review-b-consumer-layouts-1795355764627-3306680.log) [Parser selection](implementation/check-review-b-typescript-runtime-1795355575248-3033589.log) [CLI crash](implementation/check-review-b-consumer-architecture-1795355647464-3188502.log)

## Verification

- Criterion 1 planned commands ran and passed on the implementation tree. The pre-fix log names all four missing imports, and the negative case exercises the type-only, absent-import and deduplicated missing-file outcomes. F1 blocks the positive proof. [Pre-fix positive forms](implementation/check-c1-pass-forms-1795355171221-2485761.log) [Positive forms](implementation/check-c1-pass-forms-1795355286674-2526319.log) [Negative forms](implementation/check-c1-fail-forms-1795355289442-2528135.log)
- Criterion 2 passed. The pre-fix CLI skipped Checks 16 and 17. The current test checks both failures name the path and that an omitted argument still skips Check 16. [Pre-fix missing path](implementation/check-c2-missing-maps-1795355176317-2487488.log) [Missing path](implementation/check-c2-missing-maps-1795355289835-2528411.log)
- Criterion 3 passed from the framework root. I reran the planned architecture bundle on the committed head to confirm the latest resolver test was included. The bundle exited 0 with 28 composition-page-map cases. The planned resolver-order test passed with both copies installed. Reversing the two lookup paths selected the site copy under both runtimes. F2 concerns the site-only path. [Current bundle](implementation/check-review-b-arch-selftests-1795355509032-2861586.log) [Resolver-order test](implementation/check-c3-resolve-order-1795355300085-2530286.log)
- The implementation report records a green `akrogon verify` for the reviewed head. The configured `cheap` check has an exit-0 timing entry and kept log. The planned commands and runner configuration are intact, with no proof-command correction. [Configured check](implementation/check-cheap-1795355370410-2537005.log)
- The post-build gate checklist and CLI header match the intended composition and overflow behavior. The diff has no changed area index. Readiness lists zero grants, and the recorded runs used local fixtures and read-only source inspection.

## Test-Change trailers

Both trailers name the sole changed path matched by `src/test-files.ts`, `.claude/skills/dev-build-astro/test/composition-page-map.test.ts`.

- `6553fa7d28` cites criteria 1–3 for the added import, path and resolver cases. The source matches the brief and [issue #813](https://github.com/Tamdoma/tamdoma-framework/issues/813). F1 identifies a proof gap in the positive case.
- `a41e1cb18f` cites real output showing that the test's `ROOT` is `.claude/skills` and the selected copy is in the framework's root `node_modules`. The old assertion rejected that correct result. The new assertion still rejects resolving the fixture's site copy when the framework copy is present. [Cited red resolver test](implementation/check-c3-resolve-order-1795355290009-2528579.log)

## 2026-11-22 check.repair

Reviewed both initial seat records for `a41e1cb18feecd686669e3a4c98405633711fc37`. Slot A recorded no fixes. Both slot B findings fall under the handoff exceptions.

### Handed to A

- F1 — Test-expectation correction for criterion 1. Use the existing `c1-pass-forms` Bun test and CLI fixture to require a completed Check 16 pass. Show that the previously green interrupted run now fails, then rerun the unmodified scenario. [Interrupted run](implementation/check-review-b-pass-on-crash-trace-1795355552163-2917171.log)
- F2 — Locked resolver decision in `brief.md:5` and `design.md:15`. The mandated `require.resolve('typescript', { paths: [__dirname, projectPath] })` under the gate's Bun runtime can auto-resolve from its cache before reaching the installed site copy. Revise the locked lookup mechanism while preserving framework-first, site-second behavior. Prove both outcomes with Bun, including a site-only install and no framework TypeScript. [Consumer reproduction](implementation/check-review-b-consumer-layouts-1795355764627-3306680.log)

## 2026-11-22 check.review after slot A repair

- Base `79ddb36cf274e794dc52a7617dc735103143c688`
- Prior reviewed head `a41e1cb18feecd686669e3a4c98405633711fc37`
- Reviewed repair head `f1184098bcf2cf7b31c18ea9c8988cd3794747d1`
- Verdict `fix`

F1 is resolved. The positive test requires a Check 16 pass. A deliberate crash failed its verdict assertion, and the ordinary CLI test passed. [Crash proof](implementation/check-f1-crash-red-1795355987753-3712034.log) [Positive proof](implementation/check-c1-pass-forms-1795356035203-3761888.log)

F2 is resolved in the runtime. The old helper selected cached TypeScript in A's spawned Bun test. The repaired helper passed the framework-first, site-only and missing-install cases. I repeated the site-only probe with the two affected consumer layouts and both selected and loaded their installed site parser. [Old resolver](implementation/check-f2-fallback-red-1795356017951-3740688.log) [Repaired resolver](implementation/check-f2-fallback-green-1795356031689-3756742.log) [Consumer recheck](implementation/check-recheck-b-consumer-layouts-1795356204487-3960121.log)

The planned architecture suite passed on the repaired head, including 29 composition page map cases. The exact head has green leaf verify receipt `0cf1d287-1cbb-4a71-a6d6-60432cc83b9a`. The repair changed no runner config or area index. The gate checklist still describes the behavior. [Architecture suite](implementation/check-c3-arch-selftests-1795356118713-3838377.log) [Configured check](implementation/check-cheap-1795356096628-3784266.log)

The repair's `Test-Change:` trailer on `10b3bf9d8c` names `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` and cites the criterion 1 crash and F2 runtime reproduction. Both sources support the test changes. `f1184098bc` changes only the helper.

### Operator actions

F3 — The operator must approve replacing the exact lookup in `brief.md:5` and the binding decision in `design.md:15` with the ancestor walk in `f1184098bc`, preserving framework-first and site-second order. Record the approval as a revised binding decision before merge. As slot B I compared both leaf artifacts, the repair diff and the local Bun reproduction. Both binding artifacts still require `require.resolve('typescript', { paths: [__dirname, projectPath] })`. Slot A's plan note records the change, but the check.fix rule requires an operator decision when a repair replaces a locked mechanism. The present head implements the new mechanism while the leaf still authorizes the old one.

## 2026-11-22 check.repair after re-review

F3 is the only open item on `f1184098bcf2cf7b31c18ea9c8988cd3794747d1`. Slot B checked the worktree and both binding artifacts. The verified resolver uses the ancestor walk, and the brief and design still specify the original call. The record contains no operator approval for the replacement. The operator action above gates merge.

## 2026-11-22 check.repair after red merge

- Merge run `39f0a1ef-7ed7-449c-80fc-558ae161e60d`, rejected head `3a21fb6b5f57e82eb9915f9601307646ad85ef14`, receipt base `692d640b1b4c399f4d5025f0cae4dbe7dea51fad`. The exit state supplied no refusal or base verdict.
- `bun run framework:verify` exited 137 in its cheap stage. The log ends the `test:satellite-fixture-network` lane with `Signaled: SIGKILL`. The command runs under a 75-second watchdog, and the receipt has no failed test title. The log does not identify the signal sender. [Land verify log](implementation/check-verify-1795367489148-1557841.log)
- With HEAD still at the rejected SHA, the narrow rerun `akrogon run-check --name merge-red-satellite-only -- bun run test:satellite-fixture-network` exited 0 in 60.177 seconds with the same watchdog. Both fixture runs completed and all 353 compared files matched. [Isolated rerun](implementation/check-merge-red-satellite-only-1795367720361-2098403.log)
- The five patches match their previously reviewed versions in range-diff. The leaf changes Astro composition code and its test only. The satellite runner uses the satellite renderer and recorded build inputs, and inspection found no path through the changed Astro checks. The isolated pass and absence of a trace to a main defect make this merge result inconsistent under the red-exit rule.
- F3 is closed by the operator's resolver approval recorded in `design.md` and reflected in `brief.md`. Return `3a21fb6b5f57e82eb9915f9601307646ad85ef14` to merge for land verification.

## 2026-11-22 check.repair after second red merge

Merge run `b24f3365-529a-45eb-8cdb-ba2b0bb32ecc` used rejected head `3a21fb6b5f57e82eb9915f9601307646ad85ef14` and receipt base `692d640b1b4c399f4d5025f0cae4dbe7dea51fad`. The exit state supplied no refusal or base verdict. This run passed the cheap stage and failed `bun run framework:verify` in core with six failures. The previous red ended with SIGKILL in the cheap stage. [Rejected merge log](implementation/check-verify-1795369701112-365796.log)

- F4 — Fixed the leaf-caused Lighthouse cache-reuse regression in `420aad9dd412bb84ed37cb1b88e8456672349431`. Lighthouse imports the resolver for page-map lookup. Its existing cache-reuse test mirrors that module and failed on the rejected head because the leaf's top-level `require('./scan-helpers.js')` tried to load a parser-side dependency. The repair moves both parser-side imports into `pageImports`, their only consumer. The existing test supplies the failing reproduction without a new assertion or fixture change. The same test passed in the focused rerun on the repair commit. The planned `bun run test:sb-arch-selftests` also passed, including all 29 composition-page-map cases. [Fail-before merge log](implementation/check-verify-1795369701112-365796.log) [Focused and architecture rerun](implementation/check-merge-red-lighthouse-repair-1795371752859-3203693.log)
- Main red — Checkout receipt `b82ae8c8-4c9f-46b9-856a-5342fa673e69` on `a17c7e8269094bc4eb5b4bc65db38e470828f4ef` records four matching failures from the same `bun run framework:verify`: satellite capture with a missing recording hit its 15-second limit, the history-free satellite consumer hit its 300-second limit, the effort guard with nonzero stub exits timed out in its driver, and the effort receipt export timed out in its driver. Their failing tests and drivers are outside the four files in the rejected leaf diff. A separate checkout receipt `da1136bc-ce93-4b01-a0d2-78e067237da0` on that same main SHA also records the effort receipt export failure. Later land receipt `bbb2990b-b423-4aed-b578-e654ead11cfe` on base `8329b7b2daf3413e91c9735d261da86992b1ca29` still records the history-free consumer and nonzero-stub effort guard failures. Main advanced again to `89f8eb7d5f9d8984545425ed45d5b048daf37918` with cleanup changes. There is no green checkout receipt for that SHA at this pass, and no cover on the rejected run.
- The remaining `test:variant-review` script failed in its `playback-corrupt` case when Blepsis rejected a viewport command with an already-running browser. Checkout receipt `71d8b7f4-a5db-487e-b2c0-014427174726` previously recorded the same browser diagnostic in other cases of that script. The leaf's changes have no path into this browser test. [Rejected merge log](implementation/check-verify-1795369701112-365796.log)

The leaf regression is repaired and verified. Stop on the uncovered main failures, led by the nonzero-stub effort guard and history-free satellite consumer.

## 2026-11-22 check.review after recovery

- Rejected merge head `3a21fb6b5f57e82eb9915f9601307646ad85ef14` on `692d640b1b4c399f4d5025f0cae4dbe7dea51fad`.
- Reviewed head `f71e77aeb8943943693c6b755a4e565698646337` on `b9c7bef498deb85a31b466c386bd13a986a584ae`.
- Verdict `ready`.

The range-diff from the rejected base and head to the rebased branch shows five identical leaf patches and the one Lighthouse repair. A second comparison from pre-refresh `420aad9dd4` shows the repair patch is unchanged by rebase. The report's `79ddb36c` is the original implementation base. The actual pre-refresh merge-base is `692d640b1b`. The repair modifies only the shared resolver and adds no test changes. The three earlier `Test-Change:` trailers carry over unchanged. The post-build gate still describes the Lighthouse page-map behavior.

F4 is resolved. The rejected merge ran the unchanged `test:lighthouse-floor` package script and recorded exit 1 for its cache-reuse case with `Cannot find module './scan-helpers.js'` in the mirrored resolver. The repaired commit loads frontmatter helpers inside `pageImports`. The same script passed on the rebased head with 25 tests, including that exact case. The composition page-map suite passed all 29 cases on the rebased head. Leaf verify receipt `9064fd85-b7be-461c-87a7-101349a9fa9f` for the exact head is green. The first waiting reproduction attempt has no child start or capture pair in the record. The completed rerun has both a start and an exit-0 entry. [Rejected test](implementation/check-verify-1795369701112-365796.log) [Lighthouse rerun](implementation/check-merge-red-lighthouse-repro-1795375633675-2497246.log) [Composition tests](implementation/check-composition-page-map-full-1795375656132-4048568.log) [Configured leaf check](implementation/check-cheap-1795375692627-4066516.log)

Main commit `89f8eb7d5f9d8984545425ed45d5b048daf37918`, an ancestor of the new base, has a whole-green merge-scope receipt `8c7c8a77-bb15-4867-ada8-556169d358a8`. Its log shows all four previously failing satellite and effort checks passing, so the prior main-red stop no longer blocks this review. F3 remains closed by the recorded operator approval. [Green main receipt](../../../verify-runs.jsonl)

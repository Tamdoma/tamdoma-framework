# Slot B review

Base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50` (`origin/main`).
Reviewed head `388eb0ba201f4c520145026398c684423809d247`.
Verdict **fix**.

## Findings

- **F1 Fix.** The [reference index's Hooks entry](../../../../docs/reference-index.md) directs maintainers to `.claude/hooks/AREA.md:7`, which promises the full hook test suite from `bun run hooks:selftest`. Maintainers following that command to check handoff-schema, blueprint-resolution or verify wiring now skip the three files removed under C1 and can get a green selftest while a moved check fails. The live C3 log has one file header for each of the three, all under `test:wiring-checks`, and zero under `hooks:selftest`. Update the Hooks command guide to describe the narrower selftest and identify `hooks:verify` as including the moved checks. The index still points to the right area. The shared handoff-fixture entry in `.claude/docs/validation.md` refers to `validate-handoff-fixtures.test.ts`, which still runs in selftest.
- **F2 Nit.** The C1 command shown in `plan.md:32` omits `akrogon guard own-modules`, which the printed check adds between setup and the same `bun run framework:verify:cheap` invocation. The implementation report calls the command verbatim and gives the C3 alias duration (3.29 s) in the C1 row. The cited C1 log shows 13.18 s for the alias, and the 42.060 s overall timing matches the ledger. The configured verify receipt independently proves the same cases on the reviewed head, and the C2 plant proves the same cheap runner still rejects the deliberate break, so the record discrepancies do not block. An omitted configured check, changed test selection or missing deliberate-break evidence would make this a Fix.

## Verification

All evidence below was read with `akrogon log` and matched to the framework timing ledger. The worktree was clean. The final test edit was committed before every implementation proof. No test runner configuration or proof case was disabled. All changes were within the owned code paths.

- **C1.** `check cheap: 0 implementation/check-cheap-1795287418226-4144302.log`. Each of the three file headers appears once, under `test:wiring-checks` (343 pass, 0 fail). Wiring, alias uniqueness and file uniqueness pass. The `akrogon verify` ledger receipt `5b731ba7-972a-4c26-9a92-a499ca0eb2f2` records this exact head with setup and configured cheap both green. `check cheap: 0 implementation/check-cheap-1795287650258-385937.log` confirms the same files and cases.
- **C2.** `check cheap-unwired-plant: 1 implementation/check-cheap-unwired-plant-1795287458446-124027.log` names `.claude/wiring-plant/plant.test.ts` in the `unwired` list. `check cheap-unwired-removed: 0 implementation/check-cheap-unwired-removed-1795287488635-238989.log` passes. The plant is absent from the tracked worktree.
- **C3.** `check hooks-verify: 0 implementation/check-hooks-verify-1795287617836-258312.log`. All three file headers appear once under `test:wiring-checks` (343 pass, 0 fail). Selftest completes without the three headers.
- Fail-first evidence in `implementation/check-planned-red-wiring-test-1795287228476-4048349.log` shows the missing alias expands to an empty list. The final version passes in every green proof. No grants or covered launches. The existing runs cover the reviewed head.

## Test-Change trailers

- `582d637240` — `Test-Change: .claude/hooks/tests/verify-aliases.test.ts new case beside the spine exclusion case for wiring-checks-cheap criteria 1 and 3 (test:wiring-checks expands to exactly verify-aliases/validate-handoff-schema/blueprint-resolution, is a direct member of framework:verify:cheap and hooks:verify:core, and hooks:selftest covers none of the three); no existing expectation changed`. Accepted. The diff adds the cited C1/C3 case and leaves earlier assertions intact.
- `388eb0ba20` — `Test-Change: .claude/hooks/tests/verify-aliases.test.ts criterion test expectation corrected to the sorted order expandScriptFiles returns; cited real output: the sorted expansion [blueprint-resolution, validate-handoff-schema, verify-aliases] vs the alias-arg order`. Accepted. The helper returns `[...files].sort()` and the committed expectation retains exactly the files named by C1 and C3. Green runs followed the correction.

## 2026-11-21 check.repair

- **F1 repaired in `0da96abc79`.** The Hooks guide said `hooks:selftest` ran “the full hook test suite.” It now names `test:wiring-checks` and `test:backlink-audit-spine` as exclusions and lists the three wiring checks under `hooks:verify`. Compared both command descriptions with `package.json`. The index and the linked source docs resolve.
- **F3 found and repaired in `f1fc319a79` and `164b5658eb`.** After the staged C2 plant was removed, `check cheap-unwired-removed: 1 implementation/check-cheap-unwired-removed-1795288024444-646091.log` showed a `blueprint-resolution.test.ts` test hook timing out at 5057.34 ms. The alias had lost the 30-second Bun limit these files received through `hooks:selftest`. That made a real `framework:verify:cheap` run red on C2's required green path. The repair retains the existing `--timeout=30000` under design Q5 and keeps the three files and both entry points.
  - With the regression case added and before the package change, `check wiring-timeout: 1 implementation/check-wiring-timeout-1795288087020-817277.log` reports the missing flag. On the repaired head, the same command passes in `check wiring-timeout: 0 implementation/check-wiring-timeout-1795288120894-850554.log`.

### Repaired head verification

Head `164b5658ebe8806c3c0011f43576658b8db9eec2`.

- **C2.** `check cheap-unwired-plant: 1 implementation/check-cheap-unwired-plant-1795288155079-851304.log` names `.claude/wiring-plant/plant.test.ts` in the `unwired` list. After cleanup, `check cheap-unwired-removed: 0 implementation/check-cheap-unwired-removed-1795288188581-886208.log` reports 344 wiring cases passing and none failing. The plant is absent on disk and in the index.
- **C3.** `check hooks-verify: 0 implementation/check-hooks-verify-1795288324878-924275.log` shows each of the three files once under `test:wiring-checks` and none under `hooks:selftest`. All 344 wiring cases pass.
- **C1.** `verify cheap: 0 implementation/check-cheap-1795288361599-1059245.log`. Each wiring file appears once. All 344 wiring cases pass, including alias uniqueness, file uniqueness and the timeout regression. `akrogon verify` records setup and cheap green on the repaired head in receipt `313c3cfc-478c-488d-b743-78086d2162a4`.

All blocking findings are repaired. F2 remains a nonblocking record discrepancy.

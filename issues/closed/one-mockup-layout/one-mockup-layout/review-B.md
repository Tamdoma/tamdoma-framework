# Slot B review

Phase `check.review`. Verdict **fix**.

Reviewed base `7556d9d9b87339faf32d317eaeb876aaab4a84d1` and head `bea1f5a1f124f0d5f068777372a79168fdbfb30f`.

## Fixes

- **F1. Canonical gate state paths lose the selection.** The coverage subroutine declares `state_path` as a handoff path, and the handoff schema requires consumers to resolve `/.spec/...` relative to the repo (`.claude/workflow/orchestrator/handoff-schema.md:182`). `coverage-core.ts:23–36` forwards the raw value and `active-set.ts:124–125` reads it as a native path. The real coverage CLI with `/.spec/workspaces/website/orchestrator/state.md` checked all three planned variants and exited 1. With the same state file named by native absolute path it checked only the selected variant and exited 0. This breaks design Q2 and plan D5/C2c. The green fixture uses a native absolute path. Repair the gate's path resolution and reproduce with the canonical handoff value. Evidence `implementation/check-review-b-gate-state-path-1795097016548-580153.log`.
- **F2. A recorded finalize handoff passes the prep check.** In `coverage-core.ts:85–90`, producer fields stand in for the referenced phase. The repo's one-design recording at `.claude/workflow/scripts/recordings/variant-count-proofs/cases/one-design/handoffs/finalizeRel.json` explicitly carries `phase: mockups-finalize`, `scope: finalize`, and all three producer fields. The committed mockup-video and mockup-bundle dispatch recordings also carry this shape. Pointing a coverage gate at the unmodified one-design finalize handoff in a local workspace fixture made the real CLI print `COVERAGE pass` and exit 0, the same as the prep control. Brief criterion 2 requires `MISSING_INPUT` naming mockups-prep for this gate input. The T3 finalize fixture omits `content_path`, so it misses the recorded shape. Plan D6's open limitation relies on a shape assumption the dispatch recordings contradict. Evidence `implementation/check-review-b-recorded-finalize-full-1795097108990-615747.log`.
- **F3. The coverage exit contract misdocuments the flat-layout halt.** The coverage library's `INDEX.md:38` says an absent plan halts with `MISSING_INPUT`; its exit table classifies HALT as 2. A legacy flat producer directory with no plan is the #733 input and the case in brief criterion 1. The coverage CLI now emits `MOCKUPS_FLAT_DIR` and exits 1 with no coverage summary, as D4 intentionally requires. An operator following the documented CLI contract will read that exit as a copy-coverage failure. Document the distinct flat-layout result in the library contract. Evidence is the flat case in `implementation/check-review-b-recorded-finalize-full-1795097108990-615747.log`.
- **F4. The general producer manifest still advertises coverage overrides.** `.claude/skills/design-create-mockup/SKILL.md:71–76` tells readers that producer `assignments_path` declares the planned active set and that producer `state_path` supplies its selection. A handoff writer following that manifest can still put the overrides on the producer, where the runner ignores them. T3's producer-only assignments case demonstrates the consequence: the runner halts with no declared active set even though the named plan exists. This conflicts with design Q2 and the new gate contract. Correct the general producer manifest's active-set descriptions while preserving the separate finalize route's legitimate assignments input.

## Verification

- The report uses the four planned isolated Bun commands at the reviewed head. Read their kept logs with `akrogon log`: active set 6/6, select 14/14, coverage 36/36, and Lens staging 2/2. The report's consumer run passed 152/152. No runner config, lockfile or test input changed after those runs. Read the red-first and condition-violation logs listed in the plan and confirmed the relevant cases failed.
- Configured `cheap` passed on the reviewed head. Receipt `bf5b0406-3f6b-421f-90e8-686885982b94` in `issues/verify-runs.jsonl` and log `implementation/check-cheap-1795096872722-486751.log`.
- The four blueprint artifact rows and both handoff examples use `mockups/[project]/`. Each blueprint's gate context names the prep handoff. The coverage CLI, active-set script and invoke-contract references exist. No `AREA.md` or index pointer changed. `git diff --check` passed.
- The variant-count runner already passes `prepRel` to coverage. Its assignments field is on the finalize handoff only, and the coverage CLI with the recorded prep handoff and the derived plan passed in the local probe. Plan D7 matches that input flow.
- Reviewed run-check timing entries and kept logs. No grant is declared and no paid or live operation was found. The review probes used disposable local fixture copies.

## Test changes

Both trailers in `origin/main..HEAD` are on `f6c9b3b77`. The other two test files are new under the path rule in `src/test-files.ts`.

- `Test-Change: .claude/hooks/tests/selection-fields.test.ts adds the case "writer: a flat-placed artifact with no plan halts naming mockups/<project>/ and leaves the selection unchanged" (brief criterion 1); no existing expectation changed; red on 7556d9d9b: check-red-select-mockup-1795096373100-45146.log`. Accepted. The added test reaches the existing CLI, covers the default and explicit operator source, and the cited red shows the CLI returned 0 on the flat case.
- `Test-Change: .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts moves the fixture state_path from the producer handoff to the gate handoff (design Q2: coverage reads state_path from the gate handoff) and adds four gate-input cases (brief criterion 2); no fixture expectation changed; red on 7556d9d9b: check-red-coverage-gate-1795096407225-65726.log`. Accepted. Q2 supports moving the fixture input and the cited red shows the selected-only fixture lost its selection. The added gate cases exercise the real runner library. F1 and F2 name the missing cases at the handoff boundary.

## 2026-11-19 check.repair

Reviewed head `bea1f5a1f124f0d5f068777372a79168fdbfb30f`. Repaired head `467fcd582b7467311aefdb20bfc8a6ad24253c88`. Slot A had no Fixes. All four Fixes from slot B were repaired.

- **F1** `2ce0fa456` adds the regression. `2dd48e027` resolves a declared gate state path with the existing handoff path resolver. The regression first observed both planned variants despite the saved selection, then observed the selected variant alone. Red `implementation/check-c2-coverage-1795097284017-704885.log`. Green `implementation/check-c2-coverage-1795097307218-726485.log`.
- **F2** `2aad4fe7d` adds the regression for the recorded finalize shape. `ffdff1fac` recognizes `phase: mockups-finalize` or `scope: finalize` in the existing prep check. The regression first got a report, then got `MISSING_INPUT` naming mockups-prep. Red `implementation/check-c2-coverage-1795097341698-742914.log`. Green `implementation/check-c2-coverage-1795097361541-754461.log`. The same suite passed the separate direct-handoff case.
- **F3** `f0f260556` corrects the coverage contract. Before, the algorithm said “An absent assignments file halts with `MISSING_INPUT`” and listed exit 1 only as FAIL. After, it names `MOCKUPS_FLAT_DIR` for the plan-less flat directory and specifies exit 1 with the required project path on stderr. This matches the CLI output recorded in the initial review.
- **F4** `467fcd582` removes general producer declarations that assigned the planned active set and selection to `assignments_path` and `state_path`. Both input declarations are on the coverage route. The finalize route still declares its own required `assignments_path` for assembling variants.

On the repaired head, the planned coverage command passed 38/38 (`implementation/check-c2-coverage-1795097410598-814388.log`). The planned select command, which also covers direct coverage, passed 14/14 (`implementation/check-c1-select-mockup-1795097411431-814387.log`). The active-set and Lens staging proofs retain their earlier green results because this repair did not change their code, test inputs, or commands. `git diff --check` passed. The repair used local fixtures.

`akrogon verify` passed on the repaired head. Leaf receipt `76fa00c4-29a6-41f4-a467-518eb8d5e279` and `implementation/check-cheap-1795097458679-821529.log` record the configured check's exit 0.


## 2026-11-19 merge verification

Attempt `428f8c15-467f-4a5a-8f2d-b9c33d600977`. Rebase target `9a0712d9a18653c4ce95730586a6f59b197cbe0a`. Tested head `d9f5d9b4e2a81a7ca4ceb9856f68ff84de4b8672`. The worktree was clean and all eleven leaf commits matched their pre-rebase patches in the range-diff.

Rejected receipt `e288ec8f-a1a5-4965-b6b4-6acb7c3b8a7d`. The configured wrapper was `akrogon verify --attempt 428f8c15-467f-4a5a-8f2d-b9c33d600977`. The failing command in the receipt was `bun run framework:verify`, exit 1. Kept output is `implementation/check-verify-1795104459518-4006723.log`.

- **F5** `hooks:selftest` reports stale `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entries for `design-create-mockup/build/page-builder:assignments_path`, `design-create-mockup/finalize/page-assembler:assignments_path`, and `design-create-mockup/finalize/variant-assembler:assignments_path`. F4 removed the owning skill's optional declaration and left each route's required declaration. The old conflict expectations now refer to conflicts eliminated by design Q2. Update the expectations that represent those three conflicts.
- **F6** `hooks:selftest` reports undeclared `coverage-core.ts:assignments_path` and `coverage-core.ts:state_path`. The test discovers owners by searching skill markdown for the shared library, then checks every read against each owner's top-level skill manifest. The same shared runner supports the direct producer and the gate, and the two keys belong to the `test-verify` coverage subroutine under design Q2. Correct the lint's attribution of those gate reads to their declared contract.
- **F7** `hooks:selftest` reports `unwired: [".claude/skills/_shared/scripts/active-set-layout.test.ts"]`. The leaf added the criterion 1 test and ran it in isolation. `framework:verify` has no step that reaches the file. Wire it into the existing verify graph so merge runs that proof.

All three failures reproduced on the rejected head using the narrow command below. The command exited 1 with three failed tests. Evidence `implementation/check-merge-mockup-contracts-1795104557136-233956.log`.

```sh
akrogon run-check --name merge-mockup-contracts -- env AKROGON_BASE=9a0712d9a18653c4ce95730586a6f59b197cbe0a bun test --timeout=30000 --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/verify-aliases.test.ts -t 'live subroutine manifests carry no unlisted required-vs-optional conflicts|live runner scripts carry no unlisted undeclared input reads|framework:verify closure preserves fast steps'
```

The full run also recorded a 5,000 ms timeout in the `test:technical-page-inventory` bundle byte-identity case. The leaf does not change that test, its CLI, or its runner config. The identical test passed in 1.49 s in isolation on the rejected head using the command below. Evidence `implementation/check-merge-mockup-seo-timeout-1795104558824-234138.log`. The full merge receipt remains red from the three reproduced failures.

```sh
akrogon run-check --name merge-mockup-seo-timeout -- bun test --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts -t 'each committed bundle emits the contracted findings and is byte-identical on rerun'
```

## 2026-11-19 check.review after check.fix

Verdict **ready**. Reviewed base `9a0712d9a18653c4ce95730586a6f59b197cbe0a`, rejected head `d9f5d9b4e2a81a7ca4ceb9856f68ff84de4b8672`, and repaired head `5130caafefc7c577ceb90e5943467c3b278d4a3b`. The base stayed at the merge attempt's rebase target. Comparing both ranges from that base shows eleven matching patches and two added repair commits, `7484ea9ba` and `5130caafe`.

- **F5** The three route-specific `assignments_path` declarations remain required. The producer's optional declaration is gone, so the removed conflict entries in `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` are stale.
- **F6** The repair uses two file-and-key exceptions in the existing runner lint list. Both inputs are declared in the test-verify skill and coverage subroutine, and `coverage-core.ts` reads them only for a gate handoff. The lint still attributes shared-library reads to each skill that names the library. The exceptions cover these two diagnosed false positives and leave the matcher and other entries intact. The coverage proofs exercise the gate and producer paths.
- **F7** `framework:verify:rest-c` reaches `validators:verify-mockup-coverage-fixtures`. The alias now runs both test files with `--isolate`. Its kept rerun on the reviewed commit shows all 44 cases, including the six active-set cases.

`implementation/report.md` carries the rejected `bun run framework:verify` invocation, its failing log, base and heads, and the narrow replay with its arguments. Read the rejected replay log `check-fix-repro-mockup-contracts-1795104627774-253645.log` and the repair replay `check-fix-rerun-mockup-contracts-1795104725609-372734.log`. The red replay failed the three reported tests. The first green replay and alias check preceded the commits by a few seconds, so I confirmed them against the clean committed head. The same narrow replay passed 3/3 in `implementation/check-recheck-mockup-contracts-1795104876971-522947.log`. The package alias passed 44/44 in `implementation/check-recheck-mockup-coverage-validator-1795104876632-522946.log`. The SEO timeout was green in isolation on the rejected head and remains in the next full merge run.

The four commands from the plan passed on the repaired head (6 active-set, 14 select, 38 coverage, 2 Lens). Checked their kept logs and the `cheap` receipt `560461ba-fb21-4fad-a12f-764bafd077c9`, which records exit 0. The expanded merge alias keeps the planned cases and runner flags. No criterion proof command changed. Read the input-manifest guide and coverage contract. The repair changes no documented runtime behavior or index pointers. `git diff --check` passed.

The only new `Test-Change:` trailer is on `7484ea9ba` for `.claude/hooks/tests/validate-handoff-schema.test.ts`. Its cited merge log shows all three stale conflicts and both false undeclared-read diagnostics. The current manifests and branch in coverage-core substantiate both changes. The package script change is outside the test-file path rule.

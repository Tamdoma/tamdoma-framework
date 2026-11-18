# Review B: catalog-columns

Date: 2026-11-18. Slot B, initial `check.review`.

Base: `1e182f02d26193f653485106a29599e809a1c9fb`.
Reviewed head: `95ec11b6235bb78ae339a851dc2960a75e8330ee`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and contract review

Read the brief, design, plan, implementation report, readiness record, standing design and lifecycle references before judging the implementation. Reviewed the complete changed-file set against the three criteria. No source edits or commits made during review.

Opened `docs/reference-index.md`, the skills and workflow area entry points, `skill-shape-contract.md`, the shared catalog contract, the creation templates and whole-skill producer, and the updater and spec examples. The documentation change removes the optional catalog columns consistently. Every named producer stops advertising or emitting their fields. No AREA.md changed. Catalog parsing still finds `id` by header name in `scan-skill-shape.ts`; no runtime reader adjustment is needed.

Compared every base catalog with its current table after removing only the named column positions. All 47 tables, including unchanged tables and the template, retain every remaining header, separator, data cell and row order across 528 data rows. This is stronger than the planned ID-set comparison and also covers the combined-column and outputs-only variants. Only Markdown and the named YAML producer changed. Recordings, runtime code, tests, fixtures, runner settings and package configuration did not change.

The additional backlink Output sentence preserves the literal result-type and artifact references required by the existing `assert_skill_registration` integration. Read the check and its red/green evidence: removing the old output cell made the real configured suite fail, and moving those references to the skill Output section restores the same contract without restoring a catalog column or changing an expectation.

## Verification evidence

Read cited logs through `akrogon log` and checked the final runs against `issues/timings.jsonl`.

- C1: `check c1-grep: 0 implementation/check-c1-grep-1795018857839-3335844.log`, empty output. The criterion's exact absence proof passes after the final content change. Reviewer search also found no remaining matches outside JSONL.
- C2: `check c2-idcompare: 0 implementation/check-c2-idcompare-1795018861937-3336860.log`, empty diff. `check c2-scan: 0 implementation/check-c2-scan-1795018862206-3337364.log`, summary `compliant=98 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`. Read the planning deliberate-break logs: removing `verify/component-coverage` makes the comparison red, and dropping the ID column produces 19 shape findings.
- C3: reviewed the lesson diff and history. Exactly the named active lesson is removed and its Applied line is appended. The referenced pre-amend commit `638992444c` exists and records the lesson retirement, as explained in the report. Every catalog and producer has lost the duplicated fields, so the retired drift mechanism has no remaining catalog path.
- Additional preservation proof: `check b-catalog-preservation: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/catalog-columns/catalog-columns/implementation/check-b-catalog-preservation-1795018997364-3368640.log`. Read back the log. It confirms all 47 tables and 528 data rows preserve retained content and order.
- Configured checks: implementation's final `akrogon verify` receipt `71891146-bd83-4388-859b-b14d0a8b528b` records the reviewed head, the planned base, isolated setup and the unchanged `bun run framework:verify:cheap` command. Its status is 0. `check cheap: 0 implementation/check-cheap-1795018886401-3337655.log` is also recorded as exit 0 in timings. No configured check remains red or blocked. No rerun of the full suite was needed.
- Backlink repair: `check kits-check: 1 implementation/check-kits-check-1795018839598-3328657.log` names the missing `ToxicLinkRow[]` registration. `check kits-check: 0 implementation/check-kits-check-1795018847018-3329870.log` verifies the repaired registration, and `check crlf-check: 0 implementation/check-crlf-check-1795018854566-3329952.log` reports 23 passing tests. The final configured verification also includes these consumers.

The planned criterion proofs were rerun after the final content change. No new or changed test, helper, fixture or proof expectation requires newer evidence. No proof-command correction changes the tested outcome or scope. The earlier head-red verification was caused by the removed registration strings and is resolved by the final green receipt, not treated as known-red coverage.

## Test-Change trailers

Listed commit bodies in `1e182f02d26193f653485106a29599e809a1c9fb..HEAD`: **no `Test-Change:` trailers**. Compared changed paths with `src/test-files.ts`: no existing file matches its test-file rule, so none is required. No test assertion, fixture, recording, configured runner or planned test was removed, filtered or disabled.

## Grants and disposition

`grants[]` is empty. No paid or covered live operation was launched. The reviewer preservation proof was local and completed normally, with its kept log and matching timing entries. No grant count or cleanup obligation applies. No reusable Nit remains to record as a lesson.

Ready for merge, subject to the command's aggregate initial-review result.

## Merge handoff, 2026-11-18

Attempt: `ac384e5f-b0d4-4f48-9042-e0c0959bdc45`.
Rebase target / current base: `e5f8edf389f225d0588e51449fb39f9e35b9945c`.
Prior reviewed base/head: `1e182f02d26193f653485106a29599e809a1c9fb` / `95ec11b6235bb78ae339a851dc2960a75e8330ee`.
Applied and tested top: `595c677e207bda6d55dc32867e54c62c0dbc1f39`.

The command already applied the rebase. Working tree is clean. Ran `git range-diff 1e182f02d26193f653485106a29599e809a1c9fb..95ec11b6235bb78ae339a851dc2960a75e8330ee e5f8edf389f225d0588e51449fb39f9e35b9945c..595c677e207bda6d55dc32867e54c62c0dbc1f39`: all four commits are equivalent (`=`). No fetch, rebase, source edit or commit performed in this pass.

### Red verification and cause

The command's merge verification run `d5a95c31-827e-4013-8b63-2dd10591e158` ran the configured merge command **`bun run framework:verify`**, without extra arguments, on the tested top above. Its receipt is `/home/ivan/.akrogon/verify-passes/d5a95c31-827e-4013-8b63-2dd10591e158/record.yaml`. Read its kept output with `akrogon log`: `implementation/check-verify-1795023381222-923525.log`. The runner reached its own summary and exited 1. The log identifies two failing units:

1. **F1, analytics contract expectation:** `hooks:selftest`, exactly `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`. Test `analytics config contracts hold` fails in `assertOfferImportWiringDocs`, `.claude/hooks/tests/analytics-config-contracts.test.ts:351`: `SKILL.md preflight row must gain import_path`, expected true, received false. The next two assertions at lines 352–353 similarly require `plan_backup_path` and `tracking_path` in SKILL.md. Their only base occurrences were the catalog output cells removed by this leaf. Brief criterion 1 and binding design require removing those cells, while the actual outputs remain declared and produced in the owning offer-import subroutines. The same test already checks `import_path`, `plan_backup_path`, and `tracking_path` in those procedures before reaching the obsolete SKILL.md assertions. This is caused by the leaf diff and requires A's judgment on correcting the existing expectations, which merge B cannot change. Narrow reproducing command for A: `bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts`, through `akrogon run-check` after the prescribed setup. Review the three assertions together against brief criterion 1 and preserve the existing procedural-output checks.
2. **F2, browser-session error:** `test:playback-probe`, exactly `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`. Test `autoplay rejection records the reason instead of passing the toggle proof` fails with `browser_already_running` from `page-measure.mjs:983` during `waitForState`; the diagnostic reports mode unknown, one page, port 39773. Summary: 6 pass, 1 fail. No browser implementation, test or fixture changed in this leaf, so this error has no demonstrated causal connection to the catalog edits. Do not close unrelated browsers. Its disposition remains unresolved and must be recorded with the repair's verification results.

The root merge command exits red because F1 is attributable to this leaf. It cannot receive known-red coverage, and repeating the full suite before A resolves that expectation would not clear the merge. No retry or known-red agreement is claimed for F2. The initial cheap verification did not include this full hooks assertion; its earlier green receipt therefore does not establish a green merge result.

### Handed to A

- F1: existing test expectation correction, an explicit merge/check-repair exception. Reproduce on rejected head `595c677e207bda6d55dc32867e54c62c0dbc1f39`, correct the catalog-specific expectations using brief criterion 1 as the source, and retain the subroutine contract checks. Record the rejected base/head, exact reproducer, red output, repair and fresh green proof in `implementation/report.md`.
- F2: resolve the browser test's verification status under the lifecycle retry rule. The existing red run is evidence only, not a base-red judgment or a passing check.

No permitted mechanical repair remains for B. No covered live or paid operation launched. Merge is not complete and nothing was pushed by this seat. Requested disposition: `check.fix` for A under this attempt.

## Repair re-check, 2026-11-18

Verdict: **ready**. F1 resolved. F2 cleared by a green retry and recorded as inconsistent. No new Fixes, Nits or operator actions.

Base: `e5f8edf389f225d0588e51449fb39f9e35b9945c`.
Prior reviewed/rejected merge head: `595c677e207bda6d55dc32867e54c62c0dbc1f39`.
Reviewed repair head: `ec806a1ad7cf3f384ffe4c2a16e9847ad60d69a3`.

Re-read the skill references, brief, design, plan and updated report. Reviewed only the repair relative to the rejected merge head. Computed the refreshed range comparison myself: `git range-diff e5f8edf389f225d0588e51449fb39f9e35b9945c..595c677e207bda6d55dc32867e54c62c0dbc1f39 e5f8edf389f225d0588e51449fb39f9e35b9945c..ec806a1ad7cf3f384ffe4c2a16e9847ad60d69a3`. Its four existing commits are unchanged and only the repair commit is added. Evidence, read back with `akrogon log`: `check b-repair-range-diff: 0 implementation/check-b-repair-range-diff-1795023702805-1574149.log`.

The complete repair deletes the three catalog-output assertions and their unused SKILL.md read from `analytics-config-contracts.test.ts`. Brief criterion 1 directly contradicts the old expectation that those deleted cells remain. The same function still checks each output reference in its owning subroutine and checks the serializer, prepare step, tracker command and blueprint wiring. Deleting this batch therefore removes obsolete duplication without deleting the underlying procedural contract checks. No test case, runner configuration or planned proof was skipped or disabled. Re-opened the reference index and skill shape contract. No documented behavior changed in this repair and no AREA.md changed.

### Findings and evidence

- **F1 resolved:** the report identifies the rejected merge command `bun run framework:verify`, rejected base/head and failing output, then records the narrow reproducer `bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts`. Read both logs: `check f1-repro: 1 implementation/check-f1-repro-1795023540945-1380088.log` reproduces the obsolete `import_path` expectation on the rejected head, and `check f1-fixed: 0 implementation/check-f1-fixed-1795023589225-1438688.log` reports all five tests passing after the repair. No subsequent test/helper/fixture change invalidates that green run. This is an expectation correction, not a changed proof command or product repair.
- **F2 cleared as inconsistent:** read `check f2-retry: 0 implementation/check-f2-retry-1795023583594-1384702.log`. It runs both original playback test files, including the previously failing autoplay case, and reports 7 pass, 0 fail. The retry occurred before the repair, on the unchanged rejected head, and the repair changes only the analytics assertions. Agree with the report's inconsistent classification, not a known-red/base-red claim. Browser cleanup is present in the retry log.
- **Current verification:** receipt `1140bd6d-b743-4c92-810e-344d9847f7ae` records base `e5f8edf389f225d0588e51449fb39f9e35b9945c`, reviewed head `ec806a1ad7cf3f384ffe4c2a16e9847ad60d69a3`, configured setup and `bun run framework:verify:cheap`, status 0. Read `implementation/check-cheap-1795023647208-1456610.log` and confirmed exit 0 in timings. The fresh C1 grep and C2 ID comparison logs are empty and green; `implementation/check-c2-scan-1795023601561-1451773.log` reports 98 compliant, zero failures and zero shape findings. C3 is unchanged by the repair. The repaired top still needs its normal full merge verification when the command next takes the merge turn.

### Test-Change trailer audit

The range `e5f8edf389f225d0588e51449fb39f9e35b9945c..ec806a1ad7cf3f384ffe4c2a16e9847ad60d69a3` contains exactly one trailer, on repair commit `ec806a1ad7`:

`Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts brief criterion 1 (catalog columns removed); deleted 3 SKILL.md assertions for import_path/plan_backup_path/tracking_path, subroutine-level assertions unchanged`

The path matches `src/test-files.ts`, the cited brief outcome is real, and the diff preserves the named subroutine assertions. Trailer accepted.

The report supplies the red-merge command/output, rejected revision pair, narrow red/green commands and repaired revision pair. Its refresh was up to date and introduced no main commits into the repair. Timings agree with the proof logs. No new covered live/paid operation, count or cleanup obligation arises. No reusable Nit remains. Working tree clean; no review-time source changes or commits.

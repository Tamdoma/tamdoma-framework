# Review B: status-lead-seed

Date: 2026-12-02
Phase: check.review, initial blind review
Base: db45017f0ad43b9ee86a9cfb05b3b343b11d7f91
Reviewed head: 1af7c97c241ae5738d88d2ca0ab5d2659d59aba1
Verdict: fix

## Fixes

### F1 — The new scan violates criterion 2 and the locked no-new-test constraint

Source: the committed `.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` contains `kit/thank-you.astro` in its header, test title, path, messages and search literal. Running the brief's real grep therefore finds this file. Lines 54–57 explicitly exclude the file from its own scan, so the passing scan does not prove the required empty grep.

Consequence today: done-criterion 2 is false on the reviewed head. The implementation report acknowledges matches in this file but calls the criterion green and reports grep exit 1. That exception is absent from the brief. Plan D5 cannot add it. The same 97-line test also contradicts design.md's explicit “No new test or fixture” constraint.

Repair: remove the newly added scan test, retain the existing emitter-test repoint, and prove criteria 2 and 3 through the direct file/grep evidence the brief names. Correct the report to cite the actual empty grep on the repaired tree. Do not add a self-exclusion or replacement scan test. The removed scan's expectations are superseded by these direct criterion proofs, while the existing `open-event-items.test.ts` continues to guard emitter coverage.

## Verification

- Read the brief, design, plan, report, standing design, lifecycle references and full branch diff. The worktree was clean. No peer review was read and no peer was contacted.
- Criterion 1: the existing test reads the shipped `kit/status-lead.js`; its emission assertion is unchanged. Read back `implementation/check-open-event-items-break-1796212464236-1105488.log` through `akrogon log`: 7 pass, 1 fail, specifically the builder-emission assertion for `generate_lead`. Read back `implementation/check-open-event-items-final-1796212427461-1058013.log`: 8 pass, 0 fail. The later committed-head cheap log also shows all 8 passing, after the temporary deliberate-break edit was restored.
- Read back `implementation/check-thank-you-seed-removal-red-1796212323574-978477.log` (0 pass, 3 fail), `implementation/check-thank-you-seed-scan-green-1796212424471-1052779.log` (3 pass), and `implementation/check-cheap-1796212530998-1138512.log`. The cheap log runs both planned analytics commands and shows the new scan passing despite F1. No planned tests or runner configuration were skipped, filtered or disabled by this diff.
- The report records `akrogon verify` green on the reviewed committed head, setup 0 and cheap 0. Read back the setup log as well. No code change or missing suite evidence requires another full check run in this review. A green check does not override criterion 2.
- Criterion 3: inspected the single lesson-line removal in the diff and the appended Applied history entry. The generator defaults to `kit/status-lead.js`, inlines it and passes the resolved transport to `initStatusLead`. The emitter branches on that argument. Searches of the affected skill found no remaining live lead-transport sniff; other matches are loader-verification fixtures/assertions. The lesson's harmful mechanism is removed on the live path.
- Scope: `kit/status-lead.js`, committed recordings, `kit/form-error.astro`, generated-page fixtures and `generate-status-pages.mjs` are unchanged. No paid sessions or covered operations were launched.
- Source listing of the added scan finds the forbidden reference at lines 4, 51, 52, 53, 59 and 63. This tracked file and the report's explicit admission of its grep matches establish F1 without another proof run. An optional `akrogon run-check --name review-b-seed-references -- sh -c 'grep -rn "kit/thank-you.astro" .claude/ | grep -v recordings'` waited for `framework/accepted-complaints-survive-edits land`; I interrupted that queue before any run started (exit 130, no `run` or `check` line). No matching capture/log exists in the leaf, no fixture or covered operation ran, and this cancelled queue is not counted as check evidence or a red check.

## Documentation and indexes

Opened the affected analytics documentation and traced its claims to the shipped emitter and generator. Both doc edits accurately name the emitter and preserve head-slot ordering. Followed `docs/reference-index.md` to the skill surface. No AREA.md changed and no changed index points to the deleted seed. The new scan is the remaining reference covered by F1.

## Test-Change trailers

Target range: db45017f0ad43b9ee86a9cfb05b3b343b11d7f91..1af7c97c241ae5738d88d2ca0ab5d2659d59aba1. Both changed test paths are classified as tests by installed `src/test-files.ts`. Commit 20fdb8c974be1d9761db2d8c3257c7e4bef5064f carries:

1. `Test-Change: .claude/skills/arch-create-analytics-config/test/open-event-items.test.ts brief done-criterion 1: seedCode reads kit/status-lead.js instead of the deleted thank-you.astro seed; emission check unchanged`
   Judgment: supported by criterion 1 and the unchanged emission assertion.
2. `Test-Change: .claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts brief done-criteria 2 and 3: new red scan cases for kit/thank-you.astro deletion and references, seed phrasing on the three surfaces, and the retired 2026-09-18 script-tag lesson`
   Judgment: names the relevant outcomes, but does not authorize overriding the design's no-new-test constraint or the criterion-2 grep scope. F1 blocks.

No proof-command correction was recorded. No test/helper/fixture changed after the final committed-head cheap run. No Nits or operator actions.

## check.repair — 2026-12-02

Handed-off base: db45017f0ad43b9ee86a9cfb05b3b343b11d7f91
Handed-off head: 1af7c97c241ae5738d88d2ca0ab5d2659d59aba1

Read both initial reviews and the brief, design, plan and implementation report. A F1 and B F1 describe the same defect. Routing is recorded before any branch edit. A N1 remains deferred: the narrower planning grep does not invalidate retirement because both reviews traced the other matches to verification fixtures/assertions.

No Fix was repaired by B, no branch files were edited and no commits were made. No proof input changed and no new check was run. Existing emitter-test and deliberate-break evidence remains applicable. A `check.fix` handoff needs no new verify receipt. No operator action or missing proof machinery blocks the repair.

### Handed to A

- A F1 / B F1: remove `.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` and replace its criterion-2/3 proof in the report with the brief's direct checks; deletion removes three planned test cases, which the check.repair rule “B never deletes a case” excludes from B's correction authority. Keep the existing emitter-test repoint and criterion-1 proof. Cite criterion 2 and design's “No new test or fixture” in the deletion's `Test-Change:` trailer, record the actual empty grep on the repaired tree, and explain the replacement of plan D5/D6's conflicting scan proof without changing the locked brief or design.

## check.review re-check — 2026-12-02

Prior reviewed base: db45017f0ad43b9ee86a9cfb05b3b343b11d7f91
Prior reviewed head: 1af7c97c241ae5738d88d2ca0ab5d2659d59aba1
Handed-off base: 4582ea625b9504daa2ebca515f546af424965859
Reviewed repaired head: 6c2384f51f255a9f5f203dea6378994a95b927af
Verdict: ready

### Repair scope and F1 resolution

Computed the required range diff independently with `akrogon run-check --name review-b-repair-range -- git range-diff db45017f0ad43b9ee86a9cfb05b3b343b11d7f91..1af7c97c241ae5738d88d2ca0ab5d2659d59aba1 4582ea625b9504daa2ebca515f546af424965859..6c2384f51f255a9f5f203dea6378994a95b927af`.

Receipt: `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1796213755799-1816023.log`, read back through `akrogon log`. Both prior patches replay identically (`20fdb8c974 = 4aaadb7304`, `1af7c97c24 = 83ae2e8843`). The only added commit is `6c2384f51f`, deleting the 97-line scan test. Read its full diff. Main's commits were excluded from the repair review.

A F1 / B F1 is resolved: the scan file is gone, no replacement test was added, and the forbidden reference has no matches under `.claude/` outside recordings. The existing emitter-test repoint is retained. The plan's dated implementation note retracts D5/D6's unsupported scan/self-exception and the report's check.fix entry supersedes the earlier incorrect green claim with direct criterion proofs. Brief and design are unchanged.

### Evidence and trailer judgment

- Read back `implementation/check-criterion2-grep-verbatim-1796213657383-1793942.log`: empty grep output, `grep-exit=1`, matching criterion 2's required absence. Independent source search of the current `.claude/` tree outside recordings also finds no forbidden reference. The three named surfaces remain free of the disallowed seed phrases, as recorded in A's repair report and confirmed in the earlier review; the repair changes none of them.
- Read back `implementation/check-open-event-items-post-fix-1796213666391-1794208.log`: 8 pass, 0 fail, including the builder-emission assertion. No changes between the old and new bases affect the analytics-config skill, emitter, two analytics docs, package.json or bun.lock, so the prior deliberate-break evidence still applies to unchanged inputs.
- Read back `implementation/check-analytics-config-post-fix-1796213644179-1792710.log`: 91 pass, 0 fail across the three remaining files. The reduction from 94 tests is exactly the cited three-case deletion, with no other test/runner changes.
- Read back the committed-head verify log `implementation/check-cheap-1796213693773-1794535.log`: the emitter suite passes all 8 tests and analytics-config passes all 91. A records `akrogon verify` green on the exact reviewed head. All these proof runs postdate the repair commit. No additional suite run is needed for this unchanged head.
- Criterion 3's lesson removal, Applied history entry and every-path retirement evidence are unchanged by the repair and its clean replay. Their prior review remains valid.
- Commit `6c2384f51f` carries `Test-Change: .claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts brief done-criterion 2 and design "No new test or fixture": deleting the scan test that violates the grep observable it enforced`. The cited sources directly justify this deletion. This is removal of a conflicting added test under the cited-expectation rule, not a runner correction claiming unchanged cases. The report explicitly acknowledges losing those three permanent scan cases, preserves the existing emitter test and deliberate break, and supplies the brief's direct proofs instead. The two rebased original trailers are unchanged, as the range diff confirms.

No documented behavior changed in the repair. Reopened the two analytics doc claims and emitter-test read; they remain correct. No AREA.md or index changed. No new Fix, Nit, operator action, paid session or covered operation arose in this re-check. No outstanding B Nit requires a lesson entry. Worktree clean at the reviewed head.

# Review B — hook-cli-trim-area

2026-12-06, slot B, initial check.review, implement: inline.

Base: `09b679cc26e648110fda0503995cb91ac23f58e4`.
Reviewed head: `de45092350af5db2d4306cd87bd4247c1595fc2d`.
Verdict: **fix**.

## Review basis and verification

Read the current brief, design, plan including implementation notes, implementation report, check-issue references, the design's pinned standing-design, hook AREA page, reference index, affected connector contract and trailer classifier. Reviewed the 72-path diff and its 16 commits against the 99-file area. No peer review was read and no product or test file was edited.

The plan's D1–D13 gap decisions preserve the brief/design outcomes: area ownership and shared-reader deferral, risk plants, protected cases, incremental commits, recorded proofs, complete disposition and actual surviving catchers. They do not authorize the exceptions identified below. In particular, a recorded run is an acceptable proof form, and verdict correctness remains a model choice. Findings below identify contradicted facts, omitted required inputs or record-function breaches, rather than a different preference about how much to cut. No added test file exists in the net diff. Documentation: no documented behavior changed. No AREA.md or lesson file changes are present in the diff.

Accepted current-head test evidence, read back with `akrogon log`:

- The implementation records `verify setup: 0`, `verify cheap: 0`, and `verify leaf de45092350af5db2d4306cd87bd4247c1595fc2d: green`. Setup log: `implementation/check-setup-1796544637000-3727676.log`. Cheap log: `implementation/check-cheap-1796544680245-3727676.log`. No planned runner/configuration was changed to skip the configured cheap check.
- `check leaf-files-final: 0`, `implementation/check-leaf-files-final-1796544813353-3766582.log`: six chunks, 63 + 98 + 106 + 80 + 93 + 71 = 511 pass, zero failures. This saved log contains chunk summaries, not individual case inventories.
- `check hooks-selftest-final: 0`, `implementation/check-hooks-selftest-final-1796544935872-3793180.log`: 6,278 pass, eight stale-capture skips, zero failures across 399 files. These runs postdate the last test change on the reviewed head. They establish that surviving tests pass, not that removed tests meet the cut contract.
- `check review-record-audit: 0`, `implementation/check-review-record-audit-1796545256221-3957087.log`: read-only report, literal-title, commit-source, fixture-reference and trailer audit. Its title extraction accepts escaped quotes but is deliberately not a complete parser for dynamic cases. The concrete gaps below were checked against actual source. An earlier invocation (`check-review-record-audit-1796545249467-3955191.log`) failed in this review's temporary extraction script because a multiline regex consumed section headings. That script was corrected before the successful audit. It was not a failing product check.

`check review-contract-traces: 0`, `implementation/check-review-contract-traces-1796546672591-4146072.log`, read back with `akrogon log`: exact removed protection/risk/VOC case titles, historical product-fix diffs, current VOC cases, documented connector contract, remaining scenario calls and state-restore callers. The command waited for the unrelated deploy land run before starting and completed on the unchanged reviewed head.

No paid or live operation was launched. No full check was rerun: the saved current-head green runs suffice for the surviving behavior, while the missing cut proofs belong to repair. No known-red judgment is involved.

## Fixes

### F1 — Protected refusing and allowing cases were deleted

**Contract:** brief criteria 2 and 4, design P3/P9 and the rule that P1–P11 keep every refusing and allowing case unchanged.

The diff deletes these P9 cases from `pretool-personal-browser.test.ts`: `payload lacking tool_name never yields an allow`, `payload lacking tool_input never yields an allow`, and `a payload naming an event other than PreToolUse never yields an allow`. It also deletes `browser-hook-registration.test.ts`, including the two matcher cases that establish the real Chrome tool names reach the hook with `onFailure: block` and non-Chrome names do not. Calling this settings text does not remove its role in the P9 boundary. Running the hook directly in the surviving test bypasses its registration.

The P3 checkout guard loses `a second write to an already modified tracked file fails and names the path`, `restoring an already modified tracked file fails and names the path`, `a new file under .spec/ fails and names the path`, and `a new ignored file named with a space fails and names its path` from `run-with-checkout-guard.test.ts`.

**Source/consequence:** actual Chrome hook routing and test children writing into a checkout are the sources these locked cases protect. This leaf removes the mandated proof for their refusal/allowing paths today. The dirty-restore case is also a proven real regression: reproduction `d347a7083a` and repair `9a3e8312df` show why the remaining clean-to-dirty write case is insufficient. The old guard iterated only `after.tracked`; `git restore tracked.txt` removed the path from that set, silently discarding pre-existing edits. The fix unions before/after paths.

**Repair:** restore the original protection cases unchanged. Redundancy is not an allowed exception to this protection lock. Reconcile their dispositions and trailers. Evidence: protection deletion list and regression source in the kept review-record-audit log, plus the reviewed diff.

### F2 — Risk-area deletions lack the required plants

**Contract:** brief criterion 2 and design's risk-area delete rule.

Every one of the report's 726 verdict rows says `risk: no`. None links a plant. This contradicts what the removed tests execute. For example:

- `context7-connector.test.ts` removes six outside-service contract cases: served/requested version mismatch, unversioned fetch, empty search results, transport failure, context error body and context HTTP failure. The surviving cases are explicitly classified `outside-service-contract` in the same report. A search HTTP failure does not exercise context HTTP handling or a mismatched version's `proof: no` result.
- `capture-ecommerce.test.ts` removes the pre-launch missing-inventory refusal, a missing record-variant directory refusal and a variant naming no written page refusal. These are the paid capture/input and page mutation boundaries, not static recording checks.
- `check-slot-scratch-run.test.ts` removes assistant-entry tier/effort validation cases from the spend boundary.
- `state-fixtures.test.ts` removes five restore/backup cases, including second cleanup of an absent original and refusal to overwrite a pre-existing backup. They exercise deletion and preservation of real files. The first-restore catcher never performs the second restore and cannot prove that newly created bytes survive it.

**Source/consequence:** these are named criterion scenarios, so no additional production incident is needed. The removed tests directly run the outside connector, pre-launch validators and destructive file helpers. Required risk evidence is absent for these deletions today.

The CSP plants in `implementation/plant/*.txt` cover only the CSP family. Those files contain short result excerpts without kept `run-check` receipts, exact replayable commands or the planted patch. They cannot cover the unrelated deletes above. CSP rows also still say `risk: no` and `plant: -` despite their own data-preservation plant section.

**Repair:** rejudge risk membership from what each removed case actually executes, including state mutations and spend controls. For each risk-area deletion, retain the original case or supply its required scratch plant, the deleted candidate and named surviving catcher red under that same defect, and green controls, through the prescribed kept commands. Bind each record to its actual cases. Do not assign plants by similarity.

### F3 — A proven injector regression catcher was removed as a small detail

**Contract:** brief criterion 4 and the standing/design rule keeping the exact case that caught a real defect.

`inject-context.test.ts` deletes `batch subject identity preserves unavailable version and API revision without inventing values`. The report calls it a `small-detail render-content pin`.

**Contradicting evidence/source:** commit `2eeffb2463` adds this exact reproduction and commit `b8fe63657c` fixes the real renderer: the old code emitted `version: undefined` when a subject had neither a known version nor API revision. The fix emits either field only when present. The test parses the emitted YAML and compares it with the supplied subject data. It is deterministic data preservation, not a match on model wording. Its legitimate input is a handoff subject whose version/API revision is recorded unavailable.

**Consequence:** the exact known-bug catcher is gone while the report says C catching cases remain unchanged. The retained batch kit-emission test supplies no `subject_identity` and does not exercise this renderer.

**Repair:** restore this catcher unchanged and correct its disposition. Include this known reproduction/fix pair in the regression evidence rather than treating commit-name evidence outside selected C rows as disposable. Evidence: reproduction in review-record-audit, repair diff read during review.

### F4 — The disposition record and claimed structure proof are incomplete

**Contract:** brief criteria 1 and 7, and the function of the planned completeness/count proof.

The audit finds 99 file sections, but **726 verdict rows (407 keep, 319 delete)**. The report's Counts table says 109 kept and 229 deleted explicit rows, and its validation section says 717 rows. These totals describe neither the final record nor a reconciled case inventory.

Concrete missing or invalid records include:

- `fidelity-role-source.test.ts` has no row for its real outside-cwd acceptance case or its `toString` prototype-key refusal. Both remain in the file.
- Both guard files omit the surviving staged-rename case. `page-data-build-entry.test.ts` omits two live H1 cases. The audit lists further literal-title gaps in seven files, without attempting to count dynamic loop expansion.
- `check-review-edit-derivation.test.ts` has generated keep rows such as `reviewed member\`, `selected member\` and `a sibling\` alongside delete rows for the full escaped titles. They are truncated string fragments, not distinct cases. `keyword-intent.test.ts` likewise records its one escaped title twice. Nine verdict titles are blank.
- `framing-route-removal.test.ts` has no case rows at all. Many generated keep rows say only `kept — case not covered by any delete row` and `see-file-note`, with no substantive keep reason in that file's note. A complement of the delete list is not the required recorded keep judgment.

**Source/consequence:** this is the leaf's actual final report consumed by review and downstream collapse. Its omissions and phantom survivors prevent a complete accounting and make the stated totals wrong today. These are record-function failures, not an objection to the prose format or to a model's choice.

The promised structure validation has no kept command/log and does not record the complete-fragment-with-one-row-dropped forge probe. Its claimed green result is contradicted by the omissions above. The implementation also calls an abandoned cheap command superseded by a later green run, but supplies no run identity or required `cleared-<run>.md` recovery record. A later green run does not clear an abandoned capture.

**Repair:** rebuild the inventory from the actual base/head source with escaped and parameterized cases handled, record every real case once with its judgment, remove phantom rows, and compute final case/fixture/script totals from that inventory. Preserve the planned empty and dropped-row red probes and final green run through `run-check`. Recover and document the abandoned run under the lifecycle rule, including what was absent if no captures/resources were created.

### F5 — A named surviving catcher was actually deleted

**Contract:** brief criterion 1, design's surviving-catcher requirement and D9's no-deleted-catcher rule.

In `voc-research-check.test.ts`, the report marks `unknown source_tag fails` **keep** and cites it as the surviving catcher for `empty entries without sources_tried fails` and `entry missing a field fails`. The actual diff deletes all three. No `unknown source_tag fails` test remains in the current file.

**Source/consequence:** real VOC records pass through this CLI's schema validation. More directly, this named criterion's redundancy proof refers to a nonexistent survivor today, while the report's catcher re-verification claims every citation survives. This is a fact contradicted by the diff, not a competing judgment of how similar the cases are.

**Repair:** reconcile the implemented deletion with the model's recorded decision and reverify the final catcher map against the surviving tree. Preserve the selected survivor or redo the affected choice using an actual surviving case and the evidence it exercises. Do not report the removed test as kept. Evidence: current source, reviewed diff and report lines 1050–1058.

### F6 — The fixture sweep incorrectly defers exclusively owned unread data

**Contract:** brief criterion 5, design's ownership/shared-fixture rule and D7.

The sweep says all remaining Context7 fixtures are shared with outside readers. A tracked-test reference scan finds only `context7-connector.test.ts`. Its remaining `runConnector` calls select `search`, `fetch-pinned`, `rate-limit` and `search-fail`.

The current tree still carries the now-unselected `error-body/`, `fetch-unversioned/`, `http-500/`, `network-failure/` and `search-empty/` fixture subfolders, nine tracked data files total. Their only scenario calls were removed here. Historical transcript mentions are not executing readers. The recorded shared-folder exception therefore does not apply to these files.

**Source/consequence:** this leaf's real case removals orphaned these inputs, but the required area sweep leaves them and asserts an outside-reader deferral without naming such a reader. Criterion 5 is unfulfilled today.

**Repair:** after resolving the verdict/plant findings, repeat the reader sweep over the final kept cases. Remove exclusively owned unread fixtures, or name and trace a real surviving reader for each retained item. Record the required before/after reader results. Keep truly shared inputs deferred. Evidence: reader/file inventory in review-record-audit and current scenario calls.

## Test-Change audit

The full trailer list follows. There are **74 trailer lines covering exactly 72 distinct changed paths**, with no missing or extra path against `09b679cc26..HEAD`. Every changed path is test-classified under `src/test-files.ts`. None is net-added, so the added-test-file exception/reason is not needed for the restored guidance husk.

Judgment against sources:

- The ordinary no-keep-reason deletions and non-risk duplicate cuts have a cited leaf verdict as their source. No cut-ledger waiver was used. The abandoned source-shape/wording pins do not require new absence tests.
- The protection, regression and risk-family trailers inherit F1–F3's defects from their cited dispositions. Path coverage alone does not accept those cuts.
- The generic TRIM trailers inherit F4/F5's incomplete or contradicted case accounting. In particular, the VOC trailer calls its change a fixture trim although the diff deletes three live cases, including the reported catcher. The repair-rule-text trailer calls a deleted test an orphaned fixture/runner, while its disposition is a whole-test text-pin judgment. Correct these explanations when reconciling the final record.
- The gate-route fixture/driver deletion and recording-driver-cleanup list adjustment agree with the removed reader. The remaining mentions in composition capture and motion capture are a runtime scratch path and a historical comment, respectively. The guidance husk's final trailer correctly explains its surviving cross-leaf reader.

The report states trailers were generated by script. The report does not cite a kept generator invocation or its output. The path-set audit independently establishes coverage, while the final source judgments remain blocked above.

## Nits and operator actions

None. No reusable Nit is being carried into a non-fix verdict. No lesson files were changed.

## Test-Change trailers in the reviewed range

```text
Test-Change: .claude/hooks/tests/check-review-edit-derivation.test.ts TRIM — hook-cli-trim-area: 10 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/child-transcript.jsonl TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/commands.json TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/handoff.json TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/meta.json TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/session.json TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/worker.log.md TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/live-build/.build-published.json TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/recordings/live-build/proof.json TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/scripts/prove-live-build-lib.ts TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/scripts/prove-live-build.ts TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/gate-route-binding-replay.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — pure replay comparing a committed transcript against the live verification-gates.json — tautological change detection producing maintenance noise, no live behavior exercised and no objective boundary tested
Test-Change: .claude/hooks/tests/keyword-intent.test.ts TRIM — hook-cli-trim-area: 16 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/website-rewrite.test.ts TRIM — hook-cli-trim-area: 13 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/admission-timing.test.ts TRIM — hook-cli-trim-area: 4 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/authoring-quotas.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — one case: literal substring pin of min_length: 200 in skill.schema.yaml — text pin of a schema file with no behavioral hook
Test-Change: .claude/hooks/tests/batch-scratch-admission.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/family-artifact.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/family-secondary-conflicts.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/frozen-status-admission.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/audit-routes.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — three live route-resolution cases redundant with surviving cases in inject-context.test.ts (direct-mode handoff resolves default route, direct handoff without route refuses listing routes) — same resolution machinery and boundary, different skill input
Test-Change: .claude/hooks/tests/browser-hook-registration.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — matcher-regex evaluation against static settings.json plus a hypothetical future tool name; no live hook execution; registration shape visible at setup and runtime denial is covered live by pretool-personal-browser.test.ts
Test-Change: .claude/hooks/tests/build-routes.test.ts TRIM — hook-cli-trim-area: 6 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/capture-ecommerce.test.ts TRIM — hook-cli-trim-area: 7 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/conditional-consumer-ts-binding.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/context7-connector.test.ts TRIM — hook-cli-trim-area: 7 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/csp-build-materialization.test.ts TRIM — hook-cli-trim-area: 14 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/csp-headers-freshness.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/csp-headers-region.test.ts TRIM — hook-cli-trim-area: 6 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/inject-context.test.ts TRIM — hook-cli-trim-area: 26 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/find-repeated-passages.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/framing-route-removal.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — static grep absence scans for retired contract keys; the migration is complete and absence scans of text keys are the wording-pin class — no behavioral validation
Test-Change: .claude/hooks/tests/keyword-duplicates.test.ts TRIM — hook-cli-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/no-design-blocked-surface.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — single absence scan of the retired blocked surface across text files — migration complete, wording-pin class
Test-Change: .claude/hooks/tests/one-gate-path.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — doc-shape scans of gate scripts and verification-gates.json entry shape; the metadata-boundary entry shape is covered behaviorally by gate-route-binding.test.ts's live gate runner family (outside this leaf)
Test-Change: .claude/hooks/tests/output-dir-identity.test.ts TRIM — hook-cli-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/page-data-build-entry.test.ts TRIM — hook-cli-trim-area: 4 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/page-data-guidance.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — literal-surface pins only by its own header: file presence, provenance tokens, path shapes, role names, input bindings — zero spawns, zero behavior; instruction semantics are proven by the composition-spine stage-10 replay per its own header
Test-Change: .claude/hooks/tests/playback-lane.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — three structural/package.json arrangement pins of the playback test lane — no behavior exercised

Test-Change: .claude/hooks/tests/prereq-fails-repair.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/prereq-fails.test.ts TRIM — hook-cli-trim-area: 5 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/pretool-bash-lease.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/pretool-personal-browser.test.ts TRIM — hook-cli-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/projection-binding.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/reader-consistency.test.ts TRIM — hook-cli-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/recording-driver-cleanup.test.ts TRIM — hook-cli-trim-area: 0 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/repo-paths.test.ts TRIM — hook-cli-trim-area: 5 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/research-voc-context.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/review-edit-guards.test.ts TRIM — hook-cli-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/parallel-selftest-exit.test.ts TRIM — hook-cli-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/satellite-replay-fetch-trap.test.ts TRIM — hook-cli-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/section-shape-membership-gate.test.ts TRIM — hook-cli-trim-area: 2 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/selection-import.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/skills-typecheck-switch.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — see implementation/report.md
Test-Change: .claude/hooks/tests/slot-render.test.ts TRIM — hook-cli-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/spec-record-pointers.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — see implementation/report.md
Test-Change: .claude/hooks/tests/state-fixtures.test.ts TRIM — hook-cli-trim-area: 5 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/tailwind-integration-guide.test.ts TRIM — hook-cli-trim-area: 4 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/thin-composition-gates.test.ts TRIM — hook-cli-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/thin-docs.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — see implementation/report.md

Test-Change: .claude/hooks/tests/page-reviews-carriage.test.ts TRIM — hook-cli-trim-area: fixture trimmed, unread rows removed under the 2026-12-05 fixtures keep rule (implementation/report.md)
Test-Change: .claude/hooks/tests/repair-rule-text.test.ts TRIM — hook-cli-trim-area: orphaned fixture/runner deleted, no surviving tracked reader (orphaned by deleted cases/tests of this leaf; implementation/report.md)
Test-Change: .claude/hooks/tests/run-with-checkout-guard.test.ts TRIM — hook-cli-trim-area: 5 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts TRIM — hook-cli-trim-area: 15 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/voc-research-check.test.ts TRIM — hook-cli-trim-area: fixture trimmed, unread rows removed under the 2026-12-05 fixtures keep rule (implementation/report.md)
Test-Change: .claude/hooks/tests/website-writer-voice.test.ts TRIM — hook-cli-trim-area: 11 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/check-review-edit-selection.test.ts TRIM — hook-cli-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/check-slot-scratch-run.test.ts TRIM — hook-cli-trim-area: 4 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md
Test-Change: .claude/hooks/tests/client-handover.test.ts TRIM — hook-cli-trim-area: 6 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/landing-writer-context.test.ts verdict deleted — hook-cli-trim-area: whole file deleted, no keep reason — see implementation/report.md
Test-Change: .claude/hooks/tests/local-facts-check.test.ts TRIM — hook-cli-trim-area: 7 cases removed under the 2026-12-05 keep rule (no keep reason or redundant with a named surviving case), each case verdict with its named surviving case or plant record in implementation/report.md

Test-Change: .claude/hooks/tests/csp-headers-region.test.ts TRIM — hook-cli-trim-area: exact catching case of reproduce 5b3290b0f6 restored per criterion 4 C-protection; net 5 cases removed under the 2026-12-05 keep rule, each case verdict in implementation/report.md

Test-Change: .claude/hooks/tests/page-data-guidance.test.ts hook-cli-trim-area: all 18 cases deleted under the 2026-12-05 keep rule (literal-surface pins, no keep reason, verdict rows in implementation/report.md); file restored as zero-case husk because removal-pins.test.ts reads it — whole-file deletion deferred to verify-area-collapse
```

## check.repair — 2026-12-06 — routing before edits

Starting head remains `de45092350af5db2d4306cd87bd4247c1595fc2d`, tree clean. This is the initial B repair, not a merge exit. No operator actions are open.

F5 is B's correction: the recorded choice already keeps `unknown source_tag fails`, but the test was removed mechanically. Restore exactly that original case, leaving the VOC checker unchanged. Brief criterion 1 requires the named survivor to survive. Use the existing Bun CLI test and a scratch-only removal of the source-tag refusal to demonstrate the correction: the four-case current file green under that break, the restored case red under the same break, then all five green without it. No model choice is being redone and no permanent test file is added.

F4's historical cheap-command recovery is investigated separately below. Its inventory/choice reconstruction remains with A. Do not repair final counts before A resolves the choices that change those counts.

### Handed to A

- F1: recorded cut choices marked protected browser/checkout cases redundant or without a keep reason. Under check.repair's recorded-model-choice exception, A must redo those choices using the P3/P9 lock and the named dirty-restore regression evidence.
- F2: recorded per-case risk-membership and redundancy choices must be redone using the actual outside-service, spend and destructive-file paths named in F2. A must then preserve the cases or record the plants owed by the settled choices. B does not invent replacement choices or plant assignments.
- F3: recorded no-keep-reason choice for the unavailable-subject catcher must be redone using reproduction `2eeffb2463` and repair `b8fe63657c`. The test targets parsed emitted data, not a model's wording.
- F4 (inventory, reasons, totals and their proof): missing keep judgments and contradictory case dispositions require the cutting writer's recorded choices. Rebuild the record after the settled F1–F3/F5/F6 changes, then keep the planned function-proof runs. B handles the separable historical-command recovery below.
- F6: recorded fixture ownership/deferral choice contradicts the actual reader map and depends on F2's final kept Context7 cases. A must redo that choice after settling F2, then sweep the resulting unread owned inputs with the reader proof.

No new proof machinery or another unmerged leaf is needed. The handoff is for recorded choices, not an operator blocker. A check.fix move needs no configured verify run.

### F5 repaired

Commit `87af852c009f7813d409ffc0b017eca835948562` restores exactly the original `unknown source_tag fails` case from base `09b679cc26e648110fda0503995cb91ac23f58e4`. Old value: no such case exists in the trimmed file despite the recorded keep decision. New value: the original case is present with its original expected exit 1 and `UNKNOWN_SOURCE_TAG` code. No assertion was weakened, no other case changed and no checker code changed. The `Test-Change` trailer cites brief criterion 1 and F5.

Proof setup ran the configured frozen install under the install lock: `check repair-f5-setup: 0`, `implementation/check-repair-f5-setup-1796546874930-1141595.log`.

The temporary proof copied the test, VOC checker, repo-paths module and real orchestrator root marker into a new scratch repository, with the installed dependencies linked. It removed only the source-tag refusal from the scratch checker. That deliberate break is preserved as `implementation/repair-f5-break.patch`. All runs used the entire file without a title filter or skip: `bun test --isolate --timeout=30000 ./.claude/hooks/tests/voc-research-check.test.ts` (from the scratch root for the first three results, from the leaf worktree for the last).

- Before correction, under the break: `check repair-f5-old-broken-retry: 0`, `implementation/check-repair-f5-old-broken-retry-1796546921310-1209200.log`, four pass, zero failures. This establishes that the old trimmed test file passed broken behavior.
- Restored case under the same break: `check repair-f5-restored-broken: 1`, `implementation/check-repair-f5-restored-broken-1796546933000-1229638.log`, four original cases pass, the restored source-tag case fails because the CLI returns 0 instead of 1.
- Break removed: `check repair-f5-restored-green: 0`, `implementation/check-repair-f5-restored-green-1796546949918-1245771.log`, all five pass.
- Leaf worktree: `check repair-f5-worktree-green: 0`, `implementation/check-repair-f5-worktree-green-1796546950234-1245675.log`, all five pass. The tested file/helper inputs are identical in the committed head.

An initial scratch invocation (`check repair-f5-old-broken: 1`, `implementation/check-repair-f5-old-broken-1796546908735-1188881.log`) omitted the existing orchestrator root marker, so all four cases failed with `Could not detect repository root` before the checker boundary. Adding that existing fixture input corrected the scratch setup. No product or test expectation was changed to obtain the subsequent results. This setup error is not accepted defect evidence or a main-red claim.

All six F5 logs were read back with `akrogon log`. The scratch repository and temporary metadata were removed, and their absence checked locally. No paid/live operation ran. F5's implementation/record mismatch is closed. A still must settle the other cut choices and rebuild F4's final inventory/count proof; no broader catcher-map completeness claim is made by this one correction.

### F4 historical command recovery

The implementation session's zero-byte timed-out tool command was recovered as a prelaunch attempt. See `implementation/cleared-command-711125c5-ff49-4124-b391-d50780ead8e2.md`. There was no cheap-final capture or check_start and no run UUID to recover. The installed runner records check_start before invoking the command. No other leaf's processes or old temporary fixtures were stopped/deleted as this run's resources. Direct local read-backs confirmed zero matching captures/pending captures, timing rows, admission records, evidence directories and live exact cheap-final callers. The optional run-check capture of these reads was cancelled before it started when it queued behind a new deploy land attempt. Its cancellation/absence record is `implementation/cleared-fdf46b3b-f6cc-4efe-a1f0-3c3472c6eee1.md`; it is not counted as a passing check. The temporary audit helper was removed. The inventory, missing judgments, totals and structure proof remain handed to A.

No configured checks are run for the check.fix handoff. Current branch edits are only F5's six restored lines. No brief, design, plan, product module, fixture or documentation file was changed.

### Repair pass outcome

F5 is repaired in `87af852c009f7813d409ffc0b017eca835948562` with the deliberate-break and green evidence above. F4's historical prelaunch-command recovery is recorded, while its record reconstruction remains open. F1, F2, F3, F4's inventory/choice/count work and F6 remain under Handed to A. No operator action is required. The branch is clean and its only repair diff is the six-line F5 restoration. The current head and original reviewed head are recorded for B's later repair-only review.

## check.review after check.fix — 2026-12-06 — f8357ed05a

Verdict: **fix**. F1, F3, F5 and F6 are closed. F2 and F4 remain open in the narrowed forms below. No new blocking finding is added.

### Scope and refresh

Prior reviewed base/head: `09b679cc26e648110fda0503995cb91ac23f58e4` / `de45092350af5db2d4306cd87bd4247c1595fc2d`. Prior B repair head: `87af852c009f7813d409ffc0b017eca835948562`. Handed-off base/head: `ce594ddaf0a113460b4370d2e694d0827ea015dd` / `f8357ed05adf181fed4d0874c65de03cf7ad2e8e`.

Read the current brief, design, plan/notes, implementation report, prior findings, skill references and hook AREA page. Computed `git range-diff 09b679cc26e648110fda0503995cb91ac23f58e4..de45092350af5db2d4306cd87bd4247c1595fc2d ce594ddaf0a113460b4370d2e694d0827ea015dd..f8357ed05adf181fed4d0874c65de03cf7ad2e8e` through run-check. All 16 earlier commits are `=`. Only the rebased B F5 repair `7e9f1256cf`, A's F1/F3 restoration `599e0673e1`, and A's F2 restoration `f8357ed05a` are added. Reviewed those repairs and the rewritten record, not main's commits. No product file was edited, no case was newly deleted by the repair, and no documentation behavior changed. No AREA.md or lesson change is in the repair.

Kept review evidence: `check recheck-repair-evidence: 0`, `implementation/check-recheck-repair-evidence-1796549087185-3370412.log`, read back with `akrogon log`. It contains the range-diff, repair trailers, actual inventory counts, incorrect filestate examples, full contents of the six plant excerpt files, protection byte comparisons and Context7 reader mapping.

### Accepted verification

Read the saved logs with `akrogon log`. All test restorations precede these current-head runs. No extra product rerun was needed.

- `check leaf-files-checkfix: 0`, `implementation/check-leaf-files-checkfix-1796548439405-2788417.log`: 542 pass, zero failures, six full-file chunks.
- `check hooks-selftest-checkfix: 0`, `implementation/check-hooks-selftest-checkfix-1796548595929-3050147.log`: 6,309 pass, eight pre-existing stale-capture skips, zero failures across 400 files.
- The current committed-head leaf receipt is green. Read `implementation/check-setup-1796548601850-3239302.log` and `implementation/check-cheap-1796548654856-3239302.log`; cheap's schema-version output names head `f8357ed05adf181fed4d0874c65de03cf7ad2e8e`. No planned runner/config was changed to filter or disable these checks.
- `check report-structure-probes: 0`, `implementation/check-report-structure-probes-1796548187509-2738844.log`: the empty and dropped-row probes correctly exit 1, and the complete report exits 0 with 713 rows and 99 sections. These probes establish the conditions the script checks, but it does not reconcile filestate with actual cuts, the remaining F4 issue.

No paid/live operation or merge-check command was launched by this review. No known-red judgment or operator action applies.

### Confirmed repairs

F1: closed. Both browser protection files are byte-identical to the original reviewed base. The four named checkout-guard cases are restored with their original assertions. Their current full-file and hooks runs are green.

F3: closed. The exact unavailable-subject catcher is restored. The record now weighs reproduction `2eeffb2463` and repair `b8fe63657c`, rather than calling parsed subject-data preservation a small detail.

F5: closed. The rebased B restoration preserves the selected source-tag catcher and its expectations. The earlier deliberate-break evidence remains applicable because neither the case nor its checker changed in A's repair; the current full-file run also passes.

F6: closed. All nine Context7 fixture folders are now selected by surviving `runConnector` calls. Restoring those readers removes the orphan condition. No fixture deletion or before/after deletion run is owed for that resolved condition.

### F2 — remaining CSP plant/catcher proof does not match the recorded choices

The six Context7 contract cases, three ecommerce boundary cases, four spend-validator cases, five state-restore cases, the CSP differential-freshness case and approved-content preservation case are restored. That closes the deletion debt for those restorations.

Five CSP region cases remain deleted and are now correctly labelled risk members. Their inline plant references still do not prove the **named** surviving catchers red under the assigned defect:

| Deleted cases | Catcher named in their rows | Result actually supplied |
|---|---|---|
| Foreign-only adoption and repeated foreign image rules | `an unmarked legacy file is adopted: signature blocks become the region, foreign rules and comments stay byte-exact` | Plant 1's kept-test result is 19 pass / 2 fail. The failures are the separate noncolliding global-rule case and the single-CLI foreign-header refusal. The named legacy-adoption case is not one of them. |
| Disjoint foreign Cache-Control | `a noncolliding foreign global security rule survives unmarked adoption` | Plant 2 has one kept-test failure, `a second write keeps foreign lines byte-exact and replaces only the region`. The row's named global-rule catcher is not red. |
| Foreign rule detaching a region header | `a foreign /* rule setting a region header is refused by both CLIs, outputs preserved` | Plant 1 shows the separate `...refused before either output` case red, not the named both-CLIs case. Both cases exist independently. |
| Noncolliding foreign rules in a marked file | `a second write keeps foreign lines byte-exact and replaces only the region` | The row assigns plant 1, whose two kept-test failures are the global-rule and single-CLI refusal cases. This catcher is red only in the separately recorded plant 2. |

These are contradicted proof assignments, not a different view of redundancy. The actual source is write-policy updating client-owned header bytes, and brief criterion 2 explicitly requires the deleted test's named catcher red under its plant. The five rows still lack that proof today. The six old plant files are short result excerpts, with no kept run-check receipts, replayable command or planted patch. The repair adds links to those excerpts but no new plant evidence.

Repair the five specific assignments/proofs under the planned scratch protocol. Keep an existing deletion choice only with its candidate and its named catcher genuinely red under the same defect and green controls, captured through run-check. If the choice of surviving catcher must change, route that recorded choice to A under the existing split. Retaining the originals is also available to the cutting writer. Do not treat another case's failure as this catcher's failure. This is the unresolved part of the original F2, not a new request to test the model's choice.

### F4 — final file disposition/count arithmetic still contradicts the inventory

The rebuilt escaped-title inventory, deleted/kept literal totals (282 + 422 = 704), nonblank case records, and two required forge probes are accepted. The historical prelaunch-command correction is also accepted.

The final report nevertheless retains obsolete filestates and derives the final file table from them. For example, `pretool-personal-browser.test.ts` and `rerun-named-failures.test.ts` are both marked **kept-trimmed**, yet both are byte-identical to the original reviewed base and their own new AST inventory records zero deleted cases. The former's complete restoration is explicitly part of this repair. The latter was not trimmed at all. The newly restored check-slot, state-fixture and CSP-freshness files likewise have no deleted literal cases in the inventory but retain the old kept-trimmed state; review their actual instance/source changes when settling those states rather than copying the old label.

The record still prints 49 trimmed / 38 kept files as final. At least the two unchanged-file assignments above are false, so this is not a reconciled file count. Brief criteria 1 and 7 require true dispositions and counts. The source is this repaired report consumed by downstream collapse, and the consequence is incorrect final accounting today. This concerns what was actually trimmed, not the wording or shape of the record.

Correct the final filestates from the settled actual cuts, then compute the file table from those corrected states. Re-run the existing report function proof with the corrected report and preserve the result. No new permanent test or stronger prose-format gate is required. This is the remaining part of F4.

### Repair trailer judgment

The 11 repair trailers below cover the B correction and all ten paths restored by A. Their cited sources are the original findings and brief/design protection/risk rules. All restorations reuse original cases and preserve existing expectations, so no new test-file gap is being proposed. The rebased B proof remains valid. The script/style punctuation differences in two restored files have no demonstrated functional consequence and add no finding. Path coverage and green tests do not discharge F2/F4's artifact-proof defects.

```text
Test-Change: .claude/hooks/tests/voc-research-check.test.ts Restore the unchanged source-tag case required by brief criterion 1 and review-B F5, implementing the report's existing keep verdict; deliberate-break red and intact-checker green are recorded in review-B.md.

Test-Change: .claude/hooks/tests/pretool-personal-browser.test.ts check.fix F1 — three deleted P9 protection cases restored unchanged per brief criterion 2/design P9 lock; protection negatives are never redundant
Test-Change: .claude/hooks/tests/browser-hook-registration.test.ts check.fix F1 — file restored unchanged: its two matcher cases are the P9 protected pair establishing Chrome tool names reach the hook with onFailure block and non-Chrome names do not
Test-Change: .claude/hooks/tests/run-with-checkout-guard.test.ts check.fix F1 — four deleted P3 protection cases restored unchanged per design P3 lock; the dirty-restore case is the exact catcher of regression pair d347a7083a/9a3e8312df
Test-Change: .claude/hooks/tests/inject-context.test.ts check.fix F3 — exact catching case of reproduce 2eeffb2463 (repair b8fe63657c) restored unchanged per brief criterion 4

Test-Change: .claude/hooks/tests/context7-connector.test.ts check.fix F2 — six outside-service contract cases restored unchanged per brief criterion 2 risk rule; no plant evidence existed for them
Test-Change: .claude/hooks/tests/capture-ecommerce.test.ts check.fix F2 — three capture/input boundary cases restored unchanged per brief criterion 2 risk rule
Test-Change: .claude/hooks/tests/check-slot-scratch-run.test.ts check.fix F2 — four assistant-entry validation cases restored unchanged per brief criterion 2 risk rule
Test-Change: .claude/hooks/tests/state-fixtures.test.ts check.fix F2 — five destructive-file restore/backup cases restored unchanged per brief criterion 2 risk rule
Test-Change: .claude/hooks/tests/csp-headers-freshness.test.ts check.fix F2 — differential foreign/region freshness case restored unchanged; not covered by the write-policy plants
Test-Change: .claude/hooks/tests/website-writer-voice.test.ts check.fix F2 — client-approved content byte-preservation case restored unchanged; deliverable content preservation
```

No Nits or operator actions remain. No reusable-Nit lesson entry is required for this fix verdict. Working tree and reviewed head remain unchanged.

## check.repair — 2026-12-06 — routing at f8357ed05a

F2 stays with B: add missing captures using the existing CSP test and real CLIs, preserving the five deletion choices and their named catchers. Product code changes exist only as temporary deliberate defects in fresh scratch repositories. F4 stays with B: reconcile actual cuts and correct the final file states/counts, then rerun the existing record proof. No branch behavior change, recorded model-choice change, live action, or operator action is needed.

The previous F2 repair restored most risk cases but relinked old summary excerpts without checking their named failures. The previous F4 repair rebuilt case rows but retained old file-state labels and totals. This pass checks every remaining risk-delete assignment and every file state, rather than repairing only the review examples.

## check.repair — 2026-12-06 — completed at f8357ed05a

F2 and F4 are repaired. F1, F3, F5 and F6 remain closed. No Fix, Nit, operator action or Handed to A item remains. No recorded deletion/catcher choice changed. No branch source file changed and no commit is needed for these external proof/record corrections.

### F2 — missing same-defect captures repaired

Brief criterion 2 and plan D5 require each risk-deleted candidate and its named survivor red under the same defect, with intact green controls. The old excerpt assignments contradicted their actual failed-case names. The existing runner is `bun test ./.claude/hooks/tests/csp-headers-region.test.ts`, exercising the real write-policy and freshness CLIs. B replayed the full original 26-case file in two fresh, git-initialized scratch repositories: current-head product files plus the original test from `09b679cc26e648110fda0503995cb91ac23f58e4`. This adds the missing captures of the five deleted candidates, not a new permanent test or modified assertion.

Accepted replay inputs, exact commands, patches, receipts and the five candidate/catcher assignments are retained in `implementation/plant-repair/README.md`, `bytes.patch`, `conflict.patch` and `inputs.sha256`. The report's five risk-delete rows now reference those proofs. Every remaining risk-delete row was searched: exactly five, all covered, no change to their risk membership or named survivors.

- Indentation-normalization defect in mergeHeaders: all four assigned deleted preservation candidates and all three named surviving catchers are red. Full-file result 18 pass / 8 fail. The extra failure is the existing interleaved-comment preservation case.
- Shared foreign-global-header refusal bypass: deleted detach case and the named both-CLI set-header catcher are red, with the separate single-CLI set-header case also red. Full-file result 23 pass / 3 fail. The paired cases fail at the writer assertion before their later verifier assertions, which is sufficient to establish these exact named cases detect this defect.
- Both defects' intact before and after controls pass all 26 original cases. No title filter, skip, stub or changed expectation is used. The first, unaccepted trailing-space attempt left two required cases green, so it was replaced with the captured indentation defect and is explicitly not used as their proof.

Kept results, all read back with `akrogon log` (paths relative to this leaf):

| Result | Kept log |
|---|---|
| `check repair-setup: 0` | `implementation/check-repair-setup-1796549668223-3476904.log` |
| `check repair-csp-bytes-before: 0` | `implementation/check-repair-csp-bytes-before-1796549693161-3482332.log` |
| `check repair-csp-bytes-red-final: 1` | `implementation/check-repair-csp-bytes-red-final-1796549734306-3516607.log` |
| `check repair-csp-bytes-after: 0` | `implementation/check-repair-csp-bytes-after-1796549742354-3519630.log` |
| `check repair-csp-conflict-before: 0` | `implementation/check-repair-csp-conflict-before-1796549743160-3520277.log` |
| `check repair-csp-conflict-red: 1` | `implementation/check-repair-csp-conflict-red-1796549770643-3528617.log` |
| `check repair-csp-conflict-after: 0` | `implementation/check-repair-csp-conflict-after-1796549785186-3536883.log` |

The intentionally red runs above are proof, not unexplained check failures. No paid/live operation ran. Dependency preparation used the configured frozen setup under the install lock.

### F4 — all final states and counts reconciled

Checked all 99 files using the accepted actual AST inventory and the source diffs from the original reviewed base. The five stale labels were check-slot-scratch-run, csp-headers-freshness, state-fixtures, pretool-personal-browser and rerun-named-failures. The first three only reorder restored original cases. The last two are byte-identical to the base. All five are now kept. The actual parameter/driver-list cuts in conditional-consumer, family-artifact, family-secondary-conflicts, slot-render and recording-driver-cleanup remain trimmed. This searches the entire defect class rather than treating zero literal deletions alone as proof that no instance was cut.

Old final file counts: 12 deleted / 38 kept / 49 trimmed. Correct counts: 12 deleted / 43 kept / 44 trimmed. The deleted fixture folder has 11 files, not 12. Inject-context's final deletion count is 25, not 26. Literal totals stay 704 = 282 deleted + 422 kept.

The same search found five false extra instance records: two unchanged embedded fixture cases in rerun-named-failures, the unchanged passing sibling fixture in parallel-selftest-exit, and already-inventoried literal cases in csp-build-materialization and thin-composition-gates. Removed only these duplicate/false accounting rows. All 704 literal-case records and all four genuine consolidated parameter-instance rows remain, giving 708 rows. No test case or recorded cut choice was changed by this correction.

Before correction: `check repair-record-before: 1`, `implementation/check-repair-record-before-1796549770908-3530452.log`, names all stale states, extra rows and incorrect tables. After correction: `check repair-record-final: 0`, `implementation/check-repair-record-final-1796549930425-3572216.log`, reconciles all states and counts. Final existing-validator proof: `check repair-report-final: 0`, `implementation/check-repair-report-final-1796549930698-3572205.log`: empty probe red 1, dropped-row probe red 1, complete report green 0 with 708 rows / 99 sections / 44 trimmed / 43 kept / 12 deleted. These logs were read back with `akrogon log`. The one-off reconciliation source is captured in the final audit, then removed with the scratch files. No permanent checker was added.

### Verification and cleanup

`check repair-final-audit: 0`, `implementation/check-repair-final-audit-1796549958306-3575768.log`, read back with `akrogon log`, verifies every candidate/catcher's exact pass/fail reference in all corresponding captures, the intact input hashes in both repositories, restored-empty product/test diffs, unchanged branch head and clean working tree. It records both source patches and the one-off reconciliation command source. It then removes this seat's entire scratch directory and checks absence: `/var/tmp/akr-1000/6855/39f7690b/b-repair-csp-muohnsta`. Earlier seats' scratch directories were neither reused nor removed.

Invoked `akrogon verify` on committed head `f8357ed05adf181fed4d0874c65de03cf7ad2e8e`: exit 0, `reuse receipt 4abf16da-5b9b-4204-863c-de992c865169 tree=01f3739fbd4ce8f345d81975e66d6a9b9c8818e4`. The current-head setup/cheap logs and their green result were already read and accepted in the preceding review entry. The 542-pass leaf proof and 6,309-pass hooks proof also remain valid: neither their test/product inputs nor helpers, fixtures, configuration or lockfiles changed. Only artifact records and temporary proof inputs changed, and their current proofs pass above. No merge-check command was run.

No reusable Nit remains, so no lesson entry is owed. Ready for the command-owned merge.

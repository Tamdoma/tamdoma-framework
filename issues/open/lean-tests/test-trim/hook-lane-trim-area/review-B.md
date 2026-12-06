# Review B — hook-lane-trim-area

Date: 2026-12-06. Slot B, initial check.review, implement: inline.
Verdict: **fix**.

## Reviewed state

- Reviewed base: `b3ea2a1b63896a34d164f9e673c0627acc233fbd`.
- Reviewed head: `923e4bebbf43b38e16a96ff192a91756381c4a00`.
- Opening implementation base: `d1eb01fc7788c92a819d1233239da5fef38db45c`. Reviewed the complete leaf diff against the handed-off base, the brief, design, plan including D1–D15, implementation report, affected module contracts, hooks AREA and reference index, installed standing design, lifecycle rules and ponytail.
- Diff: nine modified test files, nine deleted fixture files, 41 inserted and 1,163 deleted lines. No product-code change, new test file, AREA.md change or lesson removal.
- All 49 design-listed files have report sections. Rows total 886: 820 keep and 66 delete. The section set agrees with the design. This confirms section membership and arithmetic, not the missing full live-inventory validation in F3.
- No documented behavior changed. The hooks AREA commands remain applicable. The URL-rule-local fixture has no surviving tracked reference. No AREA file is in the diff, so the changed-AREA path-list check does not apply.
- No covered operation, paid session or outside write was launched. No operator action is required.

## Verification evidence

Read the implementation's setup and cheap logs with `akrogon log`. The report records both green. The checked commit `a02874cfdb` and reviewed head have the identical tree `645f05d8ad25637de59368ff066c3b99a75f2653`, independently confirmed below. Accepted this existing configured-check evidence, without repeating the suite. Cheap does not replace the missing criterion-specific runs in F3.

Read `implementation/fwr-starved-before-red.log` and `implementation/fwr-starved-after-green.log` with `akrogon log`: before 11 pass / 2 timeout failures, after 13 pass / 0 fail. The after F3 case takes 41,837.81 ms, beyond its old 30-second budget. The changed file contains only ten 30,000 → 120,000 timeout changes. This supports the reported cause fix and retains every case and assertion.

Independent read-only audits, each read back with `akrogon log`:

- `check review-B-audit: 0 implementation/check-review-B-audit-1796565280391-1573043.log` — report counts, section membership, catcher references, complete changed-path/trailer membership, evidence-file inventory and missing sweep records.
- `check review-B-source-trace: 0 implementation/check-review-B-source-trace-1796565479245-1617837.log` — destructive staging caller, surviving mapper assertions, duplicated clean-fixture calls, unchanged protected/C surfaces and tracked fixture sizes.
- `check review-B-receipt-tree: 0 implementation/check-review-B-receipt-tree-1796565531083-1625112.log` — checked and reviewed trees identical.

Paths above are relative to this leaf. These are inspection records, not test-suite runs. No new failing configured check was encountered, so no known-red procedure was needed.

## Fixes

### F1 — Data-preservation test deleted without the required risk plant

Source: the real composition capture CLI's `stage10()` calls `stage10Inputs(ROOT)` at `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts:299`. That helper removes existing recording contents and recursively deletes entries under `stage-10/inputs`, explicitly preserving committed `page-data/` and `composition.json` at line 121.

The deleted `stage10Inputs resolves every staged input under the worktree recordings dir and keeps committed page-data` case asserted that those committed inputs were neither newly created nor overwritten, including byte equality for composition and both page-data files. Report line 125 calls this non-risk harness machinery whose breakage is loud. That is contradicted by the actual destructive cleanup and the deleted preservation assertions: an incorrect preservation predicate deletes committed recording inputs before the later capture fails.

Consequence today: a data-loss-area deletion has no candidate/catcher plant record. The report's “0 risk:yes, 0 plant rows” cannot establish criterion 2. This does not claim that the current helper is broken.

Required: redo this risk judgment with the destructive caller as evidence. Supply the criterion-2 plant/control record proving a named surviving catcher of this preservation failure, or retain the protection if no catcher exists. Reconcile its row and trailer with that result. Brief criterion 2 and plan D5 apply regardless of the helper being test infrastructure.

### F2 — Area sweep incomplete, including an oversized owned survivor

Source: the area folders, custom runners and three named double-run script lines remain on the reviewed tree. Report line 1148 discusses only the deleted URL-rule-local folder and whether serial script lines name trimmed files. It supplies no item verdicts, shared-reader map, runner/stamp audit, double-run judgments or size-audit result required by criterion 5. The three script names and the named helper runners do not occur anywhere in the report.

Concrete current failure: `.claude/hooks/tests/fixtures/url-rule-national/transcript-child.jsonl` is **619,518 bytes**, exceeding 524,288 bytes. Its direct surviving test reader is this leaf's `url-rule.test.ts` at lines 36 and 43–45. No waiting reader or exception report to verify-area-collapse is recorded. The source-trace log additionally lists oversized finished-site-review and video-intake transcripts; determine their ownership and outside readers rather than assuming either retention or deletion.

Consequence today: criterion 5's sweep and size bound are unmet, and verify-area-collapse receives neither the required decisions nor an exception handoff.

Required: complete the scoped per-item fixture, custom-runner, proof-runner and package-script judgments, including `validators:verify-render-coverage-fixtures`, `test:cast-draft-changelog` and `test:satellite-network-blueprint`. Keep the protected hygiene cases. Trace shared readers, remove unread owned data, satisfy the size bound or its permitted waiting-reader exception, and keep the required before/after reader results. This requests the existing brief/design scope, not a wider fixture cleanup.

### F3 — Planned criterion proofs have no preserved runs

Source: report lines 7 and 1144–1146 claim baseline, final 49-file, post-rebase hot-tier and per-trim green runs, but put their logs in the prior seat's scratch rather than naming preserved evidence. Before B's audits, this leaf's implementation folder contained only the setup/cheap logs, the two forced-timeout logs, the patch, report and row-generation/extraction helpers. No per-trim proof logs or full inventory/count validation output are preserved.

The planned D12 final record validation and its two forge-red probes have no recorded execution. The present helper scripts emit rows or extract runtime titles; neither performs that final validation. The criterion-8 trailer generation/comparison invocation is also unrecorded. B independently confirmed trailer membership, but that does not prove the required script-generation history.

Consequence today: the report's claimed per-file test outcomes and current case-inventory reconciliation cannot be checked, and the planned criteria 1/7/8 evidence is absent. A green cheap receipt does not run the trimmed hook files and cannot substitute for these proofs.

Required: recover eligible preserved output if it exists, otherwise run the missing current per-trim proofs and the planned one-off record validation through `akrogon run-check`. Preserve the exact commands, results, inventories/counts and final validation's forge-red/green evidence. Record the actual trailer generator invocation or regenerate the required trailers by script. Keep the existing accepted timeout and configured-check evidence where inputs have not changed. No new permanent test or proof runner is requested.

### F4 — Redundancy evidence does not establish the deleted behavior

Source: report line 421 calls `LOCAL templates exit 0: every template row resolves` a “strictly weaker duplicate” of the per-row template cases. The surviving cases explicitly accept `resolved || refused` at `map-unit-types.test.ts:137` and accept nonzero exit with `UNMAPPED_IA_PAGE` at line 141. The deleted case required exit **0** for both real LOCAL architecture templates.

Consequence today: the cited catcher permits the exact refusal the deleted case rejected. The deletion's recorded premise is false, and complete resolution of the shipped LOCAL template rows loses its stated proof. This is a contradiction in the recorded choice, not a preference for a different test layer. The real source is the shipped architecture templates run through the production mapper CLI, not an invented input.

The same report also cites the `lbw: "Local anchor:"` case as catcher for all ten nbw/ecom prefix deletions, including eight cases using other prefixes. The corresponding four other lbw prefix cases do survive, but the currently named Local-anchor case does not exercise those prefixes.

Required: redo the mapper deletion judgment against the actual allowing/refusing assertions, retaining it unless an actual survivor proves both LOCAL templates resolve. Correct each prefix row to name its actual surviving same-prefix catcher. Brief criterion 1 and design's same-failure redundancy requirement apply. The model judgment belongs to its writer under the repair split.

### F5 — Required counts are incomplete and contradict the report's own rows

Source: report line 1147 says “6 files trimmed”, lists seven names and says 42 files are unchanged. Its own sections instead contain **8 kept-trimmed files and 41 kept files**. Map-unit-types is missing from that summary. One of the 41 kept files also has the timeout-only change, so distinguish case disposition from byte-unchanged files.

Consequence today: criterion 7's required accounting is incorrect. There are also no kept/trimmed/deleted fixture and script-line counts with explicit zeros. The diff has nine deleted fixture files in one folder, which is not the same count as one deleted fixture file.

Required: compute the file/case/fixture/script-line totals from the reconciled records and actual diff, state the counting units, include zeros and remove the contradictory totals. The independent audit establishes the current row arithmetic, not the final totals after other repairs.

### F6 — Retained no-H1 case duplicates the surviving clean-fixture proof

Source: `check-writing-pages.test.ts:71–76` already runs `checkWritingPages(fixture(name).input)` and expects no findings for lbw, nbw and ecom. The retained `no H1 rule > the passing fixtures carry no # H1 line and pass` at lines 106–110 repeats those same three fixture constructions and checker results.

Its only additional assertion inspects the static fixture page for absence of a `# ` line. Report line 258 presents it as proof of the retired-rule removal. That does not give the duplicated runtime checks an independent outcome, and the fixture-content pin itself is not a named allowed keep outcome. The report does not weigh the three existing clean-fixture catchers when keeping this row.

Consequence today: the normal hooks:selftest repeats the same clean-input behavior while criterion 1's keep-rule audit leaves a concrete redundant case behind. The design explicitly requires every redundant case to go, with the reviewing seat's read as proof for non-risk cases.

Required: redo this keep judgment using the three named existing passing-fixture cases. Remove the redundant case unless its writer identifies a distinct allowed outcome from the actual assertions and evidence. If removed, update the four deleted H1-case rows that currently cite it to their actual surviving catchers. Do not add a replacement test. This recorded choice also belongs to its writer.

## Plan, protections and scope judgment

D1/D2/D4/D5/D6/D7/D8/D9/D10/D11/D13/D14/D15 are consistent with the brief/design in scope. D3/D12's record structure is a function check, not an automated judgment of the keep decisions. The recorded-run proof form is appropriate. The findings concern missing execution or contradicted inputs to those decisions, not a demand for permanent tests.

The R-tier timeout commit is first in the leaf history. The grouped trim commits exist. Batch-scripts, review-copy-edit and scratch-writer-isolation are byte-unchanged. All fixture-weave cases remain, with only timeout changes. Family-resolver's deleted markerless-404 case repeats the same fixture/error assertion of its named surviving parameterized negative case. URL-rule-local's stale skipped cases and orphan fixture have a traceable deletion reason. No newly added test file requires a new-file justification.

No separate Nits or Operator actions.

## Test-Change trailers in base..HEAD

All 18 changed test/fixture paths have a trailer. No added test file or ledger waiver applies. The timeout trailer cites the observed forced-cause failure, and the URL-rule-local trailers cite the orphaned skipped recording. The trim trailers correctly point to the leaf's verdict report as their source, but that source needs F1/F4/F6 corrected before those decisions are accepted. F2/F3/F5 remain criterion failures independently of trailer membership.

```text
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/README.md DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/handoff.json DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/info.md DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/meta.json DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/output/ia.md DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/output/log.md DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/output/navigation.md DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/result.json DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/fixtures/url-rule-local/transcript-child.jsonl DELETE — hook-lane-trim-area: orphaned fixture sweep, only readers deleted in this area
Test-Change: .claude/hooks/tests/website-writer-context.test.ts TRIM — hook-lane-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason), verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/url-rule.test.ts TRIM — hook-lane-trim-area: 21 cases removed under the 2026-12-05 keep rule (no keep reason), verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/map-unit-types.test.ts TRIM — hook-lane-trim-area: 1 case removed under the 2026-12-05 keep rule (redundant), verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/check-writing-pages.test.ts TRIM — hook-lane-trim-area: 14 cases removed under the 2026-12-05 keep rule, verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/finished-site-review.test.ts TRIM — hook-lane-trim-area: 24 cases removed under the 2026-12-05 keep rule (no keep reason), verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/family-resolver.test.ts TRIM — hook-lane-trim-area: 1 case removed under the 2026-12-05 keep rule (redundant with a named surviving case), verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/recording-driver-inputs.test.ts TRIM — hook-lane-trim-area: 3 cases removed under the 2026-12-05 keep rule (no keep reason), verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts TRIM — hook-lane-trim-area: 1 case removed under the 2026-12-05 keep rule (no keep reason), verdict rows in implementation/report.md
Test-Change: .claude/hooks/tests/fixture-weave-recorder-repair.test.ts FLAKY-CAUSE-FIX — hook-lane-trim-area criterion 3: timeout budget undersizing caused 30s null-exit timeouts under lane saturation (kept merge logs + forced-cause reproduction in implementation/report.md); no case expectation changed
```

## Verdict

Fix. Request check.repair. No code, tests, plan, design or implementation report edited in this review.

## 2026-12-06 check.repair — routing before edits

Start head remains `923e4bebbf43b38e16a96ff192a91756381c4a00`, tree clean. No merge-exit fields or operator actions.

- F3: B owns the missing captures and function-only record validation using the existing Bun/Python tools. Run the existing 49 files serially, each in its own `bun test --isolate --timeout=60000 ./<path>` process, preserving output. This is the report's existing command and case scope, with no test changed, added, skipped or filtered. Final sweep-record validation depends on A's F2 decisions.
- F4 prefix references: B owns this mechanical correction to existing report references. The keep/delete choices remain unchanged.
- F5: B corrects the current file/case arithmetic and concrete diff counts. Final fixture/script disposition totals depend on the missing F2 scope/verdict records, which B cannot invent in place of their writer.

### Handed to A

- F1: recorded risk/deletion choice. The cutting writer must redo it with the destructive staging call and preservation assertions as evidence, then provide its required plant or retain the case.
- F2: missing fixture/runner/script ownership and keep/delete choices, and the fixture changes those choices require. These are recorded model choices under the plan, not missing test-running machinery. The existing runner/interpreters can execute their proofs.
- F4 mapper deletion: recorded redundancy choice contradicted by the survivor's allowing assertions. A must redo that choice and any resulting test edit.
- F5 final sweep totals: depends on A's F2 ownership/keep decisions. B will fix independently knowable counts before handoff.
- F6: recorded keep/redundancy choice. A must redo it against the three existing clean-fixture cases, including dependent catcher rows if it removes the case.

### B's report edits

- F4 reference part repaired: the eight deleted nbw/ecom cases for Internal anchor, Anchor, TODO and Note to editor now each cite the existing lbw case for that same prefix. Before, all eight cited Local anchor. Source: the unchanged `PREFIXES` loop in `check-writing-pages.test.ts:79–88`. No test or verdict changed.
- F5 arithmetic part repaired: replaced the contradictory “6 files trimmed ... 7 files ... 42 unchanged” line with 8 kept-trimmed and 41 kept, including map-unit-types. Of the 41 kept files, 1 has timeout-only edits and 40 are byte-unchanged. Added an explicitly scoped table: 886 base cases, 66 removed, 820 surviving, 9 deleted fixture files in 1 folder, 0 added/modified fixture files and 0 package-script line changes. Retained fixture/script totals remain open with A's F2 inventory, not represented by the diff-only zeros.

These are lifecycle-artifact edits outside the code worktree, so they have no branch commit. Their before values are preserved in this initial review and their after values in `implementation/report.md`. Proofs run against unchanged branch content. No suite is needed to validate a report count/reference correction.

### B's completed evidence and handoff

F3's missing case/trailer evidence is now preserved. B used the existing runner and the planned one-off Python function check, not a new permanent test or runner.

| Record | Result | Kept output |
|---|---|---|
| Current 49 design-listed files | Exit 0; 820 pass, 0 fail, 0 skip; exact case-row reconciliation | `implementation/check-repair-B-current49-1796566710107-1733135.log` |
| Base eight case-trimmed files | Exit 0; actual before titles reconcile every kept/deleted row for those files | `implementation/check-repair-B-base8-1796566599093-1833625.log` |
| Initial case-record function check | Exit 0; 49 file sections, 820 keep / 66 delete; empty and dropped-row probes rejected | `implementation/check-repair-B-record-validation-1796566729744-2254584.log` |
| Final check after report metadata edits | Exit 0; same results, final checker source preserved, no content diff from reviewed head | `implementation/check-repair-B-record-final-1796566820373-2269892.log` |
| Script-generated trailers | Exit 0; source and 18 generated trailers preserved | `implementation/check-repair-B-trailer-generator-1796566634345-2230103.log` |
| Generated trailer commit | Exit 0; `0485ff4f7d3a03029705b1b6beb3fc49b08aeb1e` | `implementation/check-repair-B-generated-trailer-commit-1796566743729-2255302.log` |
| Cleanup and absence | Exit 0; scratch worktree absent/unregistered and scratch scripts/manifests removed | `implementation/check-repair-B-cleanup-1796566837378-2270982.log` |

Every output was read back with `akrogon log`. Each command printed its corresponding `check <label>: 0 <path>` receipt. The two test commands initially waited for shared-workflow-trim-area's land lock, then completed normally. No abandoned capture or red test run occurred. No paid launch or external write occurred. Both owned hc program terminals were removed after exit.

Exact test invocation in both runs: `bun test --isolate --timeout=60000 ./<path>`, serial processes via `xargs -r -n 1`, with no title filter. The current manifest came from the 49 paths enumerated in design.md. The before manifest contained the eight files whose report sections have delete rows. Setup ran first in each worktree using `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. The before worktree was detached at `b3ea2a1b63896a34d164f9e673c0627acc233fbd`, created under this seat's TMPDIR, and removed by EXIT cleanup. The 40 untrimmed cold files are byte-identical to base. The timeout-only file retains its same 13 cases and already has accepted cause evidence, so a second base run of unchanged inventories was unnecessary.

The final Python invocation was `python <seat-scratch>/validate-record.py <leaf> <current49-log> <base8-log>`. Its complete source is in the final-check log and its temporary file was deleted after completion. It checks record/function properties and actual runtime case inventories. It neither judges reason wording nor chooses keep/risk/redundancy outcomes. The deliberate record breaks were an empty record and removal of one real case row. Final sweep-record validation is still part of the missing F2 sweep, not claimed green here.

The F3 commit carries the exact message the recorded generator wrote, with all 18 per-path trailers. It changes no file: the reviewed head and new head both have tree `645f05d8ad25637de59368ff066c3b99a75f2653`. Thus the just-recorded tests and accepted configured-check evidence retain their content inputs. No product/test/fixture code was edited by B, and no new test needs a deliberate product break. The initial forced-timeout red/green evidence remains accepted.

Remaining work for A is exactly the `Handed to A` list above: F1, F2, F4's mapper choice, F5's F2-dependent final totals, and F6. F4's eight prefix references and F5's independent arithmetic are repaired. A must update/rerun the affected proofs after its own changes and finish the full sweep record. No operator actions or separate Nits remain.

Final B head: `0485ff4f7d3a03029705b1b6beb3fc49b08aeb1e`. Worktree clean. No branch refresh occurred. Request `check.fix --slot B`; no `akrogon verify` was run because this is a check.fix handoff, as the repair rule requires.

## 2026-12-06 check.review — re-check after round 1

Verdict: **fix**. F1, F4 and F6 are resolved. F2, F3 and F5 have the remaining defects below. No new unrelated finding is opened.

### Reviewed repair and refresh

- Previous B handoff: base `b3ea2a1b63896a34d164f9e673c0627acc233fbd`, head `0485ff4f7d3a03029705b1b6beb3fc49b08aeb1e` (content-identical to the initial reviewed head).
- New base: `f956524bd72d45a98939780177030eda6d566a4e`. New reviewed head: `c7eb0f15884f18aa74a0a3efbe36eaa5a9424f7d`. Worktree clean.
- Independently ran `git range-diff --no-color b3ea2a1b63896a34d164f9e673c0627acc233fbd..0485ff4f7d3a03029705b1b6beb3fc49b08aeb1e f956524bd72d45a98939780177030eda6d566a4e..c7eb0f15884f18aa74a0a3efbe36eaa5a9424f7d`. `check review-B-round1-range: 0 implementation/check-review-B-round1-range-1796569204188-3692854.log`, read back during this pass. All eleven earlier commits pair unchanged. Only three commits are added: `a7220c1491`, `087ed37b12`, `c7eb0f1588`. Reviewed these and the new report/validator, not main's commits as repairs.
- Repair content changes four files: recording-driver-inputs, map-unit-types, check-writing-pages and the national transcript. No product module, AREA file, new test file or lesson removal. Reopened hooks AREA and the reference index. No documented product behavior changed.

### Accepted repairs and proof

F1: the original preservation case and its helpers are restored. Its reason now weighs the destructive real capture caller, and the case is retained as data-loss protection. No deletion plant is owed for that restored case. The current kept run has 6 pass / 0 fail.

F4: the complete-LOCAL-resolution case is restored; map-unit-types.test.ts is now byte-identical to the new base. The current run has 19 pass / 0 fail. The eight prefix references corrected by B remain correct and their surviving cases remain present.

F6: the duplicate no-H1 clean-fixture case is removed, with its dependent rows redirected to the surviving clean-fixture proof. The actual three clean-fixture cases remain. The current run has 35 pass / 0 fail. Accepted the redone choice on these inputs.

F2's size part: national transcript is 384,344 bytes, under 524,288. Its metadata and IA files are unchanged. The preserved before run and current reader run both have 4 pass / 0 fail and 51 expectations. The design allows compaction of retained transcripts, so no fresh paid capture is needed.

Read with `akrogon log`:

- `implementation/check-checkfix-recording-driver-inputs-1796569115100-3650737.log`
- `implementation/check-checkfix-map-unit-types-1796569115853-3651201.log`
- `implementation/check-checkfix-check-writing-pages-1796569116447-3651732.log`
- `implementation/check-checkfix-url-rule-1796569116598-3652170.log`
- `implementation/check-d12-forge-empty-1796569135155-3657900.log` and `implementation/check-d12-forge-drop-1796569136024-3658703.log` (intentional red probes)
- `implementation/check-d12-green-1796569136697-3659383.log`
- `implementation/check-cheap-1796569100417-3578711.log`

These per-file runs postdate the latest repair commit. Accepted the current green configured-check evidence and the previous kept B evidence for unaffected behavior. The final cheap log shows the previously memory-killed lanes completing normally. No known-red cover is being used to waive a current red. No test rerun was needed in this review.

D12's green establishes case/section arithmetic (821 keep / 65 delete), not the correctness or completeness of the new sweep decisions. Its sweep check searches for six strings anywhere in the report, and its script count prints `kept=3-named-double-run-plus-others`. Neither proves the still-missing sweep/count outcomes below.

### F2 remains — script decisions use false sources, and the owned-file sweep is incomplete

The new script-line verdict at report lines 1276–1278 says validators:verify-render-coverage-fixtures runs batch-lane-fixtures.test.ts plus verify-render-coverage-fixtures.test.ts, then retains all three named script lines on that outside-reader rationale. This is contradicted by the current package.json:

| Script | Actual command |
|---|---|
| validators:verify-render-coverage-fixtures | `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` |
| test:cast-draft-changelog | `bun .claude/skills/cast-draft-changelog/test/run-fixtures.ts` |
| test:satellite-network-blueprint | `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` |

The claimed outside file `.claude/hooks/tests/verify-render-coverage-fixtures.test.ts` does not exist. The leaf-owned `scratch-root-inventory.test.ts:538` actually invokes the render coverage driver. The leaf-owned `scratch-writer-isolation.test.ts:86–97` invokes the other two actual drivers. These are the real same-driver comparisons the design/plan D14 require. A's three decisions never weigh those commands and instead depend on the nonexistent outside test. This is a contradicted fact in the redone choice, not a different preference about whether to retain a script.

The newly declared leaf-owned url-rule-national folder also still contains `output/navigation.md` and `output/log.md`. Its recorded sole reader, url-rule.test.ts, checks six named paths at lines 36–38 and reads only meta.json, transcript-child.jsonl and output/ia.md at lines 40–47. It neither lists that output directory nor opens the navigation/log companions. The new sweep gives these files no individual reader or retention verdict. A folder still having a reader does not establish that each owned file has one. The report's sole-reader/ownership conclusion therefore leaves the criterion-5 per-file sweep unfinished.

Real source/consequence: the framework verification lanes invoke the actual package commands above; the remaining owned recording files are shipped tracked test data. The repair leaves the required double-run audit based on a ghost reader and leaves owned outputs without a demonstrated surviving reader. This continues the original F2 gap in brief criterion 5.

Required: redo each named script decision using its actual command, corresponding protected hygiene case and any actual outside reader. Retain the protected hygiene cases whichever first-run decision is made. Complete the owned fixture-file sweep: remove unused companions with the existing before/after reader proof, or trace an actual surviving reader or binding exception. Any shared-folder deferral must likewise name a real file reader rather than a match on the module/route name. Do not infer the decision from a string count.

### F3 remains in the repair — new fixture trailer has no recorded script generation

The earlier B generator and content-empty commit cover the old eighteen paths. The repair newly modifies `.claude/hooks/tests/fixtures/url-rule-national/transcript-child.jsonl`, which is absent from that generated set. Its new Test-Change trailer exists and cites the size trim, but the report's criterion-8 account at line 1229 supplies a set-coverage check instead of a recorded generator invocation for this repair.

The D12 source only reads git log and checks for missing paths. That proves a trailer exists, not that it was written by script. It does not repair brief criterion 8 for the newly introduced fixture change. The original B-generated trailers and case-run evidence remain accepted; no rerun of those tests is requested for this gap.

Required: generate the current required per-path trailers by script from the diff and their cited records, preserve the invocation/output and place the generated text in the commit history. A content-empty trailer commit is sufficient. Do not change a test or rerun a paid operation for this record fix. Historical trailers for a subsequently restored file may remain in history; their presence is not itself a defect.

### F5 remains — final byte counts are wrong and retained fixture counts are absent

The new final tally says nine modified test files and forty byte-unchanged test files. The actual new-base-to-head diff has **eight** modified test files: seven case-trimmed files plus the timeout-only file. Map-unit-types is byte-identical to base, so **forty-one** of the forty-nine test files are byte-unchanged. The section totals of seven kept-trimmed plus forty-two kept are correct; treating the restored mapper as another modified file caused the byte-count error.

The repair still counts only changed fixture paths (nine deleted, one modified, zero added). It supplies no numeric retained fixture count for the sweep scope. `all other fixture files unchanged` and `3-named-double-run-plus-others` are not counts of the required retained fixtures/script lines. F2's new scope/deferral decisions need their counting units and totals recorded, not another diff-only substitute.

Real source/consequence: the final report's required accounting disagrees with the actual branch diff and still omits part of brief criterion 7. The validator computes section totals but does not compare the report's byte-count statement with the diff, so its green does not catch this repeated error.

Required: correct the byte totals to eight modified / forty-one unchanged, then compute the scoped fixture and script kept/deleted/trimmed totals after F2's corrected decisions, with deferred scope distinguished and zeros explicit. Fix the source of the repeated miscount rather than adding another contradictory summary.

### Repair Test-Change trailers

The preceding eighteen distinct source trailers remain paired unchanged by range-diff and are listed above. These five distinct trailers were added in the repair, completing the current history's list:

```text
Test-Change: .claude/hooks/tests/recording-driver-inputs.test.ts RESTORE — hook-lane-trim-area check.fix F1: data-loss protection of committed recording inputs retained, no surviving catcher exists (review-B)
Test-Change: .claude/hooks/tests/map-unit-types.test.ts RESTORE — hook-lane-trim-area check.fix F4: complete-resolution proof of shipped LOCAL templates, survivors accept refusal outcomes (review-B)
Test-Change: .claude/hooks/tests/check-writing-pages.test.ts TRIM — hook-lane-trim-area check.fix F6: redundant with the three passing-fixtures cases per review-B, verdict rows updated in implementation/report.md
Test-Change: .claude/hooks/tests/fixtures/url-rule-national/transcript-child.jsonl — compacted to compact tool-event content under the 512 KB test-data bound; reader test 4/4 pass before and after
Test-Change: .claude/hooks/tests/map-unit-types.test.ts TRIM — hook-lane-trim-area: whitespace-only correction of the F4 restoration, no case disposition change
```

The restore/duplicate/size citations correspond to the repairs and kept results inspected here. No new test file or ledger waiver applies. Coverage of the current changed paths passes; F3 concerns the missing generation evidence, not coverage. F2/F5 remain independently blocking.

One optional read-only audit command was queued behind emdash-trim-area's land. It never printed a run id or capture paths and had no child process. It was cancelled before launch to narrow its search, and its eventual exit 130 is not a test result. No proof relies on it and no abandoned run capture or created fixture exists to recover. Direct source traces and the completed range-diff/kept proof records above suffice for this review.

No code, tests, plan, design or implementation report edited in this pass. No covered launch, external mutation, paid activity, operator action or separate Nit. Request `check.repair --slot B --verdict fix` for the three remaining findings.

## 2026-12-06 check.repair — after round 1, routing before edits

Start head `c7eb0f15884f18aa74a0a3efbe36eaa5a9424f7d`, base `f956524bd72d45a98939780177030eda6d566a4e`, clean worktree. No merge-exit fields or operator actions.

- F3: B regenerates trailers for all current changed test/fixture paths from their latest cited records, records the generator and makes a content-empty commit. No product input changes or test rerun are needed.
- F5: B corrects the repeated byte-count error at its source, with the old count check red and corrected count check green. B records actual per-folder counts for A's currently declared sweep scope and the six named/custom-runner script entries, distinguishing owned/deferred scope. These are counts, not new ownership decisions. A must update them if F2 changes the scope or files.

### Handed to A

- F2: the script keep decisions and folder/file retention decisions are recorded model choices. Their writer must redo them against the actual three driver commands, their actual leaf-owned hygiene callers, and file-level readers. B does not select a replacement keep/delete verdict. The national navigation/log companions require a real reader or binding exception, or deletion with the existing reader proof. No machinery or operator access is missing.

Repeated F5 cause: the report subtracted the restored mapper from unchanged files even after it became byte-identical to base, while the validator computed only section states and fixture deltas. B will derive byte counts directly from the base-to-head tracked-path diff and scan for every remaining current occurrence of the mistaken totals. Prior dated snapshots remain historical records.

## 2026-12-06 check.repair B2 — results

Start head `c7eb0f15884f18aa74a0a3efbe36eaa5a9424f7d`, base `f956524bd72d45a98939780177030eda6d566a4e`. Final head `7cd5d7cf38a9e52f6064e82ac0c0f5900c7e8519`. The new commit is content-empty: the kept finish command's diff against the start head exits 0 and prints tree `40a648324c82af8c7171ab9adb18816545b68bb2`. Worktree is clean. No co-author trailer.

### F3 repaired

The recorded generator derives the current changed test/fixture paths from Git and takes each path's latest cited Test-Change description from the existing repair/verdict history. It emits eighteen trailers, including the newly compacted national transcript, and excludes the now byte-identical mapper. Commit `7cd5d7cf38` uses that generated message. This supplies generation evidence as required by brief criterion 8, beyond the previously accepted coverage check.

Before: the earlier generated set lacked the national transcript. After: the new generated set includes it and covers all eighteen current changed paths. Historical mapper trailers remain valid history, not current changes. The generator's source and full output are kept in `check repair-B2-generate-trailers: 0 implementation/check-repair-B2-generate-trailers-1796571418507-2599292.log`.

### F5 repaired for the current scope

Before: the active tally claimed 9 modified / 40 unchanged. The actual tracked diff was 8 / 41. The independent count command exits 1 with `COUNT_RECORD_RED` in `check repair-B2-count-red: 1 implementation/check-repair-B2-count-red-1796571418665-2189730.log`. After correction, the same count command reports 8 / 41 and `COUNT_RECORD_GREEN` in the finish log below.

The existing validator now compares the active byte totals against the actual base-to-head file diff instead of inferring them from case dispositions. It also computes numeric script-entry totals instead of printing the old placeholder. The search for other active instances found only the corrected tally. Prior dated snapshots are historical. The report now records all 22 currently declared fixture roots: owned/orphan totals are 18 base, 9 deleted, 9 retained (8 unchanged, 1 modified), 0 added. Shared/deferred totals are 7,042 base/retained/unchanged, 0 modified/deleted/added. Six scoped script entries are base/retained/unchanged, 0 modified/deleted/added. These count A's existing scope labels and do not approve F2's choices. A must refresh the counts after any F2 changes.

The validator's base inventory now lives in `implementation/base-inventory.json`, reconstructed from the already kept B current49 and base8 logs, not another seat's scratch directory. Verification matches all 49 design files and 886 base cases. Source and verification are kept in `check repair-B2-preserve-inventory: 0 implementation/check-repair-B2-preserve-inventory-1796572605374-286217.log`.

Final record proof: `check repair-B2-finish-records: 0 implementation/check-repair-B2-finish-records-1796572605646-671718.log`. It preserves the validator source, verifies the inventory, rejects the empty and dropped-row probes with exit 1 each, then passes the unchanged full report: 49 sections, 821 keep / 65 delete, 8 modified / 41 unchanged, six script entries and all changed paths trailer-covered. The independent count command passes, then the generated-message commit and unchanged-tree proof pass. Every cited log was read back with `akrogon log`. Intentional red probes are not known-red waivers.

The report, validator and durable inventory are leaf artifacts outside the worktree and require no branch-content commit. No product file, test case, helper, fixture, config or lockfile changed in B2. Accepted current test/configured-check evidence remains applicable. No full-suite or paid rerun was needed, and no `akrogon verify` runs for this check.fix handoff. Plan/design unchanged. No external operation, created external resource, operator action or new Nit.

### Handed to A

- F2 remains a recorded model-choice repair. Redo the three script decisions using their actual commands and the protected scratch-root-inventory/scratch-writer-isolation hygiene callers, keeping those protected cases. Complete the fixture-file decisions, including national output/navigation.md and output/log.md, using actual surviving readers or a binding exception, or deletion with the existing before/after reader proof. Shared deferrals likewise need actual file readers. Refresh the numerical scope counts and script-generated trailers if those decisions change files or scripts. No machinery or operator access is missing.

Both pending checks completed with receipts before cleanup. B2's scratch directory was removed and its absence checked. The three B2 HC program terminals were removed after their results were collected. No temporary helper remains from this pass. Request `check.fix --slot B` for F2 only.


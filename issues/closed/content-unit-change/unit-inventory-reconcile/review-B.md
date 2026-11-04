# Review B: unit-inventory-reconcile

Date: 2026-11-03
Phase: check.review (initial, blind)
Base: `e9c38efadb2057b2a565df0aacf99289a03a387c`
Reviewed head: `d8183e6d0ffa98448b5abb90f97b84b20966a359`
Verdict: **fix**

## Fixes

### F1 [P1]: Do not overwrite the review baseline at Exit

Location: `.claude/skills/write-review-copy/subroutines/lanes/website.md:32`.

Realistic source: the website review worker follows this lane's Process and Exit commands. Process step 2 performs the review, then Exit now runs `record` immediately before `check`, writing to the same `.before.json` that SKILL.md step 3 recorded before edits.

Consequence today: the Exit command replaces the original structure with the edited structure. A changed title, approved span or section marker can then pass its own comparison. This affects selected and whole-directory reviews. It contradicts the parent skill's record-before-review/check-after-review contract and criterion 4's instruction consistency.

Evidence: `check review-b-findings-proof: 0 implementation/check-review-b-findings-proof-1793716563295-1083739.log` (read back with `akrogon log`). The real CLI detects a changed title with the original baseline (`check: exit=1`, `REVIEW_EDIT_FINDING frontmatter_changed`). Executing the lane's two Exit commands then yields `record: exit=0`, `check: exit=0` on that same changed page. The log also quotes the actual lane instructions that supply this command order. This is a documentation-command defect, not a claim about an observed model run.

Required correction: record the selected structure once before edits, and leave only the comparison at Exit. Keep the same selection on both operations. Before/after instruction evidence plus replay of the real command order is sufficient. Do not add a prose-wording test.

### F2 [P1]: Pass added ids into spec extraction

Locations: `.claude/skills/write-content/subroutines/targeted/apply-change.md:32`, `prep/extract-unit-specs.md:103`, `prep/init-manifest.md:78`.

Realistic source: the documented lifecycle handoff carries separate `retire_unit_ids`, `add_unit_ids` and `rewrite_unit_ids`. For the brief's a/b/c-to-a/c/d change, those fields naturally contain `[b]`, `[d]` and `[a]`. The prep route executes extract-unit-specs before init-manifest. Extraction selects only `rewrite_unit_ids` and expressly forbids writing other specs. It declares no `add_unit_ids` input, and no route instruction says to include those ids in its selection.

Consequence today: extraction re-specs a but never creates d's spec. Init-manifest then calls reconcile with `--add [spec_path]/d.yaml`; reconcile reads that file at `batch-lane.ts:688` and refuses because it does not exist. If an add-only handoff omits `rewrite_unit_ids`, extraction instead lacks the instruction to enter Rewrite Mode. The command-level fixture supplies d's spec directly, so its green result does not exercise this route gap. This fails criterion 4's explicit requirement that apply-change handoff, extraction of adds and init-manifest agree.

Evidence: `check review-b-findings-proof: 0 implementation/check-review-b-findings-proof-1793716563295-1083739.log` quotes each producing/consuming instruction and the field trace. `check review-b-final-audit: 0 implementation/check-review-b-final-audit-1793716593252-1095729.log` shows the real `--add` file read. Both logs were read with `akrogon log`. No model-output claim is made, consistent with the design's stated recording limit.

Required correction: explicitly define how prep supplies the union of added and rewritten ids to extraction, including an add-only change, while keeping the existing rewrite mark and retire selection consistent. This needs instruction correction within the current route, not new phase machinery.

## Verification

- Reviewed the brief, binding design, complete plan/checklist, implementation report, changed code and instructions, skills area/index, parent review workflow, batch dispatch and outcome-transfer consumers. No `AREA.md` or lesson-list file changes occur in this diff. No peer review was read and no code was changed or committed.
- Reused the report's current-head proofs after reading their kept logs. Criterion 1/2: `check reconcile-tests: 0 implementation/check-reconcile-tests-1793716355267-923492.log`, 7 passing cases. Criterion 3: `check review-selection-tests: 0 implementation/check-review-selection-tests-1793716355506-924746.log`, 3 passing cases. Criterion 4's six planned instruction suites: `check instruction-checks: 0 implementation/check-instruction-checks-1793716342962-917538.log`, 99 passing cases. The code-level cases pass, but do not negate F1/F2's instruction defects.
- Read the planning red logs: `check reconcile-tests: 1 implementation/check-reconcile-tests-1793715364186-338784.log` (7 fail because reconcile is absent), and `check review-selection-tests: 1 implementation/check-review-selection-tests-1793715367447-345804.log` (2 fail, 1 pass before selection support). These establish red-before implementation. The final green runs follow the latest test correction and all relevant implementation/doc changes. No planned command was skipped, filtered or disabled, and no proof-command correction is recorded.
- Read `check cheap: 0 implementation/check-cheap-1793716374790-926434.log`, the configured check kept by the report's green `akrogon verify` for the reviewed head. The log identifies that exact base/head. No full suite rerun was needed on the unchanged head, and no merge check was run by this seat.
- Before the additional real-CLI diagnostic, ran the configured dependency setup under its install lock: `check review-b-proof-setup: 0 implementation/check-review-b-proof-setup-1793716517046-1036116.log`. The diagnostic used only a temporary local fixture and removed it. An initial stdin-based diagnostic invocation produced no output and is not counted as proof; the cited file-based invocation contains the actual observations.
- `check review-b-final-audit: 0 implementation/check-review-b-final-audit-1793716593252-1095729.log` confirms the reviewed head and clean worktree, lists all nine changed files, and shows no runner/config/lockfile changes. No grants, live services or model launches were used.

## Test-Change trailers

The only `Test-Change:` trailer in `e9c38efadb2057b2a565df0aacf99289a03a387c..HEAD` is in `511b8e59772f86ac602858cee58600829471b329`:

> Test-Change: .claude/hooks/tests/batch-lane-reconcile.test.ts wrong expectation corrected per brief criterion 1: reconcile deletes b's page and spec; the added unit's page is written by the later rewrite dispatch

Accepted: the brief assigns page writing to the later `rewrite --units` dispatch. Removing the unrequested added-page stub and changing its false expectation to absence matches that source. The test still asserts deletion of b's page/spec, retention of a/c, d's spec batch, and real create/rewrite dispatch of a/d. The path matches `src/test-files.ts` in the installed akrogon repository. Both test files are additions relative to the base; no other old-test modification needs a trailer.

## Nits and operator actions

None held. F1 and F2 are doable instruction fixes. No operator action is required.

## 2026-11-03 check.repair

Repair base: `d8183e6d0ffa98448b5abb90f97b84b20966a359`.
Repaired head: `1c9d1c47d0cc044b4b53a8a331f330821a05b889`.
Disposition: all Fixes from both initial reviews repaired. No handoff to A or operator action remains.

### B-F1 repaired

Commit: `e3210b134f22c9344338679b2644b28992b2692e`.

Before: website Exit ran `record` followed by `check`, overwriting the pre-edit baseline. After: the lane sends selection to the parent skill's Step 3 record before editing, and Exit runs only check.

Before evidence remains in `check review-b-findings-proof: 0 implementation/check-review-b-findings-proof-1793716563295-1083739.log`: the old Exit accepted a changed title. After evidence: `check repair-b-instruction-proof: 0 implementation/check-repair-b-instruction-proof-1793716850294-1283037.log` executes the corrected Exit command from the actual lane file. It reports `REVIEW_EDIT_FINDING frontmatter_changed`, exits 1 for that invalid edit, and confirms the original baseline bytes remain intact. The diagnostic succeeds because the invalid edit is now rejected.

### B-F2 and overlapping A-F1 repaired

Commit: `1c9d1c47d0cc044b4b53a8a331f330821a05b889`. These two findings describe the same extraction-selection defect and share this repair.

Before: extraction triggered Rewrite Mode only for `rewrite_unit_ids`, never selected separate add ids, and could run full extraction for a retire-only delta. After: extraction declares both delta inputs, enters Rewrite Mode for any of the three fields, and selects the union of rewrite/add ids. A retire-only change skips all extraction steps and writes no files. Init-manifest uses an empty rewrite mark when that list is absent. The skill's input description agrees with the subroutine route.

Before/after evidence: `check repair-b-scope: 0 implementation/check-repair-b-scope-1793716720363-1140680.log` records the old instructions; `check repair-b-instruction-proof: 0 implementation/check-repair-b-instruction-proof-1793716850294-1283037.log` records the corrected route. With rewrite `[a]`, add `[d]`, retire `[b]`, extraction selects a/d before reconcile reads d's spec. With only retire `[b]`, extraction selects nothing, leaving retained spec bytes available for outcome carry. This is instruction review, not a model-output replay. The design's explicit no-model-recording limit remains.

Added one dated implementation note to plan.md for the extraction step required by the brief/design but missing from the plan. No binding decision or test expectation changed.

### Current-head verification

All planned proofs ran after both commits, without changes to tests, fixtures, runner configuration or lockfiles. These were written during planning by A, not by the repair seat:

- `check repair-b-reconcile-tests: 0 implementation/check-repair-b-reconcile-tests-1793716838621-1275309.log`: 7 pass, covering criteria 1/2 through the real reconcile, fit, create, rewrite and sync commands.
- `check repair-b-review-selection-tests: 0 implementation/check-repair-b-review-selection-tests-1793716836841-1275310.log`: 3 pass, criterion 3.
- `check repair-b-instruction-checks: 0 implementation/check-repair-b-instruction-checks-1793716838379-1275311.log`: all six planned suites, 99 pass, criterion 4. The route text was also reviewed against the printed CLI forms.

Every cited new log was read with `akrogon log`. Dependency setup ran under the configured install lock before these proofs. The temporary diagnostic script and fixture were removed. No permanent test or helper was added for the instruction fixes. The committed repair diff is limited to four instruction files, and the worktree is clean. The merge move requires a current green leaf receipt; no merge_checks command was run by this repair pass.

The first move refused because that receipt was absent: `check repair-b-move: 1 implementation/check-repair-b-move-1793716922990-1309471.log` (read back). This was a missing receipt, not a failing test. Ran `akrogon verify` on the committed repair head before retrying the move.

`akrogon verify` run `48d26453-5369-4294-805a-9774f815b006` completed with exit 0: `verify leaf 1c9d1c47d0cc044b4b53a8a331f330821a05b889: green`. The configured leaf checks now have their required receipt.

A's N1/N3 concern inputs the documented write-content route does not produce. N2 remains cosmetic with no identified broken consumer. No reusable Nit is held by B, and no lesson or new issue was added for these unsupported cases.

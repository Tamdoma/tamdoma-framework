# Slot B review

2026-12-07, check.review. Verdict: fix.

Base: `ab2397468277086ad634e6166611136eff4c29de`.
Reviewed head: `94bbdd68ce3d25fa79c00187a575bfc9b0d8cb9a`.

Read brief, design, readiness, implementation report, installed check-issue references and standing design. No plan exists, as explicitly authorized by chart commit `38692cd833`, `issues/chart/lean-tests/forks/cut-order.md`. Its heavy-file handoff and the subsequent O1 addendum are accepted. This review follows the explicit current check.review prompt. No missing-plan finding and no demand to run the heavy handoff files.

## Fixes

### F1. Restore the six deleted cases that caught documented regressions

Criterion 4 and the design's 2026-12-05 keep rule protect the exact regression cases, including named-defect/failing-probe pairs in leaf records. The report treats the following cases as details or redundant variants, but their recorded evidence contradicts that decision. No owning cause fix accompanies their deletion.

| Deleted case | Recorded source and consequence |
| --- | --- |
| `favicon-marks.test.ts`: `the letter is drawn from the character's cmap glyph, not a glyph id` | `issues/closed/satellite-favicon/favicon-render/implementation/report.md`, check.fix: reproduction `248e797f0` red because `getGlyph(84)` drew q for T, fix `6ce960dad`, same suite green. This protects the actual favicon drawing path, not catalog naming. |
| `photo-generate.test.ts`: `F2: the CLI prints the plan summary when the approval hash differs` | `issues/closed/image-generation/photo-generate/review-B.md`, F2 repaired: `pg-repair-F2-red` exit 1 and `pg-repair-F2-green` exit 0. The normal approval-mismatch CLI omitted its required stdout summary. The surviving exported-function mismatch case was explicitly insufficient to catch that defect. |
| `all-kind-review.test.ts`: `check.fix F1: an open walk-holder takes the request even when an unused closed peer is listed first` | `issues/closed/design-repair-per-walk/repair-allowance-per-walk/implementation/report.md`, first check.fix: `cf-red-routing` picked the closed peer on the broken head. A real single-site walk then routes a repair to a peer prep cannot serve. |
| `all-kind-review.test.ts`: `check.fix round-2: an outside-only pair writes nothing while the open walk-holder takes the mixed pair` | Same report, round 3: corrected reproduction `1740fbc068`, `cf3-red`, fix `d0b8f76378`. An outside-only pair created an unserviceable request and held the gate forever. The deleted case supplies the explicit affected-site scope absent from the surviving routing examples. |
| `all-kind-review.test.ts`: `check.fix F3: a pair of a pooled peer beside a count-spent packaged member writes nothing` | Same report, first check.fix: `cf-red-routing` wrote a request for the pooled member. A site with no package cannot hold the repair allowance. The surviving both-packaged/spent example does not exercise the absent-member branch. |
| `verify-rendered-review.test.ts`: `writeVarietyFindings refuses an omitted site binding naming the field and site` | `issues/closed/satellite-repair-loop/variety-pair-carry/variety-pair-carry/implementation/report.md`, check.fix round 2: reproduction `952b91f564`, `cf5-red` exit 1, parser fix `8e6d5a48a0`, `cf5-green2` green. Real worker scratch JSON with one omitted capture hash either slipped through or crashed with TypeError. A changed hash and an omitted hash exercise different boundary failures. |

The deleted checks cover deterministic bytes, routing, fields and CLI output, not a model's quality choice. Restore these original cases unchanged, leaving unrelated cuts intact, and correct their report dispositions and trailers. For favicon-marks, restoring only the protected case is sufficient. This is a criterion-4 breach independently of whether another test could cover a similar input.

### F2. Supply the required plant evidence for risk-area case deletions

Criterion 2 requires one defect plant and a named surviving catcher red under it for risk-area deletions. The implementation directory and report contain only green baselines, green post-trim suites and cheap verification. None records a plant. The narrowed operator order waived planning and review stages, not this protection.

Concrete outstanding examples beyond F1:

- `photo-generate.test.ts`: deleting `a job not marked treatment_visible drops the treatment sentence` changes the outside image-service request contract. The surviving P3 request-shape case uses `treatment_visible: true`, so its green run alone does not demonstrate the false arm's catcher.
- `dilutor-liveness.test.ts`: the deleted attested connection-failure, challenge-plus-404 and malformed-offset cases exercise the outside HTTP/attestation contract. The report claims TTL/challenge variants cover them but records no planted defect and named catcher. The documented liveness route distinguishes connection failure, challenge coverage and dead URLs.

Review every risk-area deletion in the diff, including the money/repair cases in design-prep and the worker-record boundaries. For each deletion retained after F1, keep the required scratch defect/catcher evidence or retain the case if no catcher exists. Use existing small proof tools. No paid call, fresh heavy run or new machinery is requested.

### F3. Correct and complete the required yield counts

Criterion 7 explicitly requires file, case, fixture and script-line counts. The report labels the trimmed section as nine files but contains ten, and lists `design-step-log.test.ts` as both kept whole and trimmed. It gives no aggregate case-deletion count, fixture count or script-line count, so its completion claim cannot be reconciled directly with the diff.

The current inventory is 80 owned files: 10 deleted, 10 trimmed, 18 kept whole and 42 handed off unchanged. The diff removes 75 direct test declarations, deletes one harness helper and changes no package script line. Report the actual case totals with their counting method, distinguish helpers from fixture data, and update the totals after the repairs. The declaration count is inventory evidence, not a substitute for judging any case.

## Verification

- Read back `final-audit`, `final-designhp` and `final-devrender` with `akrogon log`: respectively 178, 220 and 87 passing tests, zero failures. The timing records show completed exit 0 for each. These green runs are accepted for the surviving cases. No changed product behavior requires a fresh run in this review.
- Configured setup and cheap completed exit 0 on this committed head, recorded at 07:48:29 and 07:48:39 UTC in `issues/timings.jsonl`, with logs `implementation/check-setup-1796629709661-2271713.log` and `implementation/check-cheap-1796629719415-2271713.log`. No known-red judgment is needed. The comments-only final commit changes no behavior exercised by the earlier focused runs.
- `check b-trim-inventory-read: 0 implementation/check-b-trim-inventory-read-1796629891920-2305101.log`, read back with `akrogon log`: all 80 owned basenames appear in the report, 10 deleted test files, 10 modified test files, 75 removed direct test declarations, zero remaining tracked references to each deleted basename in `.claude` and package.json, no scanned owned test-data file over 512 KiB. The earlier `b-trim-inventory` stdin invocation delivered no script output and proves nothing. The explicit `python -c` run replaces it.
- Checked the post-rebase package lane, on-demand list and fixture-root reader. The diff changes no runner or package command. No AREA.md changes. Opened the reference index, skills area, testing guide, the three skill pages, rendered-review verify route, worker writer command and liveness route. No documented runtime behavior changed.
- No covered operation or paid session launched or observed in this pass. Grants are empty. No missing machinery, operator action or reusable Nit is held.

## Test-Change trailers

Read the installed `src/test-files.ts`. All 21 changed test/helper paths matched by `testFile` have trailers, no new file requires a new-file rationale, and no cut-ledger waiver is claimed. Below are the trailers in `ab23974682..94bbdd68ce`, grouped by commit. The keep-rule source is the leaf design's dated operator decision. F1 and F2 identify the reasons not accepted on that source.

```text
15c88d039b
Test-Change: .claude/skills/test-audit-satellite-network/test/transient-fs.test.ts deleted: no keep reason — helper fs tolerance, loud failure
Test-Change: .claude/skills/test-audit-satellite-network/test/package-audit.test.ts deleted: no keep reason — favicon byte consistency is a small detail; drift is loud at audit/assignment
Test-Change: .claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts deleted: no keep reason — wording pin of verbatim rule text, an agent-judgeable quality verdict
Test-Change: .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts kept and trimmed: outside-service probing plus attestation TTL boundary kept; 5 input-variant cases removed
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts kept and trimmed: repair-routing and refuse cases kept; 2 input-variant cases removed
Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts kept and trimmed: schema and routing integration arms kept; 5 redundant cases removed (variants of kept allowance arms)
49771f490f
Test-Change: .claude/skills/dev-render-satellite/test/body-h1.test.ts deleted: no keep reason — markdown h1 detection detail, agents judge headings
Test-Change: .claude/skills/dev-render-satellite/test/favicon-marks.test.ts deleted: no keep reason — catalog ordering detail; drift is loud through favicon assignment and audit
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.test.ts deleted: no keep reason — embedRankedClientLink has no production consumer, helper self-test
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts deleted: no keep reason — markdown render details; RAW_HTML refusal leg duplicated by content-weaver contract cases
Test-Change: .claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts deleted: redundant — the renderer sweep loads every frozen bundle on the running Bun, the same load this case pins
Test-Change: .claude/skills/dev-render-satellite/test/photo-generate.test.ts kept and trimmed: money/spend gates and secret redaction kept; 2 redundant cases removed
92d32b9f13
Test-Change: .claude/skills/design-satellite-homepage/test/replay-no-design.test.ts deleted: no keep reason — replay harness wiring, loud failure
Test-Change: .claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts deleted: no keep reason — verbatim wording pins, agent-judgeable
Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts kept and trimmed: P11 client/client-name/domain refusals and allowances kept; 6 input-variant cases removed
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts kept and trimmed: repair allowance, migration and close protections kept; 9 redundant cases removed
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts kept and trimmed: spec schema-gate cases kept; 3 verbatim wording pins removed
Test-Change: .claude/skills/design-satellite-homepage/test/design-step-log.test.ts kept and trimmed: boundary and positive classification kept; 2 detail variants removed
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts kept and trimmed: P11 injection/contact/CSS protections kept; 3 redundant cases removed
Test-Change: .claude/skills/_shared/libraries/satellite-review-records.test.ts kept and trimmed: schema boundary kept; 6 input-variant halts removed
9e8addfd28
Test-Change: .claude/skills/dev-render-satellite/test/favicon-draw.ts deleted: no remaining reader after favicon-marks.test.ts deletion
94bbdd68ce
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts comment-only cleanup after sibling deletion
```

The comment-only trailer is accepted. The favicon helper deletion has no remaining reader and is accepted independently of restoring the glyph case, which does not import it. Ordinary detail and wording cuts are accepted. Protected regression cuts fail F1, and risk-area cuts lacking the mandatory evidence fail F2. F3 concerns the report rather than trailer presence.

## Repair routing

All findings stay with B for check.repair. F1 restores existing cases, F2 adds only missing proof/capture evidence with product code unchanged, and F3 corrects the report. None requires changing a locked decision, a recorded model choice, or a code-plus-new-proof pair. No Handed to A items or Operator actions.

## 2026-12-07 check.repair

Reviewed starting head `94bbdd68ce3d25fa79c00187a575bfc9b0d8cb9a`, base `ab2397468277086ad634e6166611136eff4c29de`. Repaired head `721c49f63bd9d53ecd3a4f0d8a522320b41c7659`. The routing recorded above was applied before edits: all three Fixes stay with B, product behavior remains unchanged, and there is no handoff or operator action.

### F1 repaired: protected regressions

Commit `2f399da8a9` restores the six original regression cases, with source-citing Test-Change trailers for all four paths. The original cases' expectations are unchanged. favicon-marks retains only the glyph regression and its support, leaving its two unprotected detail cases deleted.

Before: the six cases are absent on the reviewed head, despite the named red/fix pairs in F1's archived sources. After: all six are present. Fresh deliberate breaks were made one at a time in a detached scratch worktree of the reviewed head, with the restored test sources copied in. Each break was reverted immediately after its completed run. No product mutation was applied to the leaf worktree.

Every command below used `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-render-trim-area --name <label> -- bun test ./<test-path> -t '<title-prefix>'` in that scratch worktree.

| Label | Test path and title prefix | Deliberate break and observed failure | Kept log (all exit 1) |
| --- | --- | --- | --- |
| b-f1-glyph-red | `.claude/skills/dev-render-satellite/test/favicon-marks.test.ts`, `the letter is drawn` | `glyphForCodePoint(codePoint)` replaced with `getGlyph(codePoint)`; SVG contains the wrong outline. | `implementation/check-b-f1-glyph-red-1796630158493-2372698.log` |
| b-f1-approval-red | `.claude/skills/dev-render-satellite/test/photo-generate.test.ts`, `F2: the CLI prints` | Removed only the mismatch branch's summary print; stdout is empty and its JSON parse fails. | `implementation/check-b-f1-approval-red-1796630159385-2372986.log` |
| b-f1-open-holder-red | `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`, `check.fix F1: an open walk-holder` | Removed the open-holder first preference; the closed peer is picked and the open site gets no request. | `implementation/check-b-f1-open-holder-red-1796630159784-2373246.log` |
| b-f1-pooled-red | Same test path, `check.fix F3: a pair of a pooled` | Removed `sites.has(siteId)` from allowance admission; an absent pooled member gains a request. | `implementation/check-b-f1-pooled-red-1796630160200-2373430.log` |
| b-f1-scope-red | Same test path, `check.fix round-2: an outside-only pair` | Disabled the outside-only skip and fallback scope restriction; the outside peer gets an unserviceable request. | `implementation/check-b-f1-scope-red-1796630160605-2373631.log` |
| b-f1-binding-red | `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`, `writeVarietyFindings refuses an omitted site binding` | Disabled the required per-site hash loop; the writer crashes on `writtenHash.slice` instead of naming the field. | `implementation/check-b-f1-binding-red-1796630161015-2373868.log` |

Green after restoring product code: `akrogon run-check --name b-f1-green -- bun test ./.claude/skills/dev-render-satellite/test/favicon-marks.test.ts ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`. `check b-f1-green: 0 implementation/check-b-f1-green-1796630179778-2376700.log`, 65 pass, 0 fail.

### F2 repaired: retain unsupported risk cuts

Commit `721c49f63b` restores 26 additional original cases across seven files: photo-generate, all-kind-review, verify-rendered-review, dilutor-liveness, satellite-review-records, design-prep and replay-no-design. Each has a criterion-2/source-citing Test-Change trailer. These files are byte-identical to the base, so neither assertions nor acceptance rules are widened. Their per-file keep reasons are recorded in the corrected report. The live replay's two admission checks also protect paid design launches and are retained.

The retained risk cases replace the unsupported deletion claims. No risk deletion in these files remains to require a surviving catcher's plant. No new test or proof machinery is introduced. Existing schema/migration, spend, HTTP contract and concurrency cases keep their original form.

Two fresh scratch plants additionally show concrete failures the deleted variants alone caught:
- `const constraints = treatmentVisible` changed to `const constraints = true` in photo-generate. Entire unchanged original photo-generate file: 16 pass, only the restored false-treatment case fails. `check b-f2-photo-false-red: 1 implementation/check-b-f2-photo-false-red-1796630492798-2457736.log`.
- Excluded `row.reason === 'connection_failure'` from attestation coverage in audit-core. Entire unchanged original liveness file: 21 pass, only the restored attested-connection case fails. `check b-f2-attested-connection-red: 1 implementation/check-b-f2-attested-connection-red-1796630493241-2458937.log`.

Both commands were `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/satellite-render-trim-area --name <label> -- bun test ./<original-test-path>`, with the full photo-generate and dilutor-liveness paths named above. Product code was restored after each. Green on the leaf after both plants: `akrogon run-check --name b-f2-green -- bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`, `check b-f2-green: 0 implementation/check-b-f2-green-1796630508170-2460387.log`, 39 pass, 0 fail.

### F3 repaired: report counts and dispositions

Corrected `implementation/report.md` in the authoritative leaf folder. Its prior contradictory nine-file heading and duplicate whole/trimmed entry are replaced with disjoint final states: 8 deleted, 25 whole, 5 trimmed, 42 handed off, total 80. Cases: 521 before, 478 kept, 43 deleted (27 in deleted files, 16 in trimmed files), zero added and zero surviving expectations edited. Fixture data: 72 unchanged, zero trimmed/deleted. Package scripts: five direct and two area wrapper/stub lines unchanged, zero trimmed/deleted. One unused harness helper is deleted.

Evidence read back with `akrogon log`: `check b-final-counts: 0 implementation/check-b-final-counts-1796630336067-2412651.log` and `check b-case-yield: 0 implementation/check-b-case-yield-1796630389381-2429494.log`. F3 edits lifecycle artifacts outside the leaf code worktree, so it has no branch commit.

### Current verification and cleanup

- All surviving in-scope owned paths ran once through the explicit selector/command now quoted in the report: `check b-area-green: 0 implementation/check-b-area-green-1796630357378-2404474.log`, 478 pass, 0 fail, 3951 expect calls across 30 files. The selector excludes the same 42 heavy handoff paths and eight deleted files. It changes no configured runner or case.
- `akrogon verify` on committed `721c49f63b`: setup 0 (`implementation/check-setup-1796630444310-2449614.log`), cheap 0 (`implementation/check-cheap-1796630454063-2449614.log`), `verify leaf 721c49f63bd9d53ecd3a4f0d8a522320b41c7659: green`. No merge_checks command was run. No code change follows that receipt.
- All cited logs were read back with `akrogon log`. Expected mutant reds are completed assertion failures, not missing dependencies or killed runs.
- Scratch worktree and its containing temporary directory were removed after all product mutations were restored. Filesystem absence is confirmed before phase movement. No external fixtures, live service writes or paid sessions were created.
- F1, F2 and F3 are resolved. No reusable Nit, Handed to A item or Operator action remains. Verdict ready for merge. The final leaf still cuts 43 cases and 855 net lines while preserving the protected boundaries.

Final static read-back: check b-repair-final-static: 0 implementation/check-b-repair-final-static-1796630643269-2477571.log. Scratch directory absent, worktree clean, seven risk files byte-identical to base, all eight repair paths are tests, and the report has 25 distinct kept-whole entries.

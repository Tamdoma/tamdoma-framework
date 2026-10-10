---
slug: copy-gates-cleanup
phase: check.review
slot: B
date: 2026-10-09
base: e8b66d89ce39562fb855543292d026f2d3cce298
head: decf72b5593994aa3ed1cdd4ed8691d5f6258fae
verdict: fix
---

# Review B

Verdict: **fix**. One supported input shape halts before verification.

## F1 — Fix: honor the documented manifest derivation

Location: `.claude/skills/test-verify/scripts/check-writing-pages.ts:39` (`readWritingPagesInput`).

Realistic source: a test-verify writing-route dispatch whose `inputs.phase_handoff_path` names a non-batch write handoff carrying `inputs.output_path` without `inputs.manifest_path`. Both live route instructions explicitly support that shape: `subroutines/verify/content-writing-coverage.md` and unchanged `subroutines/verify/proper-noun-consistency.md` say to read an explicit manifest ref when declared, otherwise derive `<inputs.output_path>/manifest.yaml` from write-content's `manifest_path_pattern` (`write-content/SKILL.md:173`). This is an advertised producer/consumer contract, not an arbitrary malformed input. Existing recorded write handoffs also demonstrate that output_path without manifest_path is a real handoff shape, although the website prep examples are not themselves verification targets.

Trace: the new coverage Bash step invokes `check-writing-pages.ts "$ARGUMENTS"`; `readWritingPagesInput` resolves the write handoff and unconditionally calls `existingPath('inputs.manifest_path', write.inputs?.manifest_path, writePath)`. It throws before checking the existing derived manifest or any page. The subroutine requires exit 2 to become HALT.

Consequence today: the previously supported non-batch path cannot complete content-writing-verify even when its manifest, pages and evidence exist. This breaks the live coverage contract and the brief's requirement to move verification unchanged in meaning. Report limitation L7 acknowledges the exit but does not remove the supported contract.

Representative CLI proof on the committed LBW fixture, copied into a temporary consumer root:

```text
explicit manifest exit=0 stdout={"findings":[]} stderr=
documented output_path-only handoff exit=2 stdout= stderr=check-writing-pages: inputs.manifest_path: missing field: <temporary root>/.spec/write.json
Derived manifest exists: True
```

Only `inputs.manifest_path` was removed between runs. The temporary root was deleted on completion. This reproduction corroborates the live contract trace above.

Repair: implement the existing documented derivation at the read boundary and add a CLI regression for a valid output_path-only handoff with its derived manifest present. Keep missing/unreadable derived manifests as errors. The existing CLI case always supplies manifest_path and cannot catch this defect. A fresh capture is required after changing the script under the plan's chain rule B3.

## Verification and scope

- Read brief, complete plan and implementation notes, design, implementation report, the skill's ponytail reference, reference index and the three AREA entry points before judging affected code. Debate is disabled, so positions-B and rebuttal-B are absent as expected. No peer review was read.
- Reviewed the whole base-to-head change against C1-C6, including deleted gate stock, hook/profile removal, prompt changes, blueprint/PCC successor changes, moved proper-noun and render-ready behavior, trace integration, stage 6 tests/capture and recorded results. No AREA.md is changed or deleted, so there is no changed AREA path listing to perform.
- Changed behavior is documented in write-content's Validation Contract, kit/contracts.md, test-verify route/subroutines, the website blueprints and workflow docs. These pages were inspected, including unchanged proper-noun-consistency. F1 is the observed contract mismatch. The locked prep slice is unchanged.
- `git diff --check e8b66d89ce39562fb855543292d026f2d3cce298..HEAD`: exit 0. Worktree stayed clean throughout review.
- Setup ran under the configured install lock: `bun install --frozen-lockfile`, exit 0, no dependency changes.
- Focused rerun for the new script, stage 6 and changed verify-closure guard: `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/verify-aliases.test.ts`: exit 0, **143 pass, 1 todo, 0 fail**, 693 assertions. The todo is stage 3's local-area-facts ownership, not stage 6.
- `bun run test:proper-noun-consistency`: exit 0, 8 pass, 0 fail. `bun run validators:rule-consistency`: exit 0, PASS.
- C1 scan: 113 matches. Remaining non-recording matches are the two journey-audit uses of ordinary audience-language wording reported by A, not the retired writing contract. Other matches are recorded output. No remaining live retired gate reference was found.
- C3 writing-lane bindings and C5 missing-page rules inspected. Unit Completeness and Manifest Required remain, while the specified mechanics rules are deleted.
- Reused report evidence for configured parity/contracts/test/test_changed/selftest checks and C4 phase/receipt checks. Their commands, exit statuses, results and reviewed revision are recorded, and the final commit is trailer-only. There is no concern requiring another whole-suite run. Merge checks remain for merge.
- Stage 6 recording carries the source revision, capture command, pin, transcript, dispatch and PASS log. The focused replay proves the tier and successful real script result. No additional model run or external mutation was performed. Reused the implementation report's granted-run and authenticated cleanup evidence, with no retained scratch resource reported.

## Test-change judgment

The trailers below were reviewed against the brief, plan and changed test files using the path rule in akrogon's `src/test-files.ts`.

Retired mechanics/gate tests and fixtures are removed under the brief's explicit deletions. Route adapter cases retain their assertions on the surviving writing gate. Retired-name guards are concatenated without weakening their checks. Blueprint successor checks retain the remaining flow. The verify-aliases change is grounded in deletion of the actual runner and has a kept-runner negative case. Handoff runner exceptions concern upstream-handoff fields and an existing route-required evidence key, rather than hiding an undeclared new input. The recording-based PASS-line change is supported by the actual child reply. The final empty commit supplies exact paths for earlier folder-level retirement citations. No unsupported assertion change was found. F1's missing input-shape regression is described above.

### Test-Change trailers in base..HEAD

- `decf72b55` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md added the stage 6 recording section (brief-6 criterion 6); no existing text changed
- `decf72b55` Test-Change: .claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/known-fail/paragraph-structure/sample.md deleted with the paragraph-structure rule family (copy-gates-cleanup D9, U3 e8ee8e5e3)
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/clean-deliverable/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/content-table-paragraph-pass/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/empty-skip-reason/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/humanizer-violations/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/integration-content-conventions/business-data/business/info.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/integration-content-conventions/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/integration-content-conventions/content/core-pages/privacy.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/meta-jargon-body-fail/content/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/meta-jargon-clean/content/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/meta-jargon-containing-word-pass/content/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/meta-jargon-metadata-boundary-pass/content/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/meta-jargon-preserved-fail/content/resource-pages/legacy.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/meta-jargon-preserved-fail/unit-specs/legacy.yaml deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/meta-jargon-pv-skip-fail/content/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/mixed-with-safe-skip/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/orphan-skip-marker/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/paragraph-violations/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-ambiguous-positive/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-ambiguous-positive/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-authored-scope-fail/content/misc-pages/profile.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-authored-scope-fail/unit-specs/profile.yaml deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-bold-field-pass/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-bold-field-pass/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-brand-honorific-pass/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-esq-pass/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-esq-pass/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-affiliation/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-affiliation/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-credential/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-credential/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-name/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-name/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-frontmatter-table-pass/business-data/business/info.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-frontmatter-table-pass/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-frontmatter-table-pass/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-missing-data/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-multi-record-leak/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-multi-record-leak/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-multi-record-pass/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-multi-record-pass/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-ner-augmenter-hit/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-ner-augmenter-hit/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-pass/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-pass/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-preserved-scope-pass/content/resource-pages/profile.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-preserved-scope-pass/unit-specs/profile.yaml deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-sentence-boundary-pass/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-suppression-marker/business-data/team/overview.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-suppression-marker/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-unreadable-evidence-halt/business-data/team.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-unreadable-evidence-halt/content/core-pages/about.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-ambiguous-positive/content/service-pages/services-toolkit.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-authoring-label-leak/content/service-pages/drain-cleaning.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-clean/content/service-pages/drain-cleaning.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-conventional-title-nonlisted/content/core-pages/conditions.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-conventional-title-pass/content/core-pages/privacy.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-conventional-title-terms/content/core-pages/terms.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-conventional-title-wrong-route/content/service-pages/privacy.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-h1-equals-primary-service/content/service-pages/drain-cleaning.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-taxonomy-particle-leak-multi-word/content/case-studies/acme.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/render-ready-taxonomy-particle-leak/content/service-pages/drain-cleaning.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/fixtures/uncalibrated-blocking-rule/content/core-pages/home.md deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `decf72b55` Test-Change: .claude/skills/test-content-quality/test/run-fixtures.ts deleted with the test-content-quality skill (copy-gates-cleanup D4, U4 e7859de62); cases ported to check-writing-pages.test.ts where the rule survives
- `a7a637359` Test-Change: .claude/hooks/tests/client-voice-spine.test.ts stage 6 (c) return-text check matches a PASS line; the real recorded reply (verify/website/01-verify/return.txt) puts one sentence before the PASS block
- `40056432d` Test-Change: .claude/hooks/tests/client-voice-spine.test.ts stage 6 todo replaced by tests (a)-(d) per brief criterion 6; retired-name guard literal concatenated and paragraph-rhythm exclusion removed because the hook is deleted (copy-gates-cleanup D1)
- `0f31c5987` Test-Change: .claude/hooks/tests/verify-aliases.test.ts closure check excuses base scripts whose run targets are deleted (copy-gates-cleanup D4 deletes test-content-quality and its package script); added one case for the helper, no other expectation changed
- `18c98af48` Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added three KNOWN_RUNNER_KEY_DEFECTS rows for check-writing-pages.ts (new U1 script reads write-handoff keys and a subroutine-required key); no existing row changed
- `5d028abeb` Test-Change: .claude/hooks/tests/phase-decomposition-rules.test.ts absence assertion dropped; it named a retired phase and the design-system successor check covers it
- `0734ed10e` Test-Change: .claude/hooks/tests/phase-decomposition-rules.test.ts content-quality-check phase deleted by checks fork "Agreed without a question"; verify now hands off to design-system
- `e7859de62` Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts content-quality-check cases retargeted to content-writing-verify, route-table row deleted; content-quality-check deleted by checks fork "Agreed without a question"
- `e7859de62` Test-Change: .claude/hooks/tests/website-quality-specs.test.ts deleted; meta-jargon and depth floors removed by checks fork "Agreed without a question"
- `e7859de62` Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts test-content-quality rows dropped; content-quality-check deleted by checks fork "Agreed without a question"
- `e7859de62` Test-Change: .claude/hooks/tests/paths.test.ts .temp/sample-tool replaces .temp/test-content-quality; sample name only, no expectation changed
- `e7859de62` Test-Change: .claude/hooks/tests/scan-skill-shape.test.ts T38 uses the live write-content validation line and content-writing-verify/test-verify; content-quality-check deleted by checks fork "Agreed without a question"
- `e7859de62` Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated, test-content-quality row gone; content-quality-check deleted by checks fork "Agreed without a question"
- `448d16934` Test-Change: .claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/known-pass/paragraph-structure/expected.json deleted with the paragraph-structure rule retired by checks fork
- `448d16934` Test-Change: .claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/known-pass/paragraph-structure/sample.md deleted with the paragraph-structure rule retired by checks fork
- `e8ee8e5e3` Test-Change: .claude/hooks/tests/landing-writer-context.test.ts retired-name literal built by concatenation so the absence grep does not self-match; no expectation changed
- `e8ee8e5e3` Test-Change: .claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/known-fail/paragraph-structure/expected.json deleted with the paragraph-structure rule retired by checks fork
- `e8ebdf761` Test-Change: .claude/hooks/tests/validate-paragraph-rhythm.test.ts deleted with the hook; paragraph rhythm retired by checks fork "Agreed without a question"
- `e8ebdf761` Test-Change: .claude/hooks/tests/validation-profile.test.ts drops the paragraph-rhythm key from canonical order and expected profiles; key removed with the hook
- `e8ebdf761` Test-Change: .claude/hooks/tests/hook-syntax.test.ts drops validate-paragraph-rhythm.ts from critical hooks; file deleted
- `e8ebdf761` Test-Change: .claude/hooks/tests/content-path-matching.test.ts drops the paragraph rhythm shouldValidate case; module deleted
- `af1a978db` Test-Change: .claude/hooks/tests/render-ready-core.test.ts moved into check-writing-pages.test.ts; taxonomy rule retired by checks fork Q2-2a
- `af1a978db` Test-Change: .claude/hooks/tests/client-voice-spine.test.ts import path follows proper-noun-core move, no expectation changed

## Nits and operator actions

None held.


## check.repair — 2026-10-09

Reviewed inputs: both initial reviews at decf72b5593994aa3ed1cdd4ed8691d5f6258fae. A has no Fixes. B F1 is the only code repair.

### F1 repair and commits

- Test commit `af445289c`: extends the real CLI fixture with the documented output_path-only write handoff. It also verifies that removing the derived manifest produces exit 2 naming the missing file. The existing dirty-page check now runs through the derived path and still requires exit 1 with the leaked-label finding. No prior assertion was weakened. The commit carries the exact test-file Test-Change trailer and cites the live producer/consumer contract.
- Fail-before: `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts` exited 1, 27 pass / 1 fail. The CLI assertion at line 202 expected exit 0 but received 2 with `check-writing-pages: inputs.manifest_path: missing field: <temp root>/.spec/write.json`.
- Fix commit `70bef61a6`: resolves output_path once, then uses the declared manifest path or joins the resolved content root with `manifest.yaml` when undeclared. Both paths still use existingPath, so missing files remain input errors.
- Pass-after: the same command exited 0, 28 pass / 0 fail, 66 assertions. This proves clean derived-path success, missing-derived-file failure and dirty-page findings.
- `git diff --check decf72b5593994aa3ed1cdd4ed8691d5f6258fae..HEAD`: exit 0. Only the two F1 files changed. Both commits are saved, with no co-author trailers or temporary helpers in the worktree.

### Done-criteria and checks

- C1: exact retired-name scan rerun, 113 matches. Recorded output remains. The only non-recorded matches are the same two journey-audit uses of ordinary audience-language wording, unrelated to the retired writing contract.
- C2: check-writing-pages 28 pass, proper-noun-consistency 8 pass / 0 fail.
- C3: writing-lane humanizer/paragraph-family scan returns no matches. validators:rule-consistency exits 0, PASS.
- C4 and C6 offline: the six plan C4 files plus client-voice-spine run together under `bun test --isolate`, exit 0, 169 pass / 1 todo / 0 fail, 4247 assertions. The todo is stage 3, owned by local-area-facts. All stage 6 cases run. Log: /tmp/akrogon-1000/copy-gates-cleanup-7daa7ad0be01/repair-criteria-tests.log.
- C5: mechanics-rule scan returns no matches. Re-read writing.md: Unit Completeness fails a completed unit missing its file, and Manifest Required requires every pages[].path file to exist.
- Configured parity, contracts, test and test_changed each run exactly with the configured install-lock setup and exit 0. test_changed uses AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298. Logs: /tmp/akrogon-1000/copy-gates-cleanup-7daa7ad0be01/repair-check-{parity,contracts,test,test_changed}.log. Existing backlink-portfolio outputs_written warnings remain non-failing.
- Configured selftest: terminal result appended below when complete.
- Merge checks were not run, as required by the skill.

### Handed to A

- F1 / C6 live: refresh the stage 6 recording from committed repair head `70bef61a6` using `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record`, then perform granted cleanup and prove scratch/trust-entry absence. Plan B3 requires a fresh run after changing check-writing-pages.ts. The check-issue skill explicitly hands required live runs to A. Use readiness.yaml grants[0], compare operation/target/identity before launch, and record source revision, created IDs, results, cost and cleanup evidence. Commit the fresh recording unchanged and rerun its replay proof. The current replay remains green but references the pre-repair script, so the leaf is not ready for merge yet.

No operator-only action is open. No reusable Nit is held by B. No live model run, trust-store mutation or other external operation was performed in this repair pass.

### Final repair verification

Configured selftest exited 0: 3377 pass, 1 todo, 0 fail, 22032 assertions across 226 files in 146.27s. Log: /tmp/akrogon-1000/copy-gates-cleanup-7daa7ad0be01/repair-check-selftest.log. All configured checks passed on 70bef61a6. F1 code is repaired, with only the required fresh live recording handed to A.


## check.review re-check — 2026-10-09

Prior reviewed head: `decf72b5593994aa3ed1cdd4ed8691d5f6258fae`.
Reviewed repair head: `633713f4187d495269c10011e89d95627697ee7f`.
Verdict: **ready**.

Reviewed only the repair diff: F1 regression and implementation, plus the refreshed stage 6 recording and its trailer-only follow-up. No blocking defect introduced by the repair was found.

### Earlier finding and handoff

F1 is closed. The read boundary now resolves output_path once and derives manifest.yaml only when manifest_path is undeclared. Explicit paths retain the prior resolution and error behavior. The CLI regression covers valid derived-path success, missing-derived-manifest exit 2 with its path, and leaked-label exit 1 through the derived path. Fail-before/pass-after evidence remains in the repair entry above.

The live-capture handoff is complete. The new meta.json records capture source `70bef61a6df8a73cc738677a1adc03881f38ebb3`, date 2026-10-09, capture command and claude-opus-5-5/medium pin. The parent session is `c19c1b15-9a37-45d1-a497-e58350c8168e`, cost $0.5906282. Its child transcript contains the real checker invocation and empty findings. The committed log reports PASS over four pages. The current checker and prompt equal the capture source: every subsequent changed file is a recording artifact. A's check.fix report records the grant comparison, exactly one post-fix run, successful cleanup, absent scratch and zero matching trust entries. The scratch folder remains absent on this re-check. No new live operation was performed by B.

### Verification

- Install setup under the configured lock: exit 0, no changes.
- Fresh `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/check-writing-pages.test.ts`: exit 0, 131 pass, 1 todo, 0 fail. The stage 3 todo is owned elsewhere. Stage 6 proves the real script, planted labels, recorded dispatch, child tier and PASS result. Log: /tmp/akrogon-1000/copy-gates-cleanup-7daa7ad0be01/recheck-repair-tests.log.
- `git diff --check decf72b55..HEAD`: exit 0. Worktree is clean.
- Reused B's configured checks on unchanged repair code: all passed, including selftest 3377 pass / 1 todo / 0 fail. Reused A's fresh parity/contracts/test/test_changed results after re-recording. The focused rerun above verifies the changed recording, so another whole-suite run is unnecessary.
- The repair restores the documented writing-route manifest derivation. No documented behavior or AREA pointer changes were introduced. No plan/design edits or unrelated code changes are in the repair diff.

### Repair Test-Change trailers

The added regression is sourced by the existing manifest_path_pattern and writing-route derivation contract. Changed/deleted recording files are sourced by the fresh real capture required by plan B3. The replacement pretool capture is identified by git as a rename, and the trailer-only follow-up cites its old path. No assertion was weakened and no recording was hand-patched. All repair trailers:

- `633713f41` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/captures/pretool-toolu_019x4aC1Nfwp3cSPHG8CNb9x.json re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/captures/posttool-toolu_019x4aC1Nfwp3cSPHG8CNb9x.json re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/captures/subagentstop-a82825e7d1c06e3c5.json re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/claude-result.json re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/return.txt re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/session.json re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/transcript-child.jsonl re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/meta.json re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `b97cee2f3` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/verify-log.md re-recorded verbatim from source revision 70bef61a6 after the review B F1 script fix (plan B3 chain rule)
- `af445289c` Test-Change: .claude/hooks/tests/check-writing-pages.test.ts add CLI regression for the manifest_path_pattern contract in write-content/SKILL.md and the explicit derivation in both writing-route subroutines (review B F1)

No Fix, reusable Nit or operator action remains held by B. The earlier Handed to A item is resolved.


## merge — 2026-10-09

Attempt: `dcee2237-5f58-4ff6-9575-32bcdda79ac5`. Applied top: `633713f4187d495269c10011e89d95627697ee7f`. Refreshed AKROGON_BASE: `e8b66d89ce39562fb855543292d026f2d3cce298`. No carried members, fetch, rebase or commits in this pass.

Every configured check (merge_covers is empty), then the merge check, ran on the recorded top with the configured locked installation setup:

- parity: exit 0, 1.05s. Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-gates-cleanup/implementation/evidence/merge-B-dcee2237/parity.log`.
- contracts: exit 0, 0.82s. Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-gates-cleanup/implementation/evidence/merge-B-dcee2237/contracts.log`.
- test: exit 0, 1.82s. Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-gates-cleanup/implementation/evidence/merge-B-dcee2237/test.log`.
- test_changed: exit 0, 1.84s. Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-gates-cleanup/implementation/evidence/merge-B-dcee2237/test_changed.log`.
- selftest: exit 0, 144.49s. Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-gates-cleanup/implementation/evidence/merge-B-dcee2237/selftest.log`.
- verify: exit 0, 593.33s. Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-gates-cleanup/implementation/evidence/merge-B-dcee2237/verify.log`.

Selftest: 3377 pass, 1 stage-3 todo, 0 fail. framework:verify completed successfully, including browser and runtime verification. Existing non-failing backlink-portfolio contract warnings remain. No advisory command is configured. Removed the Python __pycache__ generated by the checks. Prior capture cleanup evidence remains valid and the scratch folder is absent. No new live model run or external fixture mutation occurred.

Completion-owner context gathered: copy-review ISSUE.md and both copy-review-step / copy-gates-cleanup briefs. copy-review-step is already merged, so this leaf can complete copy-review. The epic still has local-area-facts open and cannot complete with this batch.

### Merge result

`merged --check --attempt dcee2237-5f58-4ff6-9575-32bcdda79ac5` returned `ok`. The final `merged` call exited 0 and returned `moved merged`. It printed no issue-complete or epic-complete line, so no broadcast was triggered.

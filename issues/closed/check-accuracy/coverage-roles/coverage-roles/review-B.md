# Review B: coverage-roles

Date: 2026-10-17. Slot B, initial blind check.review.

Base: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`.
Reviewed head: `469c3d9c484b55f6a037432de754783aaddfac12`.
Verdict: **fix**.

Read brief, design, plan, implementation report, check-issue and ponytail instructions. No positions-B.md or rebuttal-B.md exists at this leaf. No peer review read. Worktree was clean and remains unmodified by review.

## Fixes

### F1: Unknown root objects silently discard their fields

Location: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:155-161`.

The new root-object shortcut skips every non-section object on a non-archetype page. It neither consults a structure role nor records its leaves as unclassified. Adding `unmapped: {slogan: "Unclassified nested copy"}` to recorded plumbing data produces `unclassified: []`. The ordinary scalar `slogan` test passes only because it avoids this branch.

This is the outcome explicitly forbidden by brief C6 and design coverage decision 2: a field outside the projection without a link, asset or structure classification must be reported by path. A synthetic variation is sufficient to exercise that named outcome. There is also an existing input taking this branch: `pass-data-comments-emphasis/project/src/data/pages/home.json` has root `cta.content`; an assertion that this string is unrendered is not an authoritative structure classification.

Consequence today: unknown nested data disappears from coverage, so an unclassified field does not fail the route. Remove the blanket skip and preserve only exclusions justified by the producer contract. If an old fixture expectation requires changing, hand that expectation change to A under the repair rules. Add coverage for the nested C6 outcome.

Evidence: `check review-projection-probe: 0 implementation/check-review-projection-probe-1792271343207-1104768.log`, read back with `akrogon log`. It copies recorded stage-10 plumbing data, adds the nested field, and prints `"silentlyDroppedNestedField":true` with an empty unclassified list. Temporary inputs are removed in `finally`.

### F2: Composition literals bypass the field-role classifier

Location: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:307-322`.

`literalValues` flattens all shown literal props and `appendLiteralValues` appends all of them directly to visible copy. This bypasses the new vocabulary roles, including `ctaHref: link`.

Realistic source: `design-create-compositions/subroutines/build/page-composition.md` Step 6b explicitly emits CTA target literals and shows `binding.shown = ["heading", "body", "ctaText", "ctaHref"]`. The existing producer boundary test `composition-spine.test.ts:885-899` accepts literal telephone, email, SMS and HTTP destinations with `ctaHref` shown. This is a supported producer action, not merely an invented property name.

Trace: set the recorded plumbing composition's CTA binding to `ctaHref: {literal: "/contact/"}` while keeping its existing shown list and data. Extraction now emits `/contact/` as a typed paragraph even though the same authority declares that field a link. The HTML corpus contains rendered text rather than anchor destinations. A correctly rendered CTA therefore receives a missing-copy finding unless its destination happens to appear in visible text. Nested literal image/structure values use the same unclassified flattening path.

Consequence today: valid producer output fails render coverage. This breaks the locked three-source role projection and the system requirement that correct producer output passes. Classify literal prop paths with the same authority before collecting copy and preserve nested classifications. Add a representative producer-to-reader regression for a shown literal CTA target.

Evidence: the same `check review-projection-probe: 0 implementation/check-review-projection-probe-1792271343207-1104768.log` prints `"literalLinkExpectedAsCopy":["/contact/"]`. The producer source and accepted literal-binding example are captured in `check review-proof-inputs: 0 implementation/check-review-proof-inputs-1792271332081-1097641.log` and `check review-literal-source: 0 implementation/check-review-literal-source-1792271325217-1093820.log`.

The reader-side probe `check review-literal-match: 0 implementation/check-review-literal-match-1792271412754-1145585.log`, read back with `akrogon log`, feeds `<a href="/contact/">Book now</a>` through the real corpus extractor and matcher. Its corpus is `book now` and the target paragraph is `MISSING`. An earlier exploratory invocation used a nonexistent import path; the corrected invocation above supplies the evidence.

## Verification

Existing evidence was read with `akrogon log` rather than repeating completed tests. No code changes or required-check failures were introduced during review.

- Required cheap verification: `check-cheap-1792271205789-1016025.log` is the report's green `akrogon verify` run on `8be282aea`. The later head commit only adds commit-message citations and changes no files, so that evidence remains current.
- C1/C2/C4/C5/C6/C8: `check spine-full: 0 implementation/check-spine-full-1792271171606-1014360.log`, 77 passing tests including the real Astro build and all stage-12 cases. This is after the latest extractor reconciliation and includes the current test/helper content. The earlier `spine-roles` run alone would precede the reconciliation, but the full run supplies current evidence.
- C3: `check render-fixtures: 0 implementation/check-render-fixtures-1792271157409-1009454.log`, 12 passing fixtures after reconciliation.
- C7: `check field-roles: 0 implementation/check-field-roles-1792270238191-486225.log`, four passing assertions/tests on the unchanged vocabulary and loader inputs.
- Read back red proof logs `check-spine-roles-1792270062032-40100.log` (image metadata, split value and unclassified reporting fail before implementation) and `check-field-roles-1792270059085-39131.log` (roles absent). C4/C5 are existing-behavior regression guards, explicitly disclosed as green before the change.
- Review probe setup: `check review-proof-setup: 0 implementation/check-review-proof-setup-1792271331933-1097643.log`, frozen install under the configured lock before the dependency-using probe.
- Focused probe confirmed F1/F2 without changing tracked files. Its zero exit indicates successful observation, not acceptance of the two incorrect outcomes.

The planned commands are represented in the report and no planned runner/test was skipped or disabled by the diff. The two defects above need regression coverage because the current tests miss them. No full-check rerun was needed to establish them.

## Documentation and test changes

Opened the live render-coverage subroutine, section vocabulary reference, SectionImage contract and composition producer instructions. Documented behavior changed: composition_maps_path is required, field roles are exposed, and unclassified fields fail coverage. No AREA.md occurs in the reviewed diff, so there are no AREA path listings to perform.

Test-change path classification was read from the installed akrogon repository's `src/test-files.ts` because this framework repository has no such file. It includes fixture paths.

Trailer judgments: the spine additions cite plan C1/C2/C4/C5/C6 and preserve existing expectations. The approved-render and dist-root changes adapt fixtures to the required composition input and canonical section envelope without changing their asserted outcomes. Added composition-map fixtures follow the required handoff input. Fixture HTML heading additions cite the real stage-10/11 producer, which renders block headings, and preserve planted paragraph-deletion expectations. The empty citation commits add no test changes. The polluted reconciliation and its revert cancel, and the final reconciliation reapplies the intended changes without temporary files. The net test changes have justified sources. No lesson removal occurs in the diff. No Nits or operator actions are held.

## Test-Change trailers in base..HEAD


### 469c3d9c4

- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-dropped-paragraph-nonfirst-route/composition-maps/templates/family.json new required handoff input composition_maps_path; map binds each data stem's entries so expected sets still cover the planted-missing paragraphs`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-scalar-drop/composition-maps/templates/home.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-typed-drop/composition-maps/templates/home.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-missing-page-map/composition-maps/templates/home.json same reason (halt fixture runs no expectations but the context still requires the path)`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-collection-dynamic-no-route-field/composition-maps/templates/drain-cleaning.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-content-reference/composition-maps/templates/home.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-data-comments-emphasis/composition-maps/templates/home.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-nested-shared-final-segment/composition-maps/templates/claim-thank-you.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/composition-maps/templates/family.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-secondary-archetypes/composition-maps/templates/family.json same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-typed-payloads/composition-maps/templates/home.json same reason`

### 8be282aea

- `Test-Change: .claude/hooks/tests/approved-render-coverage.test.ts extractDataFiles now requires compositionMapsPath and entry-shaped data; synthetic map written in-test, pairing assertion unchanged`
- `Test-Change: .claude/skills/dev-build-emdash/test/gates/coverage-dist-root.test.ts handoff gained required composition_maps_path input; dist_root assertions unchanged`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-dropped-paragraph-nonfirst-route/project/dist/about/index.html blocks[].heading is copy-role and the producer renders it as h2 (spine stage-12); committed dist omitted it, headings added to keep the planted-missing count intact`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-dropped-paragraph-nonfirst-route/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-scalar-drop/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-typed-drop/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-collection-dynamic-no-route-field/project/dist/services/drain-cleaning/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-content-reference/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-data-comments-emphasis/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-nested-shared-final-segment/project/dist/botox-filler/claim-thank-you/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-nested-shared-final-segment/project/dist/hydrafacial/claim-thank-you/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/project/dist/services/plumbing/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-typed-payloads/project/dist/index.html same reason`

### 89d38e900

- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-dropped-paragraph-nonfirst-route/project/dist/about/index.html blocks[].heading is copy-role and the producer renders it as h2 (spine stage-12); committed dist omitted it, so headings were added to keep the planted-missing count intact`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-dropped-paragraph-nonfirst-route/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-scalar-drop/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-typed-drop/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-collection-dynamic-no-route-field/project/dist/services/drain-cleaning/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-content-reference/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-data-comments-emphasis/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-nested-shared-final-segment/project/dist/botox-filler/claim-thank-you/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-nested-shared-final-segment/project/dist/hydrafacial/claim-thank-you/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/project/dist/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/project/dist/services/plumbing/index.html same reason`
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-typed-payloads/project/dist/index.html same reason`

### ea3eb1358

- `Test-Change: .claude/hooks/tests/approved-render-coverage.test.ts extractDataFiles now requires compositionMapsPath and entry-shaped data; synthetic map written in-test, pairing assertion unchanged`
- `Test-Change: .claude/skills/dev-build-emdash/test/gates/coverage-dist-root.test.ts handoff gained required composition_maps_path input; dist_root assertions unchanged`

### 412288e26

- `Test-Change: .claude/hooks/tests/composition-spine.test.ts plan C1/C2/C4/C5/C6: composition_maps_path input, canonical SectionImage pass, label-body pair pass/fail, shown-prop noncanonical pass/fail, archetype prose deletion fail, unclassified-field report.`

## 2026-10-17 check.repair

Starting head: `469c3d9c484b55f6a037432de754783aaddfac12`. Repaired head: `29f3a7f19`. Reviewed both initial reviews. No operator action or live-resource grant is needed for these local changes. No locked design decision or existing test expectation was changed.

### Repairs

- **B-F1 product fix:** reproduction commit `160757379`, product commit `7d0a57fdb`. Removed the root-object shortcut, so unknown nested fields reach classification. The added spine case is a synthetic variation of recorded plumbing data, exercising brief C6. It was red on the starting product and green after the deletion. Existing fixture-expectation correction remains with A below.
- **B-F2:** reproduction commit `06bcd762c`, product commit `ed4458c1b`. Preserve shown literal prop names and values, then pass them through the existing data walk with the binding's section role. Deleted the separate scalar flattener. Both data and literals now share link, asset, structure and copy classification. The reproduction changes the recorded CTA binding to the producer-supported shown literal destination, keeps the built link unchanged, and verifies it passes without expecting the destination as text.
- **A-F1:** doc commit `9fd1e5e36`. The library INDEX now describes required composition input, role projection, shown literals, unknown-field failures and both report-level and route-level unclassified arrays. Before: `collectTypedValues` and skipped-key prose described deleted code. After: the contract describes the shared classification walk.
- **A-F2:** doc commit `29f3a7f19`. Missing-paragraph findings now require a positive missing count. Each unclassified path gets `RENDER_DATA_UNCLASSIFIED:<route>:<path>` with its data file and path in repair items. Before: an unclassified-only failure yielded `RENDER_PARAGRAPH_MISSING:<route>:0` and no excerpt. After: the path itself is a finding and can reach the repair agent. These are agent-consumed procedures, so no wording test was added.

Each behavior finding has its own red-test commit and product-fix commit. Each doc finding has its own commit. Both reproduction commits carry `Test-Change` trailers citing their sources. Searched the extractor's walk/emission/literal call sites: the root-object shortcut was unique, and the only role-bypassing literal path was `literalValues` → `flattenScalars` → `appendLiteralValues`; the flattener is now removed. This is the first repair round, not a repeated earlier repair.

### Kept evidence

All cited logs below were read back with `akrogon log`.

- `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792271611801-1268487.log` — expected fail, received pass for the unknown nested field.
- `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792271621173-1275557.log` — the same command and test now pass.
- `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1792271633136-1286149.log` — correct literal-link output received fail.
- `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1792271641821-1290780.log` — the same command and test now pass.
- `check repair-A-F1-doc: 0 implementation/check-repair-A-F1-doc-1792271665223-1302192.log` and `check repair-A-F2-doc: 0 implementation/check-repair-A-F2-doc-1792271675025-1309428.log` keep the before/after doc diffs and commits.
- `check spine-roles: 0 implementation/check-spine-roles-1792271675785-1309599.log` — exact planned command `bun test ./.claude/hooks/tests/composition-spine.test.ts`, 79 passing tests after all repairs, including the pre-existing recorded real Astro build, baseline render coverage and the planned C1/C2/C4/C5/C6/C8 cases. Those planned proofs were written by A and pass on B's repaired head.
- `check render-fixtures: 1 implementation/check-render-fixtures-1792271676046-1310062.log` — exact planned fixture command, 11 pass and one stale expectation fails. This is caused by B-F1, so no unrelated-failure retry/known-red disposition applies. The ordinary-paragraph deletion fixture still passes, preserving C3's missing-copy proof, but the complete fixture command is not green.
- `check repair-fixture-path: 0 implementation/check-repair-fixture-path-1792271695397-1326489.log` — the existing comments/emphasis fixture has `unclassified: ["cta.content"]`, confirming the remaining mismatch is its prior pass expectation.
- `akrogon verify` on committed head `29f3a7f19437941bd8b7c9bcb1693820f3961a42`: green. `verify cheap: 0 implementation/check-cheap-1792271712691-1311337.log`, read back with `akrogon log`. This required-check result does not erase the separately recorded red planned fixture proof.

C7's role/loader proof inputs did not change in repair, so its earlier green evidence is retained. All extractor-dependent planned proofs were rerun. No merge_checks command was run.

### Handed to A

- **B-F1 residual:** reconcile `pass-data-comments-emphasis`'s existing pass expectation with brief C6: its unbound root `cta.content` now correctly reports unclassified and fails `/`. The exception is **correction of a test expectation**, reserved for A by check-issue. Existing tool: `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`. Preserve its comments/emphasis coverage while making the fixture's input and expected outcome agree with C6, then rerun the complete planned fixture command. B leaves the fixture and its expectation unchanged.

No other Fix is handed off. No reusable Nit is held by B. A's N3 concern now has the dedicated nested-field reproduction; no out-of-contract cases were given tests or new issues.

## 2026-10-17 re-check after check.fix

Verdict: **ready**. No open Fixes, operator actions or Nits held by B.

Prior reviewed base/head: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7` / `469c3d9c484b55f6a037432de754783aaddfac12`. Refreshed base/reviewed head: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9` / `4a88a554de6364f6a1af7dc70819a238c95772d1`.

Re-read the skill, ponytail, lesson rule, brief, design, plan including notes, implementation report and earlier B review/repair entry. Reviewed only repair changes. Independently ran `git range-diff bfa6c4fbb..469c3d9c4 fabb2d1be..4a88a554d`: all eleven original commits are unchanged (`=`), followed by seven added repair commits. No changed original commits or conflict resolutions appeared. Main's commits were not reviewed as repair. Evidence: `check recheck-range: 0 implementation/check-recheck-range-1792271873463-1545456.log`, read back with `akrogon log`.

### Earlier findings

- **B-F1 resolved:** `c2c15233e` (formerly `7d0a57fdb`) removes the root-object skip. `ae9e64dc7` reproduces the nested-unclassified outcome. A's final `4a88a554d` removes only the unsupported never-rendered root `cta` object from the comments/emphasis pass fixture. This correction is grounded in brief C6. HTML-comment stripping, emphasis and snake_case fixture content and expectations remain. The negative nested-field behavior remains guarded by the named spine reproduction, so deleting this obsolete fixture content does not remove its regression protection. The earlier red fixture command is now green.
- **B-F2 resolved:** `c6a710337` (formerly `ed4458c1b`) routes shown literal props through the same path-aware classification walk as data. `95f734e0e` verifies the recorded CTA can use a shown literal link target without expecting the target as visible copy. Earlier red/green reproduction evidence remains applicable because range-diff shows unchanged repair content.
- **A-F1 resolved:** `3f5e3e269` updates the live library INDEX contract, collection algorithm and report shape for composition input and roles. Opened the current page and confirmed it describes the repaired implementation.
- **A-F2 resolved:** `aa9f51729` updates the live render-coverage finding and repair mapping: unclassified paths have their own findings and data-file context, while missing-paragraph findings require a positive count. Opened the current subroutine and confirmed an unclassified-only failure no longer maps to zero missing paragraphs.

No new defect was found in the repair. No AREA.md or lesson-list change occurs in the repair diff. No undocumented behavior change remains from the earlier findings.

### Current verification

Read each kept log below with `akrogon log`. The report records these runs after the fixture correction and branch refresh on reviewed head `4a88a554d`. No later changes invalidate the tests, helpers, fixtures or runner inputs. No runner configuration, skips or filters were added by repair. Existing current evidence is complete, so no duplicate test or full-check run was needed during re-check.

- `check render-fixtures: 0 implementation/check-render-fixtures-1792271800563-1424346.log`: exact planned fixture command, all 12 fixtures PASS, including the corrected comments/emphasis fixture and the ordinary-paragraph deletion case.
- `check spine-roles: 0 implementation/check-spine-roles-1792271801514-1424938.log`: exact planned full spine command, 79 tests PASS including the real build, planned positive/negative coverage outcomes and both repair reproductions.
- `check field-roles: 0 implementation/check-field-roles-1792271803649-1428893.log`: four tests PASS for C7 and the shared loader.
- `check extractor-unit: 0 implementation/check-extractor-unit-1792271803850-1429151.log`: four boundary tests PASS, covering collection of failures, halt log ownership, approved-revision pairing and current dist-root binding.
- `check typecheck: 0 implementation/check-typecheck-1792271807349-1429395.log`: TypeScript check clean.
- `akrogon verify` reports reviewed head green; its required result is `check cheap: 0 implementation/check-cheap-1792271843916-1435496.log`. This result is current and all separately planned proofs are also green.

Final diff/clean-state evidence: `check recheck-final-state: 0 implementation/check-recheck-final-state-1792271881561-1555327.log`. Worktree clean. No code changes or commits made in re-check. This check.fix pass was not a repair of a rejected merge, so the rejected-merge rerun-evidence rule does not apply.

### Repair Test-Change trailers

Unchanged original trailers remain listed and judged in the initial review. The three added repair trailers in refreshed base..HEAD are:

- `ae9e64dc7`: `Test-Change: .claude/hooks/tests/composition-spine.test.ts review-B F1 and brief C6 require nested fields outside the projection to report their paths rather than disappear`
- `95f734e0e`: `Test-Change: .claude/hooks/tests/composition-spine.test.ts review-B F2 traces page-composition Step 6b shown CTA literals to coverage; link destinations must not become visible copy`
- `4a88a554d`: `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-data-comments-emphasis/project/src/data/pages/home.json brief criterion 6 locked outcome: every field classifies as copy/link/asset/structure or reports unclassified; the root cta record holding a never-rendered content string can only fail under that contract, and the never-rendered negative case is now covered by the new stage-12 nested-unclassified case`

All three sources justify their changes. The first two add reproductions without changing prior expectations. The last removes an obsolete expectation grounded in C6 and names the replacement negative test. No planned proof has been weakened. There are no reusable Nits held by B to record as lessons.

## 2026-10-18 merge attempt: stacked verification red

Attempt: `6b8cf931-27c3-4152-ad36-1b00b97d418d`.
Rebase target / recorded built_on: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0`.
Tested stack top: `b8eae044cf578a1246ea9540c55d667dccf105ad`.
Holder's prior reviewed head: `4a88a554de6364f6a1af7dc70819a238c95772d1`.
Recorded members: schema-guide-types, meta-summary-table, mockup-dependency-kinds, template-faq-headings, font-variables, fidelity-wrapper-root, residue-verdicts, media-identity, motion-probe-scroll, noindex-dist-root, body-links, brand-override, preload-argv, page-draw-preview, file-url-paths.

Re-read merge-issue, the holder's brief, design, plan, implementation report and both reviews, plus current configuration. Confirmed the clean worktree was already at the recorded top. Did not fetch, rebase, edit code, commit or push. Gathered every stacked leaf's brief and all walk-resume leaf briefs for possible owner completion; no completion or broadcast occurred because verification failed.

Ran exactly:

```bash
akrogon verify --attempt 6b8cf931-27c3-4152-ad36-1b00b97d418d
```

Exit 1, `verify merge b8eae044cf578a1246ea9540c55d667dccf105ad: red`. Configured `cheap` is covered by the merge check; the failing configured command was:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792275723712-3500559.log`, read back using `akrogon log`, including the failing test diagnostics. The full command reached hooks:selftest, which reported 3908 pass and two fail. Other successful output does not make the merge check green.

### Failing units and cause judgment

- **M1:** `proof render > writer-generated typed payloads verify from built HTML`, `.claude/hooks/tests/writer-proof.test.ts:368`. It throws `RenderCoverageHalt: no composition_maps_path resolved from test-verify or producer handoff` at `handoff.ts:45`. The real proofCoverage caller still creates a test-verify handoff with only phase_handoff_path and dist_root. The stack adds the required composition-map contract but does not adapt this caller. This has a direct cause in coverage-roles' handoff change, so it is not an unrelated/base-only failure eligible for the retry rule. Repair must preserve the contract and wire the proof's actual composition input.
- **M2:** `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`, `.claude/hooks/tests/scratch-root-inventory.test.ts:285`. The audit reports `checkout-write .claude/hooks/tests/composition-spine.test.ts:1715 | fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');`. This is the new writeJsonFile helper added by coverage-roles, so there is a plausible direct cause in the stack diff. Its callers use temporary spine variants; the audit's checkout classification needs to be resolved without weakening its real scratch-path invariant. No unrelated-failure retry or known-red claim is made.

Supporting trace: `check merge-red-cause: 0 implementation/check-merge-red-cause-1792275764659-3556004.log` lists the actual stack changed files and locates the failing tests. `check merge-red-trace: 0 implementation/check-merge-red-trace-1792275769365-3556406.log` captures the existing caller and changed handoff contract, plus the scratch audit boundary.

Both failures arise in the required full merge command. No tests or expectations were changed at merge. With recorded members, the skill forbids an in-place commit and requires the check.fix ending to record the red stack and restore the holder for a solo turn. No merged --check or merged push was attempted.

Actual ending: `akrogon phase coverage-roles check.fix --slot B --attempt 6b8cf931-27c3-4152-ad36-1b00b97d418d` returned `stack red; holder turn restarts alone`. This rejected the stack and restored the holder for its next solo merge turn; it did not move the leaf to check.fix. No push or completion broadcast occurred.

## 2026-10-18 memberless merge attempt: repeated failures

Attempt: `fad8d26a-831a-49d6-968e-608e50dff12e`. Recorded members: none. Built-on/rebase target: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0`. Tested top: `926a5b5a10e07c8fb73867103812dfab999ce86d`.

Re-read merge-issue, configuration, brief, design, plan, report, reviews and current batch state. Confirmed HEAD equals top and worktree is clean. This is an already-applied top, so no fetch or manual rebase was performed.

Ran exactly `akrogon verify --attempt fad8d26a-831a-49d6-968e-608e50dff12e`. Exit 1: `verify merge 926a5b5a10e07c8fb73867103812dfab999ce86d: red`. The same failing configured command and arguments as the preceding attempt were invoked:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Kept evidence: `verify verify: 1 implementation/check-verify-1792275909600-3569151.log`, read back with `akrogon log`. hooks:selftest reports 3880 pass and two fail:

- **M1 repeats:** `proof render > writer-generated typed payloads verify from built HTML` throws `RenderCoverageHalt: no composition_maps_path resolved from test-verify or producer handoff`, from `handoff.ts:45` through `writer-proof.test.ts:368`. The caller's handoff still lacks the required map input.
- **M2 repeats:** `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout` reports `checkout-write .claude/hooks/tests/composition-spine.test.ts:1715 | fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');`.

These failures reproduce without the other leaves. Both have causes or a directly affected surface in coverage-roles' own diff, as documented for the previous attempt. This is not an unrelated/base-only failure eligible for another unchanged-head retry or a known-red exemption. Supporting current diff and caller evidence: `check memberless-failure-scope: 0 implementation/check-memberless-failure-scope-1792275831826-3569268.log`, read back with `akrogon log`.

The same command and units are red a second time. Under merge-issue's repeated-red rule, route to A's check.fix rather than attempting a schema-contract/proof or audit-semantics repair at merge. No mechanical generator, lint or version-only correction resolves both failures. A must wire the real composition input into the writer proof and resolve the audit finding while preserving its scratch-path invariant. The next check.fix report must include the rejected base/head above, reproducing command/arguments and the green rerun's base/head and result, as required for a red-merge repair.

No code, test expectation or design decision changed in this pass. No commit, merged --check, push or completion broadcast occurred.

Actual ending: `akrogon phase coverage-roles check.fix --slot B --attempt fad8d26a-831a-49d6-968e-608e50dff12e` printed `moved check.fix`. A now owns the repair.

## 2026-10-18 re-check after red-merge repair

Verdict: **ready**. No open findings or operator actions remain.

Rejected/reviewed merge base and head: `162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0` / `926a5b5a10e07c8fb73867103812dfab999ce86d`. Refreshed base and reviewed head: `a050863d7548f06f3ac6194746bcd636867d5428` / `0860a2640e576e61c97ef113a2cb061dcf8afb5f`.

Re-read check-issue, its references, brief, design, plan and implementation notes, report and the earlier review/merge findings. Independently computed `git range-diff 162fa4a3008f6fbf2078d96b0cced4d53e7ae2e0..926a5b5a10e07c8fb73867103812dfab999ce86d a050863d7..0860a2640`. All 18 prior commits are unchanged (`=`). The sole added repair commit is `0860a2640`, touching only writer-proof.test.ts and composition-spine.test.ts. Main's changes were excluded from repair review. Evidence: `check rereview-range: 0 implementation/check-rereview-range-1792277668524-696485.log`, read back using `akrogon log`.

### Finding confirmation

- **M1 resolved:** proofBuild copies the actual recorded writer-proof compositions into temporary custom maps whose names match the data stems. proofCoverage explicitly supplies that directory in the handoff. Existing expected routes, typed-value assertions and pass outcome remain unchanged. This supplies the missing producer input rather than bypassing the new contract.
- **M2 resolved:** the JSON helper's parameter rename removes the scratch scanner's mistaken reference to a separate file-wide binding. Its actual destination, write operation and callers are unchanged and remain under temporary spine projects. No audit code, assertion, exemption or test selection was changed. The full reproducing command now passes the audit and writer-render tests.
- Earlier **B-F1/B-F2/A-F1/A-F2** fixes remain intact: range-diff shows their commits unchanged. The comments/emphasis fixture correction is also unchanged.

No defect introduced by the repair was found. No documented behavior changed in this test-wiring repair. Opened the library INDEX to confirm the required composition-map input and custom-map lookup match the repaired caller. No AREA.md, lessons, product code or runner configuration changed. Worktree is clean and diff whitespace checks pass (`check rereview-live-proof: 0 implementation/check-rereview-live-proof-1792277685755-698026.log`). No review commits or code edits were made.

### Red-merge evidence and current proofs

The implementation report records the rejected base/head, the red command with its arguments, the new base/head and the green rerun. The configured reproducer remains the same frozen-install/own-modules/framework:verify command recorded in the preceding merge entries. A's red-merge exception permits that full rerun in check.fix.

Read the current full log using `akrogon log`: `check verify: 0 implementation/check-verify-1792277579375-68321.log`. It includes explicit PASS results for both previously failing named tests, and reaches the remaining full framework checks successfully. The report records this run on reviewed head `0860a2640`, base `a050863d7`. Thus the red-merge evidence requirement is satisfied, not merely the smaller leaf check.

Also read back:

- `check-cheap-1792276802049-48727.log`: required `akrogon verify` evidence, green on the repaired head.
- `check spine-roles: 0 implementation/check-spine-roles-1792276804060-62134.log`: 84 passing tests, including the real build and every planned render-coverage case.
- `check render-fixtures: 0 implementation/check-render-fixtures-1792277629103-688548.log`: all 12 fixtures PASS.
- `check writer-proof: 0 implementation/check-writer-proof-1792275992874-3647378.log`: 15 tests PASS after the caller repair.
- `check scratch-audit: 0 implementation/check-scratch-audit-1792275995028-3648908.log`: all three tests PASS after the parameter correction.

The two smaller repair runs precede the refresh, so the current full run's explicit PASS results independently confirm their outcomes after the refresh. No changed test, helper or fixture has only stale green evidence. Existing complete proof was reused without a duplicate run. No planned test was disabled or filtered by this repair.

### New Test-Change trailers

`0860a2640` adds:

- `Test-Change: .claude/hooks/tests/writer-proof.test.ts handoff gained the required composition_maps_path input and the proof build copies its recorded composition maps; asserted coverage outcomes unchanged`
- `Test-Change: .claude/hooks/tests/composition-spine.test.ts writeJsonFile parameter renamed so the scratch-root audit no longer classifies its write destination through the file-wide 'file' binding; helper behavior identical`

Both accurately describe the repair and cite the observed boundary failures. Neither changes an existing expectation. All other base..HEAD trailers are unchanged and retain their earlier judgments. No new Nit is held and no lesson-list update is required.

## 2026-10-18 merge attempt with dilutor-liveness: integration red

Attempt: `104e25d7-cf9f-4197-9846-02a730ac5b96`. Built-on/rebase target: `77cde526ff779a551712919dad054e7494c6cece`. Tested top: `b14147429b652759c11e2a14ec49f8c6597b9470`. Holder's reviewed head: `0860a2640e576e61c97ef113a2cb061dcf8afb5f`. Recorded member: dilutor-liveness, head `3adf43332c83018ed643f3e017c450d7f5a06409`, applied tip equal to the tested top.

Re-read the merge skill, configuration and holder's brief, design, plan, report and reviews. Confirmed the clean worktree already equalled the recorded top. Gathered the briefs and designs of both completion owners (each has one leaf). No fetch, rebase, code change or commit occurred in this merge pass.

Ran exactly:

```bash
akrogon verify --attempt 104e25d7-cf9f-4197-9846-02a730ac5b96
```

Result: exit 1, `verify merge b14147429b652759c11e2a14ec49f8c6597b9470: red`. Failing configured command and arguments:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792279941362-1272515.log`, read back with `akrogon log`. The full run reached its remaining checks, but framework:verify:core exited 1. The render-satellite group reported 144 pass and 24 fail. The failing units include site-nav, chrome-copy, contact-page, operator-photos, render-sites and favicon end-to-end tests.

### M3: stacked liveness change breaks renderer integration fixtures

The new dilutor-liveness implementation changes the shared audit from examining the unused legacy urls array to awaiting direct HTTP probes for the actual assigned references. Renderer integration fixtures invoke that audit through renderSites. Their public reference URLs are now requested during the fixture runs; the diagnostic evidence contains live 403/unverified, 404/dead and connection-failure results, which abort the site audit and surface as NETWORK_BUILD_FAILED or a missing result.json in the outer test.

Representative trace from the named failing site-nav test: a reference to the Tucson water rebate PDF has `status: 403`, `outcome: unverified`, `reason: status-403`; renderSites then throws NETWORK_BUILD_FAILED and site-nav-e2e.test.ts:42 reports `runner produced no result.json`. Favicon failures also carry recorded public reference outcomes including an energy.gov 404 and a connection failure for an ose.nm.gov PDF. These diagnostics show a real changed integration path, not an unrelated flaky test.

`check merge-red-current-diff: 0 implementation/check-merge-red-current-diff-1792279972810-1588730.log` confirms the shared audit is in the pushed stack diff. `check merge-liveness-cause: 0 implementation/check-merge-liveness-cause-1792279978401-1589137.log` shows the old legacy-array path replaced by actual HTTP probing and the renderer's audit consumer. The member's contract intentionally requires failures for these observed responses. The test integration must supply controlled boundary responses without restoring the old silent pass or weakening the production liveness verdict.

This has a direct cause in the member's diff, so the unrelated-failure retry/known-red rule does not apply. A top with members permits no repair commit. Apply the stacked check.fix ending to reject this combination, record the red member heads and restore the holder for its next solo turn. No merged --check, push or owner completion occurred. Broadcast dependencies were prepared, but no completion message was sent.

Actual ending: `akrogon phase coverage-roles check.fix --slot B --attempt 104e25d7-cf9f-4197-9846-02a730ac5b96` returned `stack red; holder turn restarts alone`. The leaf did not move to check.fix. The command will start coverage-roles alone on its next turn.

## 2026-10-18 memberless merge verification: green

Attempt: `60fefef4-8e04-4051-acb9-02a1d02a0306`. Built-on/rebase target: `77cde526ff779a551712919dad054e7494c6cece`. Tested top: `481c0bf0ff440446d78465c5399b3651f7aa47c7`. No members. The rejected dilutor-liveness member is excluded.

Re-read merge-issue, current configuration, brief, design, plan, implementation report, both reviews and batch state. Confirmed HEAD already equalled the recorded top and the worktree was clean. No manual fetch, rebase, code edit or commit was made. Gathered the completion owner coverage-roles' sole leaf brief and owner ISSUE.md.

Ran `akrogon verify --attempt 60fefef4-8e04-4051-acb9-02a1d02a0306`. Exit 0: `verify merge 481c0bf0ff440446d78465c5399b3651f7aa47c7: green`. Required merge result: `verify verify: 0 implementation/check-verify-1792280750726-1597344.log`, read back with `akrogon log`. The complete configured framework:verify command passed, including the core checks. There are no configured advisory checks or held Nits.

No external mutation grant was needed for checks. No manual push was attempted. The next command validates the receipt and test-change citations before the command-owned fast-forward push.

`akrogon phase coverage-roles merged --slot B --check --attempt 60fefef4-8e04-4051-acb9-02a1d02a0306` returned `ok`, accepting the tested top and citations. Completion owner's brief is gathered. Proceeding with the command-owned push and completion move.

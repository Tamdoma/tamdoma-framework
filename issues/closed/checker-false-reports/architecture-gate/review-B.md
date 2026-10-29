# Review B: architecture-gate

Date: 2026-10-28
Phase: check.review
Base: `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`
Reviewed head: `6955c0379ae0074042e0c4d2b05fd8d7d722de7d`
Verdict: **fix**

## Fixes

### F1: Single-quoted frontmatter constants are rejected

Location: `.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js:209-214`.

Criterion 4 requires a frontmatter constant holding the map classes to work in `class:list`. In a temporary copy of the existing `check12-pass` project, change only BlockId's declaration to:

```astro
const proseClasses = 'prose prose-indigo antialiased';
```

Keep its existing `class:list={['block-id', proseClasses]}` and map entry. The unchanged control passes, but this component fails with `expected map proseClasses`. The identifier reaches the assignment matcher, which accepts only double quotes and backticks. These are the same classes on the same container, so the pre-page gate blocks a valid component. Criterion 4 does not restrict the constant's quote delimiter.

Fix the shared constant resolution and add a regression case to the existing self-test. This is a named criterion-4 outcome, not a request to evaluate arbitrary JavaScript.

### F2: Conditional text inside a template certifies missing classes

Location: `.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js:322-326`, consumed at lines 198-203.

Criterion 6 requires a container missing its map classes to fail, including conditional classes that are not certain to apply. In another temporary copy of the same project, replace BlockId's class attribute with:

```astro
class:list={[`${false && 'prose prose-indigo antialiased'}`]}
```

The expression produces the string `false`, containing none of the map classes, but check 12 returns `ok: true`. `collectClassValue` adds the entire unevaluated template body to `strings`, so the map's class string inside the conditional expression satisfies `includes(mapProseClasses)`. This lets the gate approve an unstyled Markdown container, violating criterion 6 and D5's unconditional-certification rule.

Count only unconditional template text and the supported resolved identifier interpolations. Add a regression case that keeps this conditional template rejected while preserving the required template/identifier forms.

Both failures are demonstrated by `check review-b-criteria-executed: 0 implementation/check-review-b-criteria-executed-1793224375315-3286401.log`, read back through `akrogon log`. The command is diagnostic: exit 0 means it completed all three observations, not that the two criterion outcomes passed. It copied the existing fixture under the system temporary directory, changed only the source shown above, called the exported real check, and printed each complete source and result. All temporary copies were removed.

## Verification

- `check review-b-selftest: 0 implementation/check-review-b-selftest-1793224393783-3287388.log`, read back: `[PASS] markdown field fixtures verified`. This is the plan's exact `bun run test:sb-arch-markdown-fields` command, run after all reviewed code/test/helper changes.
- `akrogon verify` accepted receipt `a21f753d-2236-4245-b850-4fe7bfbdb6f3` for tree `da8a71bd7e8d3b4712176a7b71e42a79dcf509d4`. That is the tree of both the reported pre-amend head and the reviewed head. Configured checks pass. The configured cheap suite does not run this self-test, so its separate result above matters.
- Implementation's red-head log was read back: `check arch-gate-selftest-red-head: 1 implementation/check-arch-gate-selftest-red-head-1793224001115-3051592.log`. It shows the intended mdInline, map-path, whole-tag, legacy-list, conditional-entry and check-13 failures. The final implementation proof was also read back: `check arch-gate-selftest-impl4: 0 implementation/check-arch-gate-selftest-impl4-1793224185140-3186239.log`.
- No planned command was skipped, filtered or disabled in the diff. No proof-command correction was claimed or needed. The existing suite calls the real checks without mocking them, but does not catch F1 or F2.
- `git diff --check` passes and the worktree is clean. No code, tests, or commits were changed during review.
- The first diagnostic attempt failed because of shell quoting. The following stdin-based attempt executed no Python and provides no evidence. Only the completed `review-b-criteria-executed` observations above are used.

## Contract and scope review

Criteria 1, 2, 3, 5 and 7 are satisfied by the inspected implementation and current self-test. Criteria 4 and 6 remain incomplete as described above. The map lookup is shared with check 13. The planned exclusions, including scan-helpers.js and component-map.js, are unchanged.

Opened the live pre-page-gate documentation, content-rendering-helpers.md, and the four rendering references named by D2. The revised hard rule correctly distinguishes block md() from inline mdInline(), and agrees with those references. No AREA.md or index pointer changed. No lesson line was removed. No live grants or operator action were needed.

## Test-Change trailers

Compared `565f50ed069dc24b75cdc428ad8551ffbc4b95ed..HEAD` using the installed `src/test-files.ts` rule. All changed pre-existing matched fixture paths have trailers. The script path has additional trailers although its basename is not matched by that rule.

Judgment: the mdInline expectation correction is justified by criterion 1 and Q3, which explain that mdInline emits no wrapping paragraph. The replacement md() negative preserves the invalid-nesting guard. Existing check-13 expectations were strengthened for the three map forms required by criterion 7. Other fixture additions follow criteria 3-6 and #453. The product commit changes only check-8 documentation/output in the self-test script, matching its trailer. No unsupported expectation removal was found.

Exact trailers follow, grouped by commit:

```text
6955c0379
Test-Change: .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js — check-8 header comment, banner and summary text drop mdInline per Q3; no self-test expectation changed

22b3ad874
Test-Change: .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js — adds check-8 mdInline pass/md() fail cases, check-12 pass/fail fixture runs, doc rule-1 assertion to runMarkdownFieldSelfTest
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail/component-library/_component-map.json — adds prefixed and bare-form markdownFields entries
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail/project/src/components/blocks/BlockPrefixed.astro — bare interpolation under src/components/-prefixed entry
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail/project/src/components/sections/BlockBare.astro — bare interpolation under bare-filename entry
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass/component-library/_component-map.json — adds prefixed and bare markdownFields entries, markdownFields on service-grid entry
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass/project/src/components/sections/SectionServiceGrid.astro — mdInline render under prefixed entry
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass/project/src/components/sections/BlockBareOk.astro — mdInline render under bare entry
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail-nested-md/project/src/components/blocks/BlockParagraphMisuse.astro — <p set:html={md()}> negative replacing flipped mdInline fixture
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/component-library/_component-map.json — proseClasses map over all three astroComponent path forms
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/sections/BlockBare.astro — bare entry, class= pass
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/sections/SectionRel.astro — rel-path entry, class:list string pass
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/blocks/BlockPrefix.astro — prefixed entry, class= pass
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockId.astro — class:list frontmatter-constant pass
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockCondTrue.astro — object entry with literal true preserved pass
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/blocks/BlockGtBefore.astro — > inside class value before prose classes
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockGtAfter.astro — > inside class value after prose classes preserved pass
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockGtExpr.astro — > inside class:list expression before certifying entry
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/blocks/LegacyList.astro — contentAreaClasses* inside class:list legacy pass
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/component-library/_component-map.json — matched and wrong-folder proseClasses entries
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockCondObj.astro — object entry non-true value must fail
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockCondExpr.astro — cond && x entry must fail
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockMissing.astro — missing prose classes must fail
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockSlaList.astro — other folder's same-named entry must not judge it

```

## Nits and operator actions

None.


## check.repair: 2026-10-28

Starting head: `6955c0379ae0074042e0c4d2b05fd8d7d722de7d`.
Repaired head: `59b93e0047a82e1339557631e6be7e7f251e8f85` (same tree as verified product head `2ec649d5e98460e41373dd48f6733320ff281c06`).
Result: all five Fixes repaired. No handoffs or operator actions remain.

| Finding | Reproduction commit | Fix commit | Result |
| --- | --- | --- | --- |
| review-B F1 | `c64f0e0d7` | `ceda46fd7` | Single-quoted frontmatter class constants pass. |
| review-B F2 | `ff1cb8e40` | `ad4a6c0c9` | Conditional class text in inline and assigned templates no longer certifies missing classes. |
| review-A F1 | `550142cee` | `290106073` | Check 8 rejects md() paragraphs past quoted child selectors by reusing the existing enclosing-tag scanner. |
| review-A F2 | `7891f813c` | `ee576716c` | Unquoted object keys with literal true certify classes. |
| review-A F3 | Not required for a documentation command fix. | `2ec649d5e` | The documented grep matches md( while permitting mdInline(. |

Each code Fix has its own reproduction commit, shown red before the product fix, followed by its own product commit and green run of the planned `bun run test:sb-arch-markdown-fields` command. Existing expected outcomes remain unchanged. The four reproduction changes are the only tests written in this repair. The changed pre-existing fixture paths carry Test-Change trailers citing the finding and brief outcome. The two self-test additions also carry trailers.

F2 was repaired at both reachable sources: direct template attributes and quoted frontmatter assignments referenced by a class attribute. The shared collector now separates unconditional text from interpolation expressions using the existing brace matcher. Supported identifier interpolations still resolve. Searching the script directory found one assignment resolver and one template collector; the resolver now reuses that collector instead of certifying the raw assigned template.

For review-A F3, the same proof extracts and runs the actual documented grep against temporary Inline.astro and Block.astro files. Before repair it incorrectly lists both. After repair it lists only Block.astro. The surrounding prohibition already prescribes mdInline for inline rendering and needs no wording change.

All evidence below was read back with `akrogon log`. The intentional red runs fail because of the reproduced defects in this leaf, so no unrelated-red retry or base-red filing applies.

```text
check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-b-f1-red-1793224564794-3434798.log
check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-b-f1-green-1793224575856-3439409.log
check repair-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-b-f2-red-1793224618036-3455405.log
check repair-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-b-f2-green-1793224618458-3455786.log
check repair-a-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-a-f1-red-1793224641380-3462772.log
check repair-a-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-a-f1-green-1793224641757-3462976.log
check repair-a-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-a-f2-red-1793224662473-3467428.log
check repair-a-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-a-f2-green-1793224662849-3467638.log
check repair-a-f3-before: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-a-f3-before-1793224679312-3468362.log
check repair-a-f3-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-a-f3-after-1793224679481-3468488.log
check repair-final-selftest: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-final-selftest-1793224707311-3479621.log
check repair-template-preservation: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-template-preservation-1793224732875-3517834.log
check repair-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-final-diff-1793224707104-3479414.log
```

Final planned proof: `repair-final-selftest` passes on the repaired committed head, after the latest test/helper changes. All original A-authored criterion assertions still run. Supplementary temporary-fixture observations confirm identifier interpolation, plain template constants, and legacy contentAreaClasses interpolation still pass. These observations supplement the planned proof. They do not replace it.

Final configured checks: `akrogon verify` exited 0 with `verify leaf 2ec649d5e98460e41373dd48f6733320ff281c06: green`. No merge checks were run. The final repair diff passes `git diff --check`, and the worktree is clean.

Temporary proof fixtures were removed on both success and failure. No temporary helpers were left in the repository. No brief, design, runner configuration, dependency or lockfile changed. The documented behavior change is limited to the stale validation command identified by review-A F3.

A's N1 has no confirmed source, and N2 describes the explicit exclusion of arbitrary expression evaluation. B holds no reusable Nit to record and no unresolved Fix.

The first move to merge refused the two new fixtures because frozen-test citations are required for new paths too. Separate empty commits `ccf9649c9` (review-A F1) and `59b93e004` (review-A F2) add those Test-Change trailers. `git diff --exit-code 2ec649d5e HEAD` confirms no file changed. Evidence read back: `check repair-final-citations: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/architecture-gate/implementation/check-repair-final-citations-1793224820491-3649034.log`. `akrogon verify` on the final head reuses green receipt `c5dcacce-a5cc-4c73-a60d-01e6441e5ca0` for tree `291ec3feb73da429efd263a63d44901954918b54`.

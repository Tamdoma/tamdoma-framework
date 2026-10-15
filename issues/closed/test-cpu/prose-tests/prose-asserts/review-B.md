# Review B — prose-asserts

Date: 2026-10-14
Base: d79a6b8f76f001b81db4059f4c8c4141731b37d4
Reviewed head: c33e2695b0f5d131369a9a29807643c4bb6162c5
Verdict: fix

Read brief, locked design, plan, implementation report, both inventories, classification, worker briefs, reference index, hooks AREA/README and testing guide. Debate is disabled, so no positions/rebuttal files are expected. Reviewed the whole 26-file diff blind. No code commits or permanent worktree edits made.

## Fixes

### F1 — Wording pins remain, including new prose anchors

Source: normal wording edits to shipped page-assembly instructions and the local-business website blueprint. At `.claude/hooks/tests/page-assembly-fidelity-carrier.test.ts:60`, the test still requires `HOME, CUSTOM, and named-template pages`. At `analytics-config-contracts.test.ts:117-118`, the test still selects a line using `Integrations file exists`. These are English phrases, not parsed runtime fields. The diff touches both tests but leaves these pins.

Concrete proof on reviewed head: reworded `HOME, CUSTOM, and named-template pages` to `HOME pages, CUSTOM pages, and named-template pages` in `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`, and `Integrations file exists:` to `The integrations file is present:` in `.claude/workspaces/website/blueprints/local-business-website.md`. All field names, page-kind tokens, paths, headings, tables and frontmatter stayed intact. `akrogon run-check --name review-B-wording-probe -- bun test --isolate ./.claude/hooks/tests/page-assembly-fidelity-carrier.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts` exited 1: 6 pass, 2 fail. Run ID: 71da8357-5b09-499f-80b6-bbf25713dfd8. The failures name exactly the retained English phrases.

Reverted both edits. The same test arguments through `akrogon run-check --name review-B-wording-restored` exited 0: 8 pass, 0 fail. Run ID: 36597217-8b00-4dba-9248-3054a08cb66e. `git status --short` is empty. These are criterion failures, not speculative handmade-input concerns: wording-only edits are the explicit DC1 scenario. Current consequence: ordinary wording changes still break the affected lanes. Hits brief DC1/DC2 and plan C1/C2.

Also, `test-verify/test/spec-contracts.test.ts:52,150` replaces old English anchors with `renditions=rendered report slice` and `renditions=declared target artifacts`. The checks in `verify-spec-contracts.ts` never parse `renditions` (no matches); `replaceAnchor` still demands exact English values. This does not satisfy D5's parsed-anchor requirement. Delete the cases if no parsed anchor supports their purpose, as D5 already permits. Reclassify the retained sites against actual consuming code, rather than declaring all remaining assertions F/L/H.

### F2 — Non-markdown regression checks were deleted outside the locked scope

Source: `.claude/hooks/tests/client-voice-spine.test.ts` stage-4 satellite checks. `prepare(root)` runs the real prepare-briefs script, and `preparedBriefs(root)` reads generated JSON. `recordedBriefs()`, `dispatchDirs()` and `recorded(..., 'transcript.jsonl')` read recorded JSON/JSONL artifacts. The deleted ban-key assertion and whole transcript/handoff test read these artifacts, not committed instruction markdown. The implementation report/classification explicitly admits this mismatch but deletes them anyway under D3, whose rule applies to committed docs.

Current consequence: existing checks on generated brief fields and recorded dispatch artifacts disappear despite the design explicitly excluding non-markdown assertions. The `Test-Change` citation to wording-only assertions in committed markdown does not authorize these deletions. Restore these out-of-scope assertions. Another clear instance is `website-writer-context.test.ts` deleting `the SEO conversion manual is deleted`, an `existsSync` filesystem check rather than an English wording assertion. Restore that assertion too. Hits locked design `Excluded: any non-markdown assertion`, leaf architecture `only edits or deletes those assertions`, and the review rule requiring a valid cited outcome for existing test deletions.

### F3 — A kept runtime field token was removed with its prose neighbor

Source: `.claude/hooks/tests/research-route.test.ts` deleted the entire location-page test, including `expect(text).toContain('inputs.area_facts')`. This is a literal input field, not English. The real writer instruction `.claude/skills/write-content/subroutines/units/location-page.md:118,184` consumes it, and `write-content/scripts/allocate-area-facts.ts:119,144` reads/writes `inputs.area_facts`. Existing local-area-facts tests check recorded specs, and website-writer-context checks prep/templates, not this unit instruction.

Current consequence: the assertion tying the shipped location-page instruction to the allocated runtime input is removed, contrary to the keep rule. Keep the minimal `inputs.area_facts` assertion while deleting English pins. Hits brief's literal-token keep rule and plan D1/D2. The inventory misclassified this token as P; that classification does not override the brief.

### F4 — Required per-file DC1 proof is absent from the handoff

Source: `implementation/report.md` claims 17 + 6 + 26 markdown probes, but gives only counts and directory examples. No artifact records the per-file before/after sentences, corresponding green reading-lane command/result, and revert. Worker briefs are instructions, not worker proof reports. The available lane logs show ordinary test output, not which markdown edits were present during execution.

Current consequence: the report cannot establish the explicit wording-edit outcome for every affected file, and it incorrectly declares no unverified criteria. F1 demonstrates why ordinary green tests cannot substitute for this experiment. Hits brief DC1 and plan C1 (files listed verbatim, sentence, green lane, revert), including N3's requirement to name samples and full walk scope. Complete or recover the required per-file evidence, without adding test machinery. Existing lanes provide the machinery already.

## Verification evidence

- Reused implementation logs for the unchanged reviewed head rather than repeating the full checks. `check-cheap-1792008871980-1571067.log` records base d79a6b8f... and head c33e2695b..., and report records `akrogon verify` green on that head. Required checks run through verify, not an independent full-check invocation.
- Inspected the latest hooks-selftest, aliases, integrations, test-verify, image-slots, canonical-data-source, skill-scan, deploy-core, satellite, satellite-content, backlink-pull and edited-hooks logs. All inspected latest logs are green. Latest hooks-selftest log actually reports 3655 pass / 0 fail, not report's 3707. This numeric report discrepancy alone is not a separate blocker.
- No changed package.json, AREA.md or learnings/LESSONS.md. Deleted files are the two planned files. No lesson-removal or AREA-pointer audit is applicable.
- Read `.claude/hooks/README.md` Skill Shape Scan section for the changed scanner behavior. It describes shape enforcement generically and does not promise the removed canonical sentence check. No documented behavior claim requires correction.
- Setup before the dependency-using probe: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0. No live grants or external fixtures used. Temporary tracked-markdown edits were reverted and the worktree is clean.
- No required-check rerun needed: code unchanged and current green check evidence exists. The deliberate wording-probe failure has a direct leaf-criterion cause, so the unrelated-failure retry rule does not apply.

## Test-Change trailers

All changed old test files have trailers. Units A/B cite the brief appropriately for their planned batch changes. Unit C's citation fails for the non-markdown deletions in F2 and the literal-token deletion in F3. Trailer presence alone does not validate scope or classification.

```text
c33e2695b0f5d131369a9a29807643c4bb6162c5
Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/landing-writer-context.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/website-writer-context.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/extension-selection-flow.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/strategy-output-relocation.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/research-voc-context.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/research-route.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/page-assembly-fidelity-carrier.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/orchestrator-wrapper.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/retirement-signals.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/context7-connector.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/workflow-forbidden-phrases.test.ts prose-asserts brief: file deleted, held only a wording-scan test
Test-Change: .claude/hooks/tests/media-manifest-relocation.test.ts prose-asserts brief: file deleted, held only a wording-scan test
0846ae09630f253ceb66a3f2c81dd516bd07ca19
Test-Change: .claude/skills/test-verify/test/spec-contracts.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/skills/design-bootstrap-image-slots/test/scaffold.test.js prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/hooks/tests/scan-skill-shape.test.ts prose-asserts brief: wording-only assertion deletion
535f90cbbc611e98fe6d012a1b0d13d5f68d0320
Test-Change: integrations/tests/seo-spider-subroutines.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: integrations/tests/lens.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts prose-asserts brief: wording-only assertion deletion
Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts prose-asserts brief: wording-only assertion deletion
```

## Nits and operator actions

None.

## check.repair — 2026-10-14

Input head: c33e2695b0f5d131369a9a29807643c4bb6162c5.
Repaired head: 3a75cf0de20914eea39789bf924147d09a652b2a.
Read both reviews for the input head. Review A's F1 and review B's F1 are distinct findings; references below name their seat.

### Repaired: A-F1 — stale scanner contract

Commit: `3a75cf0de20914eea39789bf924147d09a652b2a` (`docs(prose-asserts): align lane guidance with scanner behavior`). Only `.claude/workflow/skill-shape-contract.md` changed.

Before: the section said directives `must carry the following sentence verbatim`, `The scanner matches the sentence exactly; a paraphrase is a violation`, and the scanner owned `cross-skill lane annotations`. Its form-specific adjacency and fence rules described deleted code.

After: the canonical sentence remains recommended guidance; `Its wording and placement are not enforced by the skill shape scanner` and `Equivalent wording is allowed`. Removed obsolete adjacency/fence enforcement detail and the scanner-ownership claim. Retained the frozen `cross-skill-lane-annotation` anchor, section title and citation entry. The runtime handoff and Skill-lane requirements remain in the contract.

Evidence: inspected the before/after diff and the scanner's current `scanRepo` calls. Existing contract-reader proof passed: `akrogon run-check --name repair-B-contract-reader -- bun test --isolate ./.claude/hooks/tests/page-line-contract.test.ts`, exit 0, 5 pass / 0 fail, run `7a975689-7004-437c-9aa8-00f8acabcb2e`. Planned proof B did not write passed: `akrogon run-check --name repair-B-skills-scan -- bun .claude/hooks/scripts/scan-skill-shape.ts`, exit 0, compliant=92 failures=0, run `d360814b-30d5-4aef-a4e0-674bf8a850bf`. Both ran on the exact content committed at the repaired head. No new test or wording assertion was written.

Dependency setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0, no package changes. No live grants, external resources or proof fixtures were needed. Existing green leaf-check evidence is retained for unchanged inputs; neither `akrogon verify` nor merge checks was run during repair.

### Handed to A

- **B-F1:** correcting/removing retained prose expectations in page-assembly-fidelity-carrier, analytics-config-contracts and spec-contracts is a test-expectation correction, reserved for A. Correct the classification too. The prior probe (run `71da8357-5b09-499f-80b6-bbf25713dfd8`) already proves DC1 red, and restoration run `36597217-8b00-4dba-9248-3054a08cb66e` proves ordinary head green.
- **B-F2:** restoring the excluded assertions in client-voice-spine and the filesystem-existence assertion in website-writer-context changes existing test expectations, reserved for A. Restore only the out-of-scope deletions, not the intended committed-markdown prose deletions.
- **B-F3:** restoring the kept `inputs.area_facts` expectation in research-route is a test-expectation correction, reserved for A. Keep the minimal runtime token rather than the removed English neighbors.
- **B-F4:** finish the per-file wording proof alongside B-F1's required test-expectation corrections. The acceptance outcome is already red on the current expectation set, so the final green proof depends on the A-only correction and cannot be claimed in this pass. This is an evidence gap with working machinery, not missing proof machinery. Existing artifacts and the surviving `prose-asserts-u1-cmdlogs` were checked for recoverable named sentence/revert evidence; none was found. The report's counts are insufficient. A must list each file (or N3 sample and full scope), before/after sentence, exact reading-lane command/result and revert after its corrections. These runs must follow the latest assertion/helper/input change.

No locked brief/design edits, widened live actions, operator actions or reusable Nits. Worktree clean after the documentation commit. Destination: check.fix for A's test-expectation corrections and their dependent proof.

## check.review re-check — 2026-10-14 (repair report dated 2026-10-15)

Verdict: fix. B-F4 remains unresolved. No new code defect found in the repair.

Prior reviewed base/head: `d79a6b8f76f001b81db4059f4c8c4141731b37d4` / `c33e2695b0f5d131369a9a29807643c4bb6162c5`.
Handed-off base/head: `57d386df7adc1dcc994a1d56724d46b30faac393` / `3d2d8131ca3425d2ba47cb5a87477a215315c9c4`.

Reread current check-issue skill, ponytail reference, lesson rule (resolved through the skill symlink's real parent at `/home/ivan/Work/infra/akrogon/skills/lesson-rule.md`), leaf brief/design/plan and implementation report. Computed `git range-diff d79a6b8f76f001b81db4059f4c8c4141731b37d4..c33e2695b0f5d131369a9a29807643c4bb6162c5 57d386df7adc1dcc994a1d56724d46b30faac393..3d2d8131ca3425d2ba47cb5a87477a215315c9c4`: the original three implementation commits are unchanged (`=`). Reviewed only the two added commits, `61a31904a` (rebased B documentation repair) and `3d2d8131c` (A test repairs), not main's new commits. No merge-rejection replay is involved.

### Earlier findings

- A-F1 closed: skill-shape-contract.md says annotation is recommended guidance with equivalent wording allowed, removes scanner-ownership and obsolete adjacency claims, and retains its frozen anchor.
- B-F1 closed in code: HOME assertion reduced to its literal, analytics selects by the runtime field, and the two unparsed-anchor tolerance cases plus their unused helper are deleted as D5 permits. Replayed the exact two earlier wording substitutions on the repaired head, preserving literal tokens, paths, frontmatter and headings. `akrogon run-check --name recheck-B-wording -- bun test --isolate ./.claude/hooks/tests/page-assembly-fidelity-carrier.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts ./.claude/skills/test-verify/test/` exited 0, 52 pass / 0 fail, run `61975df3-9443-4fd1-9d3d-1f60c3ca516a`. This also supplies a current run of the changed spec-contracts tests (44 test-verify tests, plus 8 hooks tests). Both markdown substitutions reverted. Worktree clean.
- B-F2 closed: client-voice-spine content exactly restores the original generated-artifact checks; website-writer-context restores the filesystem assertion. The post-repair official hooks log includes both restored tests.
- B-F3 closed: minimal inputs.area_facts assertion restored; post-repair official hooks log includes it. No English neighbors restored.

### B-F4 remains Fix — DC1 evidence is incomplete and predates the repaired test set

Criterion: brief DC1 / plan C1 requires an actual wording edit and green reading-lane proof for every affected document, with the file and edit recorded. This is the original evidence finding, not a newly expanded acceptance criterion.

The repair adds a useful file manifest and logs, but its claim that this proves the repaired head is contradicted by those logs:

1. `check-dc1-probe-test-verify-1792011446272-1614189.log:40,57` still runs `an equivalent wording change passes the check` and `an equivalent wording change preserves the contract`. Those tests were deleted by the repair. It reports 46 tests, while the current test-verify suite has 44. Thus it is not a post-correction run.
2. `check-dc1-probe-hooks-1792011429907-1115313.log:5677` runs `(b) every brief carries ed-07`, the old test name before the restored ban-key expectation. The log reports 3655 tests and lacks the restored location-page and filesystem cases. The later official normal hooks run has all three restored cases and 3658 tests. A normal green run without the wording edits does not prove DC1 after those edits to the test set.
3. The TSV marks `.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md` as SKIP. That document is a named deleted-assertion source in plan Unit B, and it contains prose: `Regenerate only the SVG reference assets when design tokens changed and the slot plan (`06-images/slot-plan.json`) remains valid.` Rewording its English while preserving the path is possible. The rule excluding every line containing backticks is an experiment heuristic, not evidence that this document has no prose.
4. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md` is likewise SKIP despite being a source of deleted assertions and containing prose paragraphs with literal tokens. Neither file has the required recorded edit and corresponding green run. The report's assertion that skipped files have no prose surface is false.

Consequence today: the handoff cannot demonstrate the explicit DC1 outcome for the final assertions or all named affected documents. Keep the mass-edit approach if useful, but cover the deleted-assertion read set (N3 corpus samples are sufficient where the plan permits), preserve embedded runtime tokens while rewording surrounding prose, then run the affected lanes after the final test edits. Correct the claimed probe head and list the per-file edit/revert evidence. No new test machinery is needed. The fresh B probe above closes only the two named files, not this remaining proof gap.

### Checks and scope

Inspected latest `check-fix-cheap-2`, `check-fix-selftest-official`, `check-fix-verify-aliases`, and `check-fix-skills-scan` logs. The official hooks run has 3658 pass / 0 fail and includes all restored tests. Aliases and scan remain green. No code was changed during re-check, and the targeted missing-current test-verify run is now supplied above. No new full-check run was needed for this evidence verdict. Dependency setup before B's run: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0.

No AREA.md, package.json or lesson-list changes in the repair. No live grants, external fixtures or operator actions. No new reusable Nit. The repair's contract doc matches the scanner behavior. `git diff --check 404755fcc..HEAD` is clean. No commits made by B in this re-check.

### Repair Test-Change trailers

All six modified old test files have trailers citing the corresponding B finding. Each citation now matches the actual change and the brief's scope. Original three commits map unchanged in range-diff, so their earlier trailer listing remains applicable.

```text
Test-Change: .claude/hooks/tests/research-route.test.ts review B-F3: restore kept literal-token assert
Test-Change: .claude/hooks/tests/website-writer-context.test.ts review B-F2: restore out-of-scope filesystem check
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts review B-F2: restore out-of-scope generated-artifact asserts
Test-Change: .claude/hooks/tests/page-assembly-fidelity-carrier.test.ts review B-F1: delete retained prose pin
Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts review B-F1: delete retained prose pin
Test-Change: .claude/skills/test-verify/test/spec-contracts.test.ts review B-F1: delete probes with no parsed anchor
```

## check.repair — B-F4 evidence repair, 2026-10-14

Base: `57d386df7adc1dcc994a1d56724d46b30faac393`.
Input and final head: `3d2d8131ca3425d2ba47cb5a87477a215315c9c4`.

Repaired B-F4. No code change or new commit was needed: the defect was in leaf-folder proof artifacts. Replaced the stale DC1 summary and manifest, and saved `implementation/dc1-repair-B-evidence.json` plus 14 `repair-B-dc1-*.log` outputs.

Why the previous repair missed: it claimed final-head coverage using runs of the earlier test set, and its line-selection heuristic interpreted inline literals as absence of prose. Checked the complete prior manifest, all affected inventory source groups and the repaired test readers. Replayed the 952 actual prior edits and supplemented 33 omitted documents, including both specifically missing sources, test-verify specs and affected writer/injection documents. No required direct source was excused by the former backtick heuristic. The two structural placeholder templates remain outside the direct deleted-assertion source set, and corpus proof uses the N3 samples over the documented full walk scopes.

Before repair: the source-coverage audit over `dc1-wording-probe-files.tsv` exited 1 with missing required sources regenerate-svg-only.md and competitor-benchmark.md. After replacing the manifest it exits 0 with no missing source (same command and head). Current-run evidence independently fixes the chronology problem: the new hooks log has 3658 tests and all restored expectations; the new test-verify log has 44 tests without deleted tolerance cases. The exact audit command and result are recorded in `implementation/dc1-source-coverage-audit.md`.

Executed the plan's existing proofs with all 985 recorded wording edits present, after the final test repairs. All 14 commands exited 0. Hooks: 3658/0; integrations: 106/0; audit fixture script: pass; audit tests: 21/0; satellite-content: 254/0; deploy-core: 45/0; backlink canonical pull: pass; test-verify: 44/0; spec-contract verifier: pass; image-slots: 37/0; canonical data-source and section-coherence scripts: pass; skills scan: compliant=92 failures=0; cadence shape: pass, 19 subroutines. These are planned existing commands B did not write. Full commands, run IDs, output and load are in the DC1 summary/evidence JSON.

Restored all 985 markdown files byte-for-byte, confirmed HEAD unchanged and worktree clean, and removed temporary recovery files under `$TMPDIR`. No test or configuration edits. Existing green cheap and aliases proofs retained for unchanged inputs. Neither verify nor merge checks was run. No external fixtures, live grants, operator actions, new reusable Nits or handoffs remain. All earlier findings stay closed. Destination: merge.

## merge — attempt 4328064a-c547-46c2-9bc4-5eac3789a375

Rebase target: `3f0cf70f7985a0e2685fbdd174220f32b6006aa9`.
Prior reviewed base/head: `57d386df7adc1dcc994a1d56724d46b30faac393` / `3d2d8131ca3425d2ba47cb5a87477a215315c9c4`.
Rebased/tested head: `f0396432282574bca9d210b57be2fa0bb33f8144` (matches supplied top).

Reread merge skill and leaf brief/design/plan/report/reviews. The command already rebased the worktree. `git range-diff 57d386df7adc1dcc994a1d56724d46b30faac393..3d2d8131ca3425d2ba47cb5a87477a215315c9c4 3f0cf70f7985a0e2685fbdd174220f32b6006aa9..f0396432282574bca9d210b57be2fa0bb33f8144` maps all five commits unchanged (`=`). No conflict resolution, code edits, fetch or manual rebase performed. Worktree was clean.

`akrogon verify --attempt 4328064a-c547-46c2-9bc4-5eac3789a375` exited 0 and printed `verify merge f0396432282574bca9d210b57be2fa0bb33f8144: green`. Verify run: `179c7768-4250-4bf1-8882-e0e40738e062`; configured verify check run: `134ede9a-a34c-4d37-a7cf-976d1eb615b8`. Full output: `implementation/check-verify-1792012739531-2399215.log`; setup output: `implementation/check-setup-1792012403270-2399215.log`. Fast stage exited 0 in 89.2s; the remaining core group completed green. No retry, mechanical repair or advisory failure. Full merge check covers cheap under current config.

Read the completion owner's EPIC.md/ISSUE.md and every current leaf brief under test-cpu before completion. No grants or external proof fixtures used by the seat. Proceeding through merged --check and command-owned push under the supplied attempt.

Merge result: `merged --check` returned `ok`. `akrogon phase prose-asserts merged --slot B --attempt 4328064a-c547-46c2-9bc4-5eac3789a375` exited 0: `moved merged`, `deployed 3f0cf70f7985..f03964322825`. No issue-complete or epic-complete line was printed, so no broadcast was triggered.

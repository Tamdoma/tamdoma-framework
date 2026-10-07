# Slot B review: point-fixes

Date: 2026-10-07
Phase: check.review (initial blind review)
Base: e715b9961b4aeefc8082370757541afa453219b7
Reviewed head: 097fff3c01f3801eb3d372a35050f859f6aab9d3
Verdict: fix

## Fixes

### F1: sync binds a nested fidelity_source.path as the unit output

Location: `.claude/skills/_shared/scripts/batch-lane.ts:509-513`.

Realistic source: `dev-build-astro` page-assembly prep explicitly attaches a `fidelity_source` object to HOME/CUSTOM page unit rows (`subroutines/prep/compute-batch-assignments.md:52-72`, example at lines 91-98). That object contains its own `path`. Manifest units carry the assembled output in their direct `path` field (Step 4.5). `createBatchItems` preserves extra unit fields (`batch-size-fit.ts:83-103`), and `dev-assemble-batch/SKILL.md:63` consumes the nested fidelity source. This is existing supported content, not a hypothetical nested map.

Trace: with the unit's direct `path` followed by `fidelity_source.path` and then direct `status`, both path lines satisfy `indent > itemIndent`. Line 511 replaces `unitpath` with the design HTML path. Line 513 checks that source path beneath the output directory instead of checking the assembled page.

Consequence today: an existing assembled page is left `pending`, and the CLI reports `1 pending` instead of `1 complete`. This violates criterion 3's disk-derived unit status and the documented `sync` contract. The plan's R1 assumption that deeper path fields are hypothetical is contradicted by the page-assembly source above.

Live boundary proof: a temporary Git repository created under the system temporary directory, with `src/pages/index.astro` present and this manifest, executed the reviewed source's real `bun batch-lane.ts sync manifest.yaml` CLI:

```yaml
blueprint: local-business-website
skill: dev-build-astro
status: in_progress
units:
  - unit_id: homepage
    unit_type: page
    path: src/pages/index.astro
    fidelity_source:
      path: /.spec/workspaces/website/deliverables/design/mockups/acme-site/variant-01-clean.html
      authority: canonical
      surface: page
      page_id: homepage
    status: pending
```

Observed: output file exists = true, CLI exit = 0, stdout = `1 pending`, stderr empty, unit status remains `pending`. The temporary repository was removed after the probe.

Repair: bind only the enclosing unit's direct path/status fields, preserving nested values. Add a CLI regression using this supported fidelity_source row. Cover both indentation forms so column-0 compatibility also preserves the direct output path. Existing tests cover flat units and context path lists but miss this nested mapping.

## Whole-diff review

- State clearing reuses the existing line-based upsert. The added double-advance test preserves empty active_skill, phase_entered_at and blueprint_bindings.
- Output parity uses the existing normalizeRepoRelativePath helper symmetrically, then the declared-output comparison. Unlike normalizeDeclaredOutputPath alone, that helper strips leading slashes. This achieves D2 without changing shared normalizers. resolveInPhaseInputProvenance does not compare deliverableDir through outputPathSatisfiesDeclaredPath, so no additional edit there is needed. The added validation test covers acceptance and non-covering rejection at the validation boundary.
- The three content-batch filenames and undeclared sibling are tested through preWriteValidation across the existing categories. Source lanes predate this diff, as documented in the plan. Criterion 4's fail-first requirement is reconciled by that recorded base drift.
- No AREA.md is changed or deleted. Opened the hook, skill and workflow area entry points, handoff-schema.md, state templates, state-and-modes.md, phase-lifecycle.md and both relevant prep subroutines. No documented behavior changed. The unchanged page-assembly contract supplies F1's source.
- Debate is off. positions-B.md and rebuttal-B.md are absent as expected. No peer review was read.

## Verification

Implementation report evidence retained: hooks:selftest 2225 pass / 0 fail across 148 files, hooks:parity 17 pass / 0 fail, contracts:verify successful. Report records fail-before/pass-after for criteria 1-3 and pre-existing source lanes for criterion 4.

Specific concern rerun: `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` exited 0, 13 pass / 0 fail, 61 assertions. This confirms the current suite misses F1. The CLI probe above establishes the wrong behavior independently of those passing tests.

`git diff --check e715b9961b4aeefc8082370757541afa453219b7...HEAD` exited 0. Reviewed worktree was clean before and after verification. No source changes or commits made during review. No failed configured check, operator action or base-run disposition.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` matches all four changed test files. Each trailer describes additions. Diff confirms no existing assertion, fixture or recorded output was changed or removed, so no old-expectation source citation is required.

- 9b1a975b9: `Test-Change: .claude/hooks/tests/batch-assignment-staging.test.ts added preWriteValidation assertions; no existing expectation changed`
- e51b715a5: `Test-Change: .claude/hooks/tests/hook-state.test.ts added empty-active_skill double-advance case; no existing expectation changed`
- 0761ba167: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added repo-relative deliverable_dir parity case; no existing expectation changed`
- 097fff3c0: `Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts added indented-manifest sync case; no existing expectation changed`

## Operator actions

None.

Reusable lesson recorded in the registered checkout under learnings/LESSONS.md and learnings/history/2026-10-07-point-fixes-nested-unit-path.md, left uncommitted for the operator.

## 2026-10-07 check.repair

Reviewed both initial review files at head 097fff3c01f3801eb3d372a35050f859f6aab9d3. The only Fix is B F1. A records no Fix or operator action. No items handed to A.

F1 repaired in two commits:
- d6daf86fa: add CLI regressions for page units carrying fidelity_source.path, at item indents 0 and 2. Existing expectations unchanged. Test-Change trailer cites the compute-batch-assignments producer contract.
- 88dc0b228: bind path/status only at the direct member indent (item indent + 2). Nested maps are traversed without closing the enclosing record or overwriting the direct output path. Existing record-closing behavior remains tied to item depth.

Fail-before: `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` exited 1, 13 pass / 2 fail. Both new cases failed the direct `status: complete` assertion: Expected true, Received false. CLI exited successfully but left the existing page pending, reproducing the recorded real source.

Pass-after: the identical command exited 0, 15 pass / 0 fail, 69 assertions. Both new cases now mark the existing assembled page complete, preserve fidelity_source.path and print `1 complete`. Existing missing-output and column-0 controls remain green.

Repair diff inspection and `git diff --check 097fff3c01f3801eb3d372a35050f859f6aab9d3...HEAD` passed. Only the sync source and its fixture tests changed. No plan/design edits, source refactors or merge checks.

### Final repair verification

All configured checks completed with exit 0:
- selftest: `bun run hooks:selftest`, 2227 pass / 0 fail across 148 files, 18021 assertions, 117.89s. Evidence: repair-selftest.log.
- parity: `bun run hooks:parity`, 17 pass / 0 fail. Evidence: repair-parity.log.
- contracts: `bun run contracts:verify`, contracts: ok. Existing test-audit-backlink-portfolio outputs_written warnings remain. Evidence: repair-contracts.log.
- test: `bun run hooks:parity && bun run contracts:verify`. Evidence: repair-test.log.
- test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, with AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7. Evidence: repair-test_changed.log.

The full selftest proves all four done-criteria after repair: empty-active_skill double advance, covering/non-covering repo-relative output parity, indented/column-0 sync, and declared content-batch Write filenames plus sibling refusal. F1's two fidelity-source regressions also pass. No required proof remains. No B Nits held, no new lesson beyond the one already recorded for F1. No operator actions or handoffs remain.

Final repair head: 88dc0b228. Worktree clean after checks. Temporary reproduction repository was already cleaned in review. Removed this pass's two fidelity-sync fixture directories after verification. Logs remain under the leaf as reusable evidence.

## 2026-10-07 merge solo

Attempt: 011c98c2-b7f3-4e5b-84aa-c605db0601bb.
Prior reviewed/repaired head: 88dc0b228d072bf7bd3826353b11229dd8a48f9c.
Old base: e715b9961b4aeefc8082370757541afa453219b7.
Rebase target and refreshed AKROGON_BASE: 8f3ec3d53ab524c3430375eff6b5cc972f269eda.
Resolved head: 10aedf84ce91d1162fa8ce99663f217f79c4ccd1.

Conflict resolution: kept main's removal of classifySpecBashMutation (8f3ec3d53, Bash guard retirement) and added only preWriteValidation import. Kept all new Write-hook assertions. No old expectations removed by this resolution. Other five commits retain equivalent patches. Range-diff:

```text
1:  9b1a975b9 ! 1:  31c27b9cb test: prove content-batch context files through the real Write hook
    @@ Commit message
         Test-Change: .claude/hooks/tests/batch-assignment-staging.test.ts added preWriteValidation assertions; no existing expectation changed
     
      ## .claude/hooks/tests/batch-assignment-staging.test.ts ##
    -@@ .claude/hooks/tests/batch-assignment-staging.test.ts: mkdirSync(join(project.root, '.spec/orchestrator'), { recursive: true });
    +@@ .claude/hooks/tests/batch-assignment-staging.test.ts: const project: TempProjectRoot = createTempProjectRoot('batch-assignment-staging
    + mkdirSync(join(project.root, '.spec/orchestrator'), { recursive: true });
      writeFileSync(join(project.root, '.spec/orchestrator/state.md'), '---\nworkspace: website\n---\n');
      const { validateSpecPath, decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
    - const { classifySpecBashMutation } = require('../validation/classify-spec-bash-mutation') as typeof import('../validation/classify-spec-bash-mutation');
     +const { preWriteValidation } = require('../index') as typeof import('../index');
      
      afterAll(() => project.cleanup());
      
     @@ .claude/hooks/tests/batch-assignment-staging.test.ts: for (const category of ['development', 'writing', 'testing', 'architecture']) {
    -     expect(classifySpecBashMutation('mv ' + candidate + ' ' + canonical, 'website', null).allowed).toBe(true);
    -     expect(classifySpecBashMutation('rm ' + candidate, 'website', null).allowed).toBe(true);
    +     expect(validateSpecPath(join(project.root, canonical)).allowed).toBe(true);
    +     expect(validateSpecPath(join(project.root, manifest)).allowed).toBe(true);
          expect(decideSpecPath(directory + '_content-batch-assignments.other.yaml', 'website').allowed).toBe(false);
     +    for (const filePath of [candidate, canonical, manifest]) {
     +      const result = preWriteValidation(filePath, 'units: []\n');
2:  e51b715a5 = 2:  0a33cabd8 fix: clear empty active_skill without eating next frontmatter line in advancePhase
3:  0761ba167 = 3:  581618d27 fix: normalize deliverable_dir to repo-relative form for output parity comparison
4:  097fff3c0 = 4:  98183418b fix: batch-lane sync binds indented manifest units
5:  d6daf86fa = 5:  a3ea8d9ec test: reproduce sync path binding with page fidelity sources
6:  88dc0b228 = 6:  10aedf84c fix: bind sync paths to direct unit fields
```

Check parity: `bun run hooks:parity`, exit 0, evidence merge-parity.log.

```text
(pass) write-edit-baseline: write_to_temp_directory_allowed [28.99ms]
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [30.17ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [33.29ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [29.75ms]
(pass) write-edit-baseline: read_tool_passthrough [32.02ms]

 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [1227.00ms]
```

Check contracts: `bun run contracts:verify`, exit 0, evidence merge-contracts.log.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

Check test: `bun run hooks:parity && bun run contracts:verify`, exit 0, evidence merge-test.log.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

Check test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, exit 0, evidence merge-test_changed.log.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

Check selftest: `bun run hooks:selftest`, exit 0, evidence merge-selftest.log.

```text
(pass) design-variant-batch repair handoff validates [109.98ms]
(pass) sync binds units indented under a top-level key and rewrites their status lines [18.13ms]
(pass) sync keeps binding column-0 manifest units [17.91ms]
(pass) sync uses the direct unit path with fidelity_source at item indent 0 [18.45ms]
(pass) sync uses the direct unit path with fidelity_source at item indent 2 [19.09ms]

 2162 pass
 0 fail
 15886 expect() calls
Ran 2162 tests across 146 files. [100.10s]
```

Check verify: `bun run framework:verify`, exit 0, evidence merge-verify.log.

```text
framework:verify:core | test:invariant-adherence                       |   [PASS] direct no-workspace run is unchanged
framework:verify:core | test:invariant-adherence                       |   [PASS] active-workspace mini-blueprint carries invariant refs
framework:verify:core | test:invariant-adherence                       |   [PASS] missing declaration fails
framework:verify:core | test:invariant-adherence                       |   [PASS] superseded declaration yields to successor ref
framework:verify:core | test:invariant-adherence                       |   [PASS] unsupported recipe kind fails
framework:verify:core | test:invariant-adherence                       |   [PASS] unsupported recipe citation matches FAIL verdict
framework:verify:core | test:invariant-adherence                       | 
framework:verify:core | test:invariant-adherence                       | Results: 8 passed, 0 failed
framework:verify:core | test:invariant-adherence                       | Done in 6ms
framework:verify:core | Done in 1771.50s
```

All checks and merge_checks passed at 10aedf84ce91d1162fa8ce99663f217f79c4ccd1. framework:verify core completed in 1771.50s. Initial --check was refused solely for an untracked Python __pycache__ generated by verification. Removed that generated cache and the two regression fixture directories. No code or integration changed, so green checks remain valid. Completion context gathered from workflow-point-repairs/ISSUE.md and all four leaf briefs. Other leaves remain open, so this solo leaf does not by itself complete that owner.

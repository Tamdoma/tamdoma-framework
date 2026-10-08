# Review B — section-content-authority

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `5aba9363185a2a5233d9a7306d9eabeded9eb363`
Verdict: **fix**

## Findings

### F1 — Vocabulary emission still publishes source keys instead of consumer keys

**Fix.** `design-create-compositions/subroutines/finalize/composition-validator.md:160` still defines Gate 7 by the raw source field and emits that source as `canonicalDataKey`. It never applies the new authority decision table, accounts for list edges, or emits props-only consumer keys. This is an owned reader left unchanged.

**Realistic source and trace:** The committed real composer output at `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json` declares consumers `service-body`, `trust-stats`, `service-extras`, and `cta`. The same recorded run's `_vocabulary-manifest.json` instead publishes canonical keys `intro`, `detail`, `extras`, `promise`, and `cta`, with no props-only consumer. The actual stage-10 input data uses the consumer keys. This is representative real model output, not just an invented declaration.

**Consequence today:** Content-extraction instructions at line 161 tell the builder to use manifest `canonicalDataKey` values as authoritative keys, contradicting its new consumer-key instructions. The TypeScript coverage path at `verify-composition-coverage.js:1037–1046` also consumes those manifest values literally. A boundary probe copying the recorded manifest and composition and representing the recorded entries as supported `.ts` data modules reports `Section "intro" not found in data file` and `Orphan key "service-body" in data file has no matching composition section`, likewise for `detail`, `extras`, `promise`, and `trust-stats`. The probe also reports separate pre-existing TS inspection limitations, which are not attributed to this leaf.

**Criterion/gap:** Brief criterion 8 explicitly includes vocabulary emission in reader agreement, and Q3 requires vocabulary to store/read by consumer ID. The current spine never passes the recorded manifest through extraction/coverage, so its green replay misses the contradiction. Update the owned emission/reader contract and prove the recorded vocabulary agrees with emitted consumer entries. Changes to the composer instructions require a real stage-2 recapture, not hand-editing recordings.

### F2 — Template combined consumers bypass shared-source slice resolution

**Fix.** `dev-build-astro/scripts/extract-template-family.ts:604–617` reads and projects each entire source without grouping writer edges or resolving a shared-source slice first. The template coverage branch at `verify-composition-coverage.js:783–811` likewise only resolves entry keys. The per-source N:1 checks are called for CUSTOM compositions only.

**Scenario named by the criterion:** A combined template consumer lists `["intro", "detail"]` with consumer `service-body`, and another section consumes `intro` with consumer `intro-again`. Neither supplies a resolved slice. This is the brief's combined-consumer-sharing-a-source outcome, which must report ambiguity before projection.

**Boundary evidence:** Starting with `pass-two-source-order`, adding the second consumer above makes extraction exit 0. Both `service-body.blocks[0]` and `intro-again.blocks[0]` contain the entire `Welcome` / `Intro paragraph for service body.` unit. Running strict composition coverage on that actual extracted data also exits 0 with `Mapped sections: 3 (100%)` and `Composition coverage verified`. No `N1_SOURCE_UNRESOLVED` is emitted.

**Consequence today:** A supported template declaration can duplicate the same writer source into multiple sections without proving which slice each consumer owns. An explicit consumer ID solves storage collisions but not source-binding ambiguity.

**Criterion/gap:** Brief criterion 5 and design Q1 require a shared source inside a combined consumer to have a resolved slice binding before projection. Existing `pass-combined-shared-slice` and `fail-shared-source-combined-unresolved` fixtures exercise only CUSTOM coverage with supplied data. Add boundary proof for template extraction and coverage, including unresolved and resolved slices.

### F3 — Props-only validation is not wired into the composition proof and misses item fields

**Fix.** The new Gate 8 item at `composition-validator.md:223` requires props-only item fields/count, but Gate 8's entry condition at line 215 and its Gate 7 caller at line 162 still restrict execution to `dataSource` sections. The composition-rules validator at `verify-composition-rules-fixtures.js:186–200` never checks props. The extractor's props-only path calls `checkRequiredFields`, which only tests the role's top-level `stats` field for nonempty normalization, not each item's `value` and `label`.

**Criterion-named scenario and evidence:** Take the committed `multi-source-positive` composition and set its props-only stats band's `props.stats` to `[]`. Calling the actual `validateCompositionRules` function returns `null` (accepted). The committed suite contains no negative props-only composition fixture that catches this failure. The extraction suite does reject empty stats, but that does not prove the composition validation result required here.

**Additional item-field evidence:** Running the real extractor on `pass-props-only` with `stats: [{"value":"25+"}]` exits 0 and emits that item unchanged, without a `label`. This supplementary handcrafted probe demonstrates the mechanism. The binding requirement for item fields is plan D6 and Gate 8 item 7, rather than a claim that this exact item appeared in production.

**Consequence today:** Following the documented Gate 8 dispatch can skip props-only validation, and the automated composition proof accepts the explicitly forbidden empty stats payload. The extraction check can also emit stats that do not satisfy the declared component item contract.

**Criterion/gap:** Brief criterion 4 requires empty props-only stats to fail Props validation with missing fields/count identified. Plan D6 additionally requires each stats item to have `value` and `label`. Wire the props-only branch into validation and prove both empty count and missing item fields at the appropriate boundary.

## Verification

Re-ran the focused suites because the reader-agreement, shared-source and props validation gaps were specific concerns:

- `bun run test:extract-template-family`: 17 cases passed.
- `bun run test:n1-content-source`: 15 cases passed.
- `bun run test:composition-rules`: passed.
- `bun test ./.claude/hooks/tests/content-authority-normalizer.test.ts ./.claude/hooks/tests/composition-spine.test.ts`: 40 passed, 0 failed.

The targeted successful suites do not invalidate the failing criterion scenarios above. All probes used temporary directories under the exported TMPDIR and were removed. No code was changed or committed during review.

Implementation report supplies successful parity, contracts and full selftest evidence for the unchanged reviewed head. Those broad commands were not repeated because their evidence is present and the specific concerns were tested separately. No merge checks were run.

Read the plan, design, brief, report, changed behavior docs, reference index and affected entry points. Debate is disabled, so positions-B/rebuttal-B do not exist. No AREA.md is in the diff, so the changed-AREA path-listing requirement is not applicable. The changed documentation claims with concrete consequences are F1 and F3. No lesson claims were used as acceptance criteria.

## Test-Change trailers

`09f8b8047c826a5cc98d1d02b925427b3afcc062..HEAD`: none.

Checked `/home/ivan/Work/infra/akrogon/src/test-files.ts`. All files matching its test-path rule are new additions. No existing assertion, fixture, or recording was modified or deleted. The changed `scripts/verify-composition-rules-fixtures.js` is not matched by that path rule. No missing trailer finding.

## Nits and operator actions

None. The recording's trusted sibling consumer and direct assembly mode still supply a real worker dispatch and output evidence. They are disclosed deviations, not additional defects established here. The recorded assembly output correctly binds its four consumer entries, and stage 3 runs the real normalizer.


## 2026-10-07 — check.repair

Repair head: `5f9e8a255879f027437064c3b302514d6cc64f41`.

### F2 repaired

- Test commit `b8d1a1d5a`: new extraction fixtures for missing selectors, duplicate selectors, and successful disjoint H3 slices, plus a CLI coverage test over the same declarations.
- Fail-before: `test:extract-template-family` exited 1. Both unresolved/duplicate fixtures unexpectedly exited 0, and the resolved fixture emitted both H3 bodies into both consumers instead of each selected slice. `bun test template-shared-source.test.ts` had 1 pass / 2 fail because strict coverage accepted both unresolved declarations.
- Fix commits `bd1d0cb7b` and `2f8f84302`: collect writer-source edges, resolve shared sources used inside combined consumers against H3 headings before projection, reject missing/duplicate matches, and reuse the existing source-key index in template coverage. Validate absent sources before slice resolution so conditional partial-presence still reports `UNRESOLVED_CONTENT_SOURCE`. Existing scalar-only repeated template bindings retain their behavior, demonstrated by the unchanged `pass-consumer-override-two-instances` fixture.
- Pass-after: all 22 extraction fixtures pass, the new coverage boundary tests pass 3/3, and existing CUSTOM N:1 fixtures remain green. The resolved combined entry contains `First slice.` plus the separate detail source, while `intro-again` contains only `Second slice.`.

### F3 repaired

- Test commit `da16415de`: new composition-rules negative fixtures for empty stats and missing label, plus extractor negatives for missing `value` and `label`.
- Fail-before: `test:composition-rules` exited 1 with `props-only-empty-negative should halt with SECTION_FIELD_EMPTY` and the same failure for the missing item field. `test:extract-template-family` exited 1 because both missing-item-field cases unexpectedly exited 0.
- Fix commits `4c1e0cb14` and `5f9e8a255`: one shared props-only field validator reuses existing required-field checks and additionally validates stats count and each item's `value` and `label`. Composition proof, props-only extraction and both JSON coverage paths invoke it. Writer validation keeps its existing semantics.
- Pass-after: both composition negative fixtures and both extraction negatives pass. Required-field and N:1 suites remain green. Empty stats errors identify `stats (count=0)` and item errors identify `stats[0].value` or `stats[0].label`.
- Docs before: Gate 8 said `Run this gate for every section with dataSource`, excluding the props-only branch. After: normalize each section, dispatch props-only authority to item 7 and canonical authority to items 1–6. Gate 7 now invokes Gate 8 for both canonical and props-only authority. Item 7 names the shared helper and its missing-count/item-field diagnostics. Related-links and service-area framing ownership text remains intact.

### Handed to A

- **F1:** Implement normalized per-edge vocabulary emission and consumer-key agreement in its downstream readers, then perform the required real composer recapture. This Fix requires a live model run, which belongs to A under check.repair. The capture must also include B's repaired F3 Gate 8 instructions. Re-record stage 10 if the final stage-2 composition or assembly inputs/instructions change. No recording was hand-edited by B.

### Done-criterion proof

1. Ordering/reversal: extraction fixture suite passes and stage-10 consumer placement replay passes.
2. Duplicate/empty/mixed declarations: composition and normalizer suites pass. Additional direct validation of a listed `unknown-source` returns `CONTENT_SOURCE_UNKNOWN: about, unknown-source, order=2`.
3. Removed assignment: orphan-by-removed-assignment composition fixture passes.
4. Zero writer consumption: N:1 props-only consumer-count fixture passes. Empty count and missing item fields now fail composition/extraction as required.
5. Writer overrides, distinct instances, shared combined slices and stale mappings: extraction/N:1 suites and new shared-source coverage tests pass. Overall vocabulary agreement remains open as F1.
6. Conditional partial source presence: existing named-error fixtures pass after the pre-slice absence check.
7. Existing scalar compositions: all existing extraction/N:1/composition fixtures remain green. No old expectation or fixture was changed.
8. **Incomplete pending F1.** Vocabulary emission still disagrees with consumer entries. The missing-versus-conflicting slot-audit instructions remain present.
9. Full selftest runs the real normalizer spine stage.
10. Existing real worker recording and stage-10 replay pass. Composer recording refresh after the instruction fixes belongs to A's F1 handoff.

### Checks

- `bun run test:composition-rules`, `bun run test:extract-template-family`, `bun run test:n1-content-source`, `bun run test:section-required-fields`: pass after the final field-validator reuse change.
- `bun run test:canonical-section-coherence`, `bun run test:canonical-data-sources`: pass.
- Direct spine/shared-source tests: 22 pass, 0 fail.
- `checks.parity`, `checks.contracts`, `checks.test`, and the exact `checks.test_changed` command were exercised through parity/contract executions, including the required AKROGON_BASE guard. Parity: 17 pass. Contracts: ok, with pre-existing backlink-portfolio warnings.
- Full selftest before the final shared-helper factoring: 2249 pass, 0 fail, 149 files, 113.28s. Log: `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-repair-selftest-j5mharo9.log`. A final full selftest is running against the final repair head and its result is appended below.
- No merge checks run. No operator action is open. No reusable Nit is held by B. No existing file matching the Test-Change path rule was modified, so no new Test-Change trailers are owed.


Final-head checks: `hooks:selftest` exited 0 with **2249 pass, 0 fail**, 149 files, 114.17s. Log: `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-repair-final-selftest-1i4ankni.log`. The final guarded parity/contracts command also exited 0 (17 parity tests, contracts ok). `git diff --check 5aba93631..HEAD` passes and the code worktree is clean. Removed 48 temporary fixture directories created during this repair pass. F1 remains open and is handed to A. Requested next phase: `check.fix`.


## 2026-10-07 — check.review after A's check.fix

Prior repair head: `5f9e8a255879f027437064c3b302514d6cc64f41`.
Reviewed head: `f6ed0a097b3d644b83fad0bdcb9e627868d3d3b6`.
Scope: A's repair diff only, plus the unchanged readers needed to trace its effects.
Verdict: **fix**.

### F1 partially repaired, still blocking — conditional consumer rows disagree with the TypeScript reader

Consumer naming is corrected: the real recaptured manifest now emits `service-body`, `trust-stats`, `service-extras`, and `cta`. The remaining consumer-to-data agreement failure is reachable through the supported TypeScript data-module path.

**Realistic source and trace:** The repaired Gate 7 instruction emits one consumer row and merges the pages declaring it. The actual new stage-2 composer output emits `service-extras.canonicalDataKey = "service-extras"`, with `pages: ["plumbing", "drain-cleaning"]`. The same composition marks `service-extras` conditional. Both its new `_composition-notes.md` and the unchanged real stage-10 input data confirm that drain-cleaning has neither writer source for this combined section, so the extractor correctly emits no `service-extras` entry there. That is a legitimate conditional absence, not missing content.

The downstream TypeScript reader at `verify-composition-coverage.js:1050–1059` turns each row's `pages` into unconditional expected keys. Its required-key loop at lines 1130–1150 never consults the composition's `conditional` flag. The new consumer-row emission therefore still creates a strict key requirement for a page that correctly omits that entry. Gate 7 or its reader must preserve the conditional semantics when resolving per-page requirements.

**Boundary proof:** Copied the actual repaired stage-2 composition/manifest into a temporary composition directory. Represented each real stage-10 page-data object as a supported `export default { ... }` TypeScript module, with each top-level entry on one line, and supplied `_compositions.ts` to exercise the manifest-backed TS path. No content or consumer key was invented. Strict coverage exits 1 and reports:

```text
TS binding/services/drain-cleaning: Section "service-extras" not found in data file (available keys: service-body, trust-stats, cta)
```

The same run also reports the separate, pre-existing `UNVERIFIABLE_IMAGE_PROP_WIRING` limitations for TypeScript modules. Those are not new findings and are not needed to establish this key-resolution defect. There are no TS key errors for plumbing or for the three unconditional drain-cleaning consumers. This probe isolates the remaining conditional consumer disagreement. Its temporary directory was removed.

**Consequence today:** A valid page with all sources of a conditional combined consumer absent fails the manifest-backed TypeScript coverage gate after using the repaired composer output.

**Criterion/gap:** Earlier F1 required downstream readers to agree with emitted consumer entries. Brief criterion 8 and plan D5's all-sources-absent conditional skip still disagree at this boundary. This is a remaining effect of the new consumer-row manifest, not a request to fix the separate pre-existing TS inspection limitations. Add proof through the reader on the recorded conditional-absent page, then preserve that page's allowed absence while still rejecting missing required consumers. The added spine assertion checks consumer row names only, so it cannot catch this failure.

### Earlier findings and recording verification

- F2 remains repaired. Shared-source coverage tests pass 3/3, and the real extractor still reproduces the committed stage-10 inputs.
- F3 remains repaired. The stage-2 recording now demonstrates calling `propsOnlyFieldErrors` under the corrected validator instructions.
- Parsed the new transcript's manifest `Write` call and compared its JSON with the committed `_vocabulary-manifest.json`: identical. Session metadata records a real design-create-compositions dispatch, Sonnet parent launch, `skipPermissions: false`, and the trusted sibling consumer. Tier replay passes.
- The composition and stage-10 artifacts are unchanged from the prior head, so retaining stage 10 is justified. No hand-patched recording was found.

### Verification

`bun test ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/template-shared-source.test.ts`: **23 pass, 0 fail**. `git diff --check 5f9e8a255..HEAD` passes. The code worktree is clean.

A's report supplies parity 17/17, contracts ok, passing composition/extraction/N:1 suites, and full selftest 2250/0 for this repaired head. Broad checks were not repeated because their evidence is present; the remaining specific reader concern was tested at its CLI boundary. No base rerun is warranted: the new manifest row is the concrete input traced to the key failure. No merge checks run.

### Test-Change trailers

Commit `f6ed0a097` records two Test-Change entries:

1. `.claude/hooks/tests/composition-spine.test.ts`: one added manifest-agreement assertion, with no old expectation changed. A new assertion needs no old-expectation source citation.
2. `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/`: the recording batch is recaptured after the Gate 7 instruction change, citing `composition-validator.md` and the no-hand-patch rule. The cited source applies to the changed manifest, notes, session, captures and transcript. Live Write-content comparison establishes the recording change's source. The directory entry describes the batch rather than every exact file, but the source/reason is established. The exact-file trailer requirement for B's own repair commits does not apply to this A commit.

No unsupported old assertion, fixture, or recording deletion is established. No AREA.md is in the repair diff. No additional Nit or operator action is open. Requested next phase: `check.repair` for the remaining F1 reader behavior.


## 2026-10-07 — check.repair, remaining F1 reader behavior

Base for this repair: `f6ed0a097b3d644b83fad0bdcb9e627868d3d3b6`.
Repair head: `2e11776b04dddd374e687a38cf9bf61ccadfe35e`.

### F1 repaired

- Test commit `4c379970b` adds `conditional-consumer-ts-binding.test.ts`. It uses the actual stage-2 composition/manifest and real stage-10 entries, serialized as TypeScript modules at the supported boundary. Three outcomes are tested: recorded conditional absence, a missing required consumer, and a present conditional consumer.
- Fail-before: `bun test ./.claude/hooks/tests/conditional-consumer-ts-binding.test.ts` had **1 pass, 2 fail**. The recorded absent case emitted one TS binding error rather than zero. Removing required `service-body` emitted two errors rather than the one legitimate required-key error because it also incorrectly required `service-extras`.
- Fix commit `2e11776b0` retains each template data file's conditional consumer keys from the already-normalized composition, then excludes absent conditional keys from the TS required-key loop. Present conditional keys remain in exact matching and reverse orphan checks. Required consumers still fail when missing. Other coverage gates retain their behavior.
- Pass-after: the same test passes **3/3**. The missing-required case reports only `service-body`; the original recorded drain-cleaning entries produce no TS binding error; adding the recorded `service-extras` entry also produces no binding error.
- The strict CLI still reports its pre-existing `UNVERIFIABLE_IMAGE_PROP_WIRING` limitation for TS modules. The regression proof isolates TS binding diagnostics and does not claim that the unrelated image gate now accepts TS modules. No ordinary check command failed.

No composer or assembly instructions, compositions, manifests, or recordings changed in this repair. Their verified real recording provenance remains applicable; no new model run is required. F2 and F3 remain repaired.

### Done-criterion verification

1. Two-source order and reversed order: extraction fixtures pass; recorded placement replay passes.
2. Unknown/duplicate/empty/mixed declarations: prior unchanged unknown-source proof remains applicable; composition negatives and normalizer spine are exercised by the passing suites/selftest.
3. Removed assignment: orphan-by-removed-assignment fixture passes.
4. Props-only zero consumption and empty/item-field rejection: N:1, composition and extraction fixtures pass.
5. Writer override, shared combined slices, distinct consumer IDs and stale mappings: extraction/N:1 suites plus shared-source CLI tests pass.
6. Conditional partial-source failure and all-absent skip: extraction fixtures pass; new TS binding proof now honors the all-absent result too.
7. Existing simple keys: unchanged extraction/N:1/composition fixtures pass.
8. The real recorded manifest agrees with consumer IDs, and the new boundary proof closes the recorded conditional-absence disagreement. Slot-audit's unchanged missing/conflicting decision table retains its earlier evidence.
9. Full selftest exercises the real normalizer stage.
10. Spine replay confirms the previously verified real assembly worker's consumer joins. Instructions and recording inputs are unchanged.

### Checks and disposition

- Guarded `checks.test_changed` command (AKROGON_BASE presence, parity, contracts): exit 0. Parity 17/17; contracts ok with the same existing backlink warnings. These executions also cover the identical `checks.parity`, `checks.contracts`, and `checks.test` command bodies.
- `test:composition-rules`, `test:extract-template-family`, `test:n1-content-source`, `test:section-required-fields`, `test:canonical-section-coherence`, `test:canonical-data-sources`: exit 0 after repair.
- Direct conditional-binding/spine/shared-source test run: **26 pass, 0 fail**.
- `git diff --check f6ed0a097..HEAD`: pass. Worktree clean. Test-created directories removed by each test's finally block.
- Final full selftest result follows below. No merge checks run.
- No Fix is handed to A, no operator action is open, and B holds no reusable Nit. Both commits modify no old test-path file, so no Test-Change trailer is owed for this repair. No old assertion, fixture or recorded output changed.


Final selftest: **2253 pass, 0 fail**, 150 files, 121.61s, exit 0. Log: `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-F1-selftest-uz7bhqnq.log`. Repeated unknown-source boundary proof returns `CONTENT_SOURCE_UNKNOWN: about, unknown-source, order=2`. Removed 15 temporary fixture directories created by this pass's suite runners. F1, F2 and F3 are closed. All required checks passed. Requested next phase: `merge`.


## 2026-10-07 — merge attempt 69389b8a-4194-4ccd-8624-cdb8a4023dc6

Applied stack target / refreshed AKROGON_BASE: `10aedf84ce91d1162fa8ce99663f217f79c4ccd1`.
Prior reviewed head: `2e11776b04dddd374e687a38cf9bf61ccadfe35e`.
Tested stack top: `711cd9ca321dcddc048c4e6a61cb93e09f99e15c` (matches prompt).
Carried members: none.

`git range-diff 09f8b8047..2e11776b0 10aedf84c..711cd9ca3` reports all 13 commits unchanged. No commits, fetch or rebase performed by B on the applied top. Worktree clean after checks. `git diff --check 10aedf84c..HEAD` passes.

### Check evidence

Executed every configured check command sequentially, with AKROGON_BASE set to the refreshed target:

- parity: exit 0, 17 pass. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge-parity-6r49tm92.log`.
- contracts: exit 0, contracts ok with the existing backlink warnings. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge-contracts-4w1anynb.log`.
- test: exit 0. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge-test-cf7rokpx.log`.
- test_changed: exit 0, including the required base guard. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge-test_changed-78hej79g.log`.
- selftest: **exit 1**, 2207 pass, 2 fail, 150 files, 100.81s. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge-selftest-xj5yufjz.log`.

Failing tests are in `.claude/hooks/tests/extract-worker-reads-proof.test.ts`:

```text
proof CLI preserves operator trust for a clean untrusted source
Expected to contain: "consumer-trust"
Received: SyntaxError: Missing 'default' export in module '/home/ivan/.cache/.bun/install/cache/js-yaml@5.4.3@@@1/dist/js-yaml.mjs'.

proof CLI preserves operator trust for a dirty source
Expected to contain: "dirty-worktree"
Received: SyntaxError: Missing 'default' export in module '/home/ivan/.cache/.bun/install/cache/js-yaml@5.4.3@@@1/dist/js-yaml.mjs'.
```

Both fail at line 53 because the proof CLI cannot load the installed js-yaml module and never reaches the expected trust diagnostic. This records the observed integration failure, not a claim about which base change caused it. The local test-created `test-bsf-scripts-batch` directory appeared transiently during selftest and was removed by the tests; no outstanding worktree change remains.

The merge-check command `bun run framework:verify` was not started because the required selftest failed. No tested-top stamp and no push were requested. No completion owner can close from this single leaf: composition-contract still has other open leaves. No broadcast performed.

Per merge-issue's applied-top red-check rule, route this failure to `check.fix` under the same attempt. The recorded top must not be edited by B during this merge pass.


## 2026-10-07 — check.review after merge environment repair

Verdict: **ready**.

Base: `10aedf84ce91d1162fa8ce99663f217f79c4ccd1`. Prior reviewed merge top and current head: `711cd9ca321dcddc048c4e6a61cb93e09f99e15c`. `git diff 711cd9ca321dcddc048c4e6a61cb93e09f99e15c..HEAD` is empty, and the worktree is clean. The repair installed dependencies without changing code, tests, expectations, documentation or recordings. No new Test-Change trailers exist. Earlier F1/F2/F3 closures stand.

Confirmed the installed root `node_modules/js-yaml/package.json` is version `4.1.1`, matching `bun.lock`. The real proof CLI imports its default export, and the test fixture links this worktree's installed node_modules. Independently reran `bun test ./.claude/hooks/tests/extract-worker-reads-proof.test.ts`: exit 0, 2 pass, 0 fail, 9 assertions. Both clean/untrusted and dirty source cases now reach the required trust diagnostics.

Inspected A's completed full selftest evidence at `/tmp/sca-fix2-selftest.log`: 2209 pass, 0 fail, 150 files, 100.66 seconds, EXIT=0. The previously recorded merge failure is cleared. No blocking defect was introduced by the environment repair, and no Nits remain held by B. The next merge pass still owns its required checks, framework verification and tested-top stamp.


## 2026-10-07 — merge attempt 9e863d94-ac05-4bc4-a0e8-8c97c7815cf9

Applied base / AKROGON_BASE: `a8b3e0516ff54bf92b8ffb85cce59c618f2714fa`.
Tested stack top: `0b6da9fc31c4da716589f08cfe307b772f8e9b1c`, matching the prompt.
Carried member: `dist-root-binding`, saved head `c4dad3ab75025fc47a9f6742416b77e911927341`, applied tip `b159c9b020826cdab4b00d5b5b660796dab2defa`.

Range-diff from the previously reviewed `10aedf84c..711cd9ca3` to `a8b3e0516..0b6da9fc3` shows the 19 carried dist-root-binding commits followed by all 13 holder commits unchanged. B made no commit, fetch or rebase. Removed the verification-created untracked Python cache (`scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc` under test-audit-backlink-portfolio); worktree clean after cleanup; `git diff --check a8b3e0516..HEAD` passes.

Every configured command ran on the applied top with the refreshed AKROGON_BASE. All exited 0:

- parity: `bun run hooks:parity`, 23 passed. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge2-parity-pybigp7z.log`.
- contracts: `bun run contracts:verify`, contracts ok with existing backlink warnings. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge2-contracts-ktaom68a.log`.
- test: `bun run hooks:parity && bun run contracts:verify`. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge2-test-0calwkxu.log`.
- test_changed: required base guard followed by parity and contracts. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge2-test_changed-fy2902cz.log`.
- selftest: `bun run hooks:selftest`, 2268 pass, 0 fail, 153 files, 98.95 seconds. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge2-selftest-dqwu9dya.log`.
- merge verify: `bun run framework:verify`, exit 0; core terminal result `Done in 1769.09s`. Includes real ten-site navigation/capture proof, EmDash browser checks, deployment, migration, tracking and variant review selftests. Log `/tmp/akrogon-1000/section-content-auth-58cb1d158be5/authority-merge2-verify-u4leiccj.log`.


Completion-owner audit: neither composition-contract nor verifier-boundaries can close because each has other open leaves. No completion-owner briefs or broadcast are required for this batch. No new Nits held. Proceed to tested-top stamp and command-owned push.

Tested-top stamp: `akrogon phase section-content-authority merged --slot B --check --attempt 9e863d94-ac05-4bc4-a0e8-8c97c7815cf9` returned `ok`, including carried-member and whole-stack Test-Change trailer validation.

Push restack result: `reuse tested=0b6da9fc31c4da716589f08cfe307b772f8e9b1c pushed=286235e6e7d27ff78da601d7eb83c551466aa106`. The command authorizes reuse of green checks under the same attempt. Completion-owner audit remains unchanged.

Restacked tested-top stamp returned `ok`. Final command-owned push exited 0 and printed `moved merged` for the carried member and holder. Landed top: `286235e6e7d27ff78da601d7eb83c551466aa106`. No issue-complete or epic-complete line was emitted, so no broadcast ran.

# Slot B review

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `3d15e2a55c8d0777d15c5970b8c66c8546a06bc1`
Verdict: **fix**

Read brief, design, plan, implementation report, installed check-issue skill and ponytail reference before reviewing the diff. Debate is disabled, so positions-B.md and rebuttal-B.md are not expected. No peer review was read. Worktree was clean before and after review. No code was changed or committed.

## Fixes

### F1: Assignment success does not require a writer artifact

Location: `.claude/skills/_shared/scripts/family-membership.ts:136-138`.

Source: the writer manifest's required relative `units[].path` (write-content kit/contracts.md, Manifest Schema) reaches the complete-assignment gate at composition finalize and the consumed-revision extraction gate. A pending writer unit, failed write, or removed deliverable still has a census entry and can be listed in an approved composition.

Trace: the resolver skips every custom, family or SECONDARY unit before checking its path. It also treats `status: complete` as evidence of an artifact. The committed moved fixture is a concrete example: all three units are status complete, all three content paths are absent, and the real check CLI exits 0 with the three units assigned:

```text
bun .claude/skills/_shared/scripts/family-membership.ts check --compositions .claude/hooks/tests/fixtures/composition-spine/moved/compositions --writer-manifest .claude/hooks/tests/fixtures/composition-spine/moved/writer-manifest.yaml --secondary .claude/hooks/tests/fixtures/composition-spine/moved/secondary.txt
exit 0
families.location = [plumbing-repair]
families.service = [drain-cleaning, water-heaters]
missing moved/content/plumbing-repair.md
missing moved/content/drain-cleaning.md
missing moved/content/water-heaters.md
```

Consequence today: Gate 0 and extraction preflight report a complete assignment while writer content is unavailable. The extractor only discovers this later at its file-existence check, after dispatch preparation. Custom and SECONDARY readers receive the same false successful assignment.

Contract hit: design Check (3a), every expected unit resolves to one artifact, unresolved files fail before build. Brief criterion 5 also requires a listed page with no writer page to fail. Existing tests cover a missing census ID, not an assigned census ID with an absent file. Fix artifact validation for all non-generated census units and retain named producer errors. Repair the moved fixture to supply its actual writer artifacts and add absent-artifact boundary cases.

### F2: Explicit SECONDARY conflicts are silently discarded

Location: `.claude/skills/_shared/scripts/family-membership.ts:124-136,153-160`.

Source: composition-validator.md derives the SECONDARY input from IA rows, while compute-content-batch-assignments.md derives it from the planner's `secondary_pages.pages`. Approved custom compositions and template `pages[]` are separate inputs. A composition revision can claim a page still present in that explicit planner/IA list. The consumed-revision check is the documented reconciliation point for those independent producer outputs.

Trace: neither conflict check includes SECONDARY. `claimed` filters conflicts out of the output instead of reporting them. Running the resolver with the committed happy compositions and writer manifest, and explicit SECONDARY IDs `[privacy, about, plumbing-repair]`, returns `ok: true`, custom `[about]`, the full service family including plumbing-repair, and secondary `[privacy]`. Both contradictory input assignments disappear from the reported secondary set.

Consequence today: a stale or conflicting explicit SECONDARY assignment is accepted and dispatch proceeds with an undocumented precedence rule. The complete-assignment gate cannot route the conflicting producer outputs for correction.

Contract hit: design Check (3a), exactly one custom, family or SECONDARY assignment, with duplicates failing before dispatch. Validate the input claims rather than making the output appear disjoint by filtering. Add a real CLI case for custom/SECONDARY and family/SECONDARY conflicts with named producer errors.

### F3: Reader-consistency outcome has no proof

Location: `.claude/hooks/tests/composition-spine.test.ts:307-329`, `.claude/hooks/tests/family-resolver.test.ts`, implementation/report.md criterion 8.

Scenario: brief criterion 8 requires extraction batching, extraction, composition validation, coverage, page assembly and architecture checks to consume the same member set for the same compositions. Plan criterion 8 explicitly promises a reader-consistency test on one fixture.

Trace: the reported consistency assertion only compares the resolver's output with composition `pages[]`, its own input. It never invokes the extractor, coverage checker, assembly path or architecture checks. `family-resolver.test.ts` likewise invokes only the resolver and oversized fit. The separate extractor runner uses its own fixtures and derives member JSON from composition pages; it does not establish consistency across the planned readers. The report says criterion 8 is verified and lists no unverified criteria despite this missing evidence.

Consequence today: changing a reader back to folder or page_type membership does not turn the advertised consistency proof red. The disagreement that motivated #163 can recur while all 29 new tests pass. In particular, the coverage checker's separate TypeScript binding pass at lines 1027-1094 still discovers `_compositions.ts` and data modules from directories rather than a resolved member set, and is not exercised by this proof.

Contract hit: brief criterion 8 and its planned proof. Supply the smallest functional proof that crosses the actual reader boundaries on the same decoy/moved-member fixture. Instruction-driven readers need evidence of the handoff or output they actually consume, not assertions on prose wording. Demonstrate one deliberate reader divergence makes this proof fail. This is a missing required outcome proof, not a request for more general coverage.

### F4: Required stage-2 writer recording is absent

Location: `.claude/workflow/scripts/record-composition-spine.ts:170-175,540-556`, `.claude/hooks/tests/composition-spine.test.ts` stage-2 stand-in, recordings/recordings.json.

Source/criterion: plan D7 and U6 require stage 2 to be re-recorded as real writer plus composer output because this leaf changes composer instructions. Design Composition chain spine stage 2 and its recording rule require output recorded from a real writer and composer run when the first leaf changes those instructions. Plan done-criterion 2 requires committed stage-1 and stage-2 recordings with the model/tier evidence.

Trace: `materializeLiveFixture` copies the hand-written live content and manifest into the consumer. The only launches are design-create-compositions and design-compose-batch. The recordings index contains page-planner and design-compose-batch, with no writer run. The stage-2 test explicitly labels the composer half as recorded and checks fixture presence for the writer half. The report accurately describes planner and composer launches but nevertheless claims no criteria remain unverified.

Consequence today: the required writer/composer stage remains partly a hand-written stand-in, and the report overstates completion. Composer-only replay establishes the member transport but not the promised recorded stage-2 source outputs.

Repair: record the required writer run through the specified launcher and trusted consumer, have the planner/composer consume its outputs, and retain genuine capture/transcript/tier evidence. Update replay and report to match the verified stage. This is a required live run and should be handed to A under the check.repair rules.

Resolution (check.fix F4, commits d5cadd1fe + b9587fac5): fixed as specified. The live fixture was seeded with writer inputs (IA, CUSTOM + SECONDARY wireframes, meta-mapping, business data); `live/content/` was deleted once the real run replaced it. The writer recording lives under `recordings/write-content/`; its unit specs and page files are under `recordings/write-content/artifacts/{unit-specs,content}/` and the recorded `manifest.yaml` there is the census of record that stage-2 and stage-4 now replay from. `batch-lane sync` does not flip statuses on this manifest's indent convention (its regexes expect column-0 list items), so completion is asserted on the recorded page files, not status fields.

## Verification

- Reran `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts ./.claude/hooks/tests/composition-spine.test.ts` for the artifact-validation and reader-proof concerns: **29 pass, 0 fail, 129 assertions**. The passing moved-fixture test confirms F1 is not caught.
- Executed the committed moved-fixture resolver CLI and listed each referenced artifact's presence. Exit 0 with all three files missing, as quoted in F1.
- Executed the resolver on the happy fixture with the conflicting explicit SECONDARY list, as quoted in F2. No files were changed.
- Inspected the recorder's actual launch calls, fixture materialization, recordings index, metadata and replay assertions for F4. No new live session was launched during review.
- Implementation report records parity/contracts, hooks:selftest (2235 pass), typecheck and fixture checks as passing. Those broad checks were not rerun without another specific concern. No merge checks were run.
- Reviewed the changed planner, composer, finalize, batching, coverage and assembly instruction pages and the unchanged writer manifest contract, dev-assemble-batch contract and architecture reader. Documented behavior changes from label-based to composition-owned membership. No AREA.md is changed or deleted in this diff, so no changed AREA path listing is applicable.

## Test-Change trailers

Listed from `09f8b8047c826a5cc98d1d02b925427b3afcc062..HEAD`, using `/home/ivan/Work/infra/akrogon/src/test-files.ts` as the changed-test path rule. Judged the cited reason by substance against this leaf's brief and final diff.

| Commit | Trailer path | Judgment |
| --- | --- | --- |
| 3d15e2a55 | `.claude/hooks/tests/batch-size-fit.test.ts` | Valid fixture adaptation to the new required members key in 9ed185145; members:null for custom units preserves the existing expectation. The trailer is in a later trailer-only commit, and the cited source/reason matches the final diff. |
| 22c24b315 | `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` | Criterion 4's decoy and criterion 7's stale member justify the new runner inputs/assertion. Script path is not itself matched by the test-file path rule. |
| 22c24b315 | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-field-empty/compositions/service.json` | Criterion 1's required pages[] justifies fixture adaptation while retaining its field-empty regression. |
| 22c24b315 | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/compositions/service.json` | Same required pages[] adaptation; hero failure expectation is retained. |
| 22c24b315 | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/compositions/service.json` | Same required pages[] adaptation; shape failure expectation is retained. |
| 22c24b315 | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/service.json` | Criterion 1's required pages[] and composition-owned membership justify the list. |
| 22c24b315 | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/location.json` | Same source and reason. |
| 22c24b315 | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/industry.json` | Same source and reason. |
| 22c24b315 | `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/` | New fixture for criterion 4. Directory trailer, not an exact file, but no existing test expectation was changed there. |
| 22c24b315 | `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` | Required pages[] guard is supported by criterion 1; existing expectations retained. Script path is not itself matched by the test-file path rule. |
| 22c24b315 | `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/pages-required-negative.json` | New negative fixture for criterion 1; no old expectation replaced. |

The trailers' shorthand brief/AC numbers do not consistently match this leaf's numbering, but their stated behavior has the cited brief basis above. No existing regression assertion is deleted in the reviewed diff.

## Operator actions

None identified. F4 is unfinished authorized implementation proof, not an observed operator-access failure.

## Phase result

`akrogon phase family-membership-resolver check.repair --slot B --verdict fix` returned `recorded`. B's verdict is recorded, awaiting aggregation with the other initial review. This result does not establish movement to check.repair.

## 2026-10-07 check.repair

Prior reviewed head: `3d15e2a55c8d0777d15c5970b8c66c8546a06bc1`.
Repair head: `9cc3ca874`.
Read both initial reviews. A recorded no Fixes. No plan or design changes made.

### Repaired

- F1: test commit `7a1d33c8c`, fix commit `3f2d8aa8f`. The resolver verifies the writer path for every non-generated census unit, independently of assignment and status. Missing assigned content produces `UNIT_NO_ARTIFACT`, routed to writer. Existing no-artifact/no-assignment and unassigned errors remain distinct. Added real writer files to moved/negative fixtures whose missing content contradicted their intended assignment scenarios. Existing assertions and recorded outputs are unchanged. Documented the new error in the existing finalize and extraction error lists.
- F2: test commit `a7f1e950a`, fix commit `9cc3ca874`. A unit explicitly marked SECONDARY and also claimed by custom or family composition produces `SECONDARY_AND_COMPOSITION`, routed to planner. Successful output filtering can no longer hide these conflicts. Documented the error alongside the existing producer routing.

### Fail-before / pass-after

F1 command: `bun test --isolate ./.claude/hooks/tests/family-artifact.test.ts`.

```text
Before (test commit 7a1d33c8c):
0 pass / 6 fail
Expected CLI exit: 1. Received: 0.
Cases: missing plumbing-repair, about and privacy content, each with complete and pending writer status.

After (fix commit 3f2d8aa8f):
6 pass / 0 fail
Each case returns only [UNIT_NO_ARTIFACT, <unit_id>, writer].
```

F2 command: `bun test --isolate ./.claude/hooks/tests/family-secondary-conflicts.test.ts`.

```text
Before (test commit a7f1e950a):
0 pass / 2 fail
Expected CLI exit: 1. Received: 0.
Cases: explicit SECONDARY about (also custom), plumbing-repair (also service family).

After (fix commit 9cc3ca874):
2 pass / 0 fail
Each case returns only [SECONDARY_AND_COMPOSITION, <unit_id>, planner].
```

All four focused files together: `bun test --isolate ./.claude/hooks/tests/family-secondary-conflicts.test.ts ./.claude/hooks/tests/family-artifact.test.ts ./.claude/hooks/tests/family-resolver.test.ts ./.claude/hooks/tests/composition-spine.test.ts` — 37 pass, 0 fail, 145 assertions.

No repair commit changes an existing test-file-rule path. The two test files and eleven writer fixture artifacts are new. No Test-Change trailer is required for those additions.

### Handed to A

- F3: reader-consistency proof. Too large for this repair pass: it crosses all six reader surfaces, including instruction-driven batching/assembly paths, needs actual consumed-handoff/output evidence, and may require corrections to those readers. The focused resolver and independent extractor checks do not close this finding. A should supply the planned common-fixture proof and deliberate divergence check, then correct the report's criterion-8 claim.
- F4: stage-2 writer recording. Required live run, explicitly excluded from B's repair ownership by the check-issue skill. A should record the writer output through the specified launcher/consumer, feed it through the planner/composer chain, and update the replay and report. Existing recordings were not edited or replaced during this repair.

### Done-criteria proof after repairs

| Criterion | Rerun/evidence | Result |
| --- | --- | --- |
| 1 | Stage-1 manifest/member assertions plus stage-4 CLI replay and composition-rules fixture runner | Passing for recorded family handoff and pages[]. |
| 2 | Existing recording metadata/transcript replay | Planner/composer replay passes; full writer/composer recording remains open under F4. |
| 3 | Oversized members fixture through actual batch-lane fit | Named refusal passes, with member list preserved. |
| 4 | Resolver decoy case and actual extractor decoy fixture | Custom assignment preserved and decoy excluded from family extraction. Actual assembly consistency remains part of F3. |
| 5 | Eight original negative CLI fixtures plus six new missing-artifact cases and two SECONDARY conflicts | Named errors and producer checks pass. |
| 6 | Happy fixture explicit privacy SECONDARY and unassigned negative | Passing; no inferred SECONDARY. |
| 7 | Moved resolver fixture and actual coverage runner stale-member check | Passing; assembly member scope remains part of F3. |
| 8 | Inspected original purported consistency assertion; reran independent resolver/extractor checks | Not closed. Handed to A as F3. |
| 9 | Generated-404 exclusion and markerless writer-404 negative | Passing. |
| 10 | Spine stages 1 and 4 included in hooks:selftest | Passing in the full suite, 2243 pass / 0 fail. |

### Checks

- Leaf `test`: `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify` — exit 0, parity 17 pass, contracts ok. Existing backlink-portfolio contract warnings remain.
- Leaf `selftest`: `bun run hooks:selftest` — exit 0, 2243 pass / 0 fail, 18036 assertions across 150 files, 117.24 seconds. Full terminal log saved as `implementation/check-repair-selftest.log` under this leaf. Temporary log removed after saving.
- `bun run hooks:typecheck` — exit 0.
- `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` — exit 0, all six checks pass including decoy and stale-member coverage.
- `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` — exit 0, all cases pass.
- No merge checks run. No operator-only blocker observed. Temporary fixture copies used by the new tests are deleted in finally blocks on success and failure.
- Final repair diff whitespace check passes and worktree is clean. F1 and F2 are committed separately, each after its failing regression-test commit. F3 and F4 remain open for A.

Repair phase result: `akrogon phase family-membership-resolver check.fix --slot B` returned `moved check.fix` (exit 0). Next owner is A for the two handed findings.

## 2026-10-07 check.review after A's check.fix

Prior reviewed head: `3d15e2a55c8d0777d15c5970b8c66c8546a06bc1`.
B repair head already verified: `9cc3ca874`.
A repair diff inspected: `9cc3ca874..e2e6e802c664f1b5bea0afc8a5d1325cfb8d01ac`.
Reviewed head: `e2e6e802c664f1b5bea0afc8a5d1325cfb8d01ac`.
Verdict: **fix**. F3 remains open. No new blocking finding added.

### Earlier findings

- F1 remains repaired. The six missing-artifact CLI regression cases pass after A's changes.
- F2 remains repaired. Both explicit SECONDARY conflict CLI regression cases pass after A's changes.
- F4 is closed. The recorder now dispatches real write-content prep and write-batch sessions, captures writer files/specs/manifest, and supplies the resulting content directory to the re-recorded planner and composer. The committed writer recording has capture command, revision, date, trusted consumer and skip_permissions:false metadata. Replayed writer and composer child tier checks pass. Independently compared the seven Write tool calls in the recorded write-batch transcript with the seven committed content artifacts: all seven match exactly. The planner handoff references that same run's scratch content directory; recorded planner member routes agree with the writer manifest. Stage 4 resolves the recorded writer artifacts rather than the former hand-written census. Pending manifest statuses are explicitly disclosed, and actual file presence is the completion evidence required by this leaf.

### F3 remains open: required reader boundaries still absent

The new `reader-consistency.test.ts` improves extraction and coverage evidence but does not establish brief criterion 8 across all six readers.

Concrete remaining gap: lines 156-164 label an assertion as instruction-driven reader consumption, but only read the fixture composition JSON and compare pages[] with a constant. No extraction-batching or assembly handoff/output is read or produced. No architecture check is invoked anywhere in the new test. The composition-validation case launches the unrelated composition-rules fixture collection rather than validating this same fixture's member set.

The new common fixture's `project/src/pages/services/[...slug].astro` is only:

```astro
---
const { slug } = Astro.params;
---
<html><body><h1>{slug}</h1></body></html>
```

It has no getStaticPaths or member enumeration. All six new tests still pass on that fixture. Therefore their success establishes no agreement with the pages that assembly would actually emit. The deliberate-divergence test changes shared composition input and expects both implemented readers to reject it. That is useful rejection coverage, but it neither changes a reader's consumed set independently nor makes the proposed consistency proof fail.

Consequence and criterion are unchanged from the original F3: batching, assembly or architecture membership can disagree without these tests detecting it, so criterion 8 still has no test/evidence that would catch that failure. The updated report claims criterion 8 and all criteria complete despite this remaining gap. Keep F3 open until the same-fixture proof includes actual consumed handoffs or outputs for the instruction-driven readers and invokes the architecture boundary, with one deliberate reader divergence demonstrated to make the consistency proof red. This continues the original finding and does not add acceptance criteria.

### Verification and diff assessment

- `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts ./.claude/hooks/tests/composition-spine.test.ts` — exit 0, 22 pass / 0 fail, 133 assertions.
- `bun test --isolate ./.claude/hooks/tests/family-artifact.test.ts ./.claude/hooks/tests/family-secondary-conflicts.test.ts` — exit 0, 8 pass / 0 fail, 16 assertions.
- Independently compared the writer transcript's content Write calls to recorded artifacts: seven of seven byte-identical. Read the writer metadata, writer manifest, planner handoff, recorder diff and changed replay tests.
- A's report records post-repair hooks:selftest 2250 pass / 0 fail, parity 17 pass, contracts ok and typecheck clean. No evidence or specific concern required another broad rerun. No live session, merge check, code edit or commit performed during this re-check.
- `git diff --check 9cc3ca874..HEAD` passes. Worktree clean.
- Repair-range Test-Change trailer: commit `9a351bca2`, `.claude/hooks/tests/composition-spine.test.ts`, source F4 real writer-recording replacement. Valid: old stage-2 stand-in and live census expectations are superseded by the required real writer recording. Re-recorded planner/composer artifacts and removal of hand-written live writer files have the same required recording source. New reader-consistency files need no cited source for their addition. No existing regression guard is removed without a replacement source.
- No AREA.md changes in the repair diff. No documented runtime membership behavior changed in A's repair; changes add recording and verification evidence. No operator-only blocker identified.

Re-check phase result: `akrogon phase family-membership-resolver check.repair --slot B --verdict fix` returned `moved check.repair` (exit 0).

## 2026-10-07 check.repair after re-check

Reviewed/current head: `e2e6e802c664f1b5bea0afc8a5d1325cfb8d01ac`, unchanged since B's latest re-check. Worktree clean. The latest re-check has only one open Fix, F3. F1/F2 remain repaired and F4 remains closed. No code changes or commits made during this pass.

### Handed to A

- F3: the same-fixture reader-consistency proof still lacks actual extraction-batching and page-assembly consumed handoffs/outputs, invocation of the architecture boundary, and a deliberate reader divergence that makes the proof fail. This remains too large for B's repair pass because it spans instruction-driven execution and multiple reader contracts, rather than a localized code repair. A should extend the existing common-fixture proof to those boundaries and correct the report's criterion-8 completion claim. The passing assertion on fixture pages[] cannot substitute for those outputs. The original F3 and latest re-check provide the concrete evidence and acceptance outcome.

### Verification disposition

Reused the latest re-check's evidence on this identical head: reader/spine tests 22 pass, F1/F2 regressions 8 pass, writer transcript/artifact comparison seven of seven matching, repair diff whitespace check clean. A's report records the leaf test checks as parity 17 pass / contracts ok and selftest 2250 pass / 0 fail, plus clean typecheck. No repair was made, so there is no changed behavior to rerun. No merge checks or live sessions run. The prior done-criteria table and latest re-check together cover criteria 1-7 and 9-10; criterion 8 remains explicitly unresolved under F3. No operator-only action identified.

Next requested phase is check.fix for A's remaining F3 work.

Phase result: `akrogon phase family-membership-resolver check.fix --slot B` returned `moved check.fix` (exit 0).

## 2026-10-07 check.review after A's second F3 repair

Prior reviewed head: `e2e6e802c664f1b5bea0afc8a5d1325cfb8d01ac`.
Reviewed head: `e8c8e6004934c29ea18a6d44b35661df5a33a3e4`.
Inspected only this repair diff against the remaining F3 finding. Worktree clean; no repository code changes or commits during review.

### F3 resolution

The repair replaces the previous fixture-input assertion with functional checks of the consumed artifacts on the common fixture:

- Extraction batching serializes resolver families as script_families in the assignments YAML, reads the work list back and sends its member list to the real extractor CLI. Extracted files equal the resolved member set and the committed data artifacts.
- The fixture assembly route now exports getStaticPaths and consumes the committed MEMBERS-bound registry. The test imports that actual registry and compares its returned slugs to the resolver's family set, including exclusion of the stale data file. This is the assembly member-enumeration boundary; the full Astro build remains a labelled spine stand-in owned by another leaf.
- The real checkCompositionParity and checkCustomPageFileStrategy functions run against the same fixture's compositions and page outputs. Moving the template route out of its family directory makes parity fail.
- The existing composition-rule function is exported and called on the same parsed fixture, proving declared-member scope and catching unmapped sections on a declared member. The original rules-fixture binary remains green.
- Strict coverage continues to reject stale files and pass on exactly the member data set.

The prior missing boundaries are now exercised. Instruction-driven batching is represented at its consumed work-list boundary, and assembly at its emitted registry boundary. These checks test membership function, without tests of instruction prose or a requirement to record model stages outside this leaf's ownership.

Independently verified the required deliberate break using only temporary copies under TMPDIR: copied the committed registry and replaced drain-cleaning with moved-away, then redirected a copy of the real reader-consistency test to that registry and selected its assembly-boundary test. It failed at the existing equality assertion with exit 1, 0 pass / 1 fail:

```text
Expected: drain-cleaning, leak-detection, plumbing-repair, sewer-repair, water-heaters
Received: leak-detection, moved-away, plumbing-repair, sewer-repair, water-heaters
```

The unchanged committed test passes. Temporary test/registry copies were deleted on completion. This is a deliberately broken reader turning the actual consistency assertion red, rather than a green assertion that two sets differ.

F3 is closed. F1/F2 remain repaired and F4 remains closed from the prior re-check. No new concrete defect or reusable Nit identified in this repair diff.

### Verification

- `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts` — exit 0, 9 pass / 0 fail, 37 assertions.
- Registry mutation sensitivity check described above — expected exit 1 at the actual assembly consistency assertion.
- `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify` — exit 0, parity 17 pass, contracts ok with existing backlink-portfolio warnings.
- Full hooks:selftest rerun for the changed test/fixture surface is recorded below after completion.
- Repair diff whitespace check passes. No merge checks or live model sessions run during this review.

### Test changes and documentation

Commit `72852b7f9` has Test-Change trailers for `.claude/hooks/tests/reader-consistency.test.ts` and `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js`, citing F3 and the added consumed-reader proof/export. The former matches the test-file path rule; the latter does not but its source/reason is valid. Existing reader-consistency fixture edits replace the inadequate route stub and input-only checks, using the original F3 requirement as their source. Resolver, extractor, coverage and negative membership expectations remain guarded. No regression assertion is removed without that cited outcome. The export leaves the fixture runner's existing assertions intact.

No AREA.md changed. No documented runtime membership behavior changed in this repair; the changes expose the existing validator for proof and extend the common-fixture outputs/tests. No operator action remains.

Full `bun run hooks:selftest` completed with exit 0: 2253 pass / 0 fail, 18127 assertions across 151 files, 116.11 seconds. Terminal result retained in `implementation/check-review-round2-selftest.log`; temporary log removed after saving. All required checks pass. Verdict: **ready**.

Phase result: `akrogon phase family-membership-resolver merge --slot B --verdict ready` returned `moved merge` (exit 0).

## Solo merge attempt 1eb56710-302b-4a1f-a7f5-b64cf13c7359

Prior reviewed head: `e8c8e6004934c29ea18a6d44b35661df5a33a3e4`.
Old base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`.
Fetched/rebased target origin/main: `a8b3e0516ff54bf92b8ffb85cce59c618f2714fa`.
Resolved head: `b6b88a90073907d348dd1446ffba93dc4a2efef9`.
Refreshed AKROGON_BASE from akrogon config: `a8b3e0516ff54bf92b8ffb85cce59c618f2714fa`.

Rebase conflicts occurred only in `.claude/hooks/checksums.json` at three checksum-update commits. Resolved each by running the existing generate-checksums.ts against the combined tree, retaining actual upstream and leaf hook/test files. No assertions, fixtures or recorded outputs were changed to resolve conflicts. The batch-size fixture merged mechanically with upstream. Range-diff preserves all functional leaf changes; contextual differences retain upstream context_paths checklist entries, and checksum differences reflect the combined tree.

Full `git range-diff 09f8b8047c826a5cc98d1d02b925427b3afcc062..e8c8e6004934c29ea18a6d44b35661df5a33a3e4 a8b3e0516ff54bf92b8ffb85cce59c618f2714fa..b6b88a90073907d348dd1446ffba93dc4a2efef9` saved in `implementation/merge-range-diff.txt` before checks. Worktree clean after rebase.

`bun install --frozen-lockfile` checked 610 installs across 702 packages, exit 0 with no dependency changes. Running all configured check entries separately, with refreshed AKROGON_BASE exported. Parity (23 pass), contracts, test and test_changed each completed with exit 0; the existing backlink-portfolio contract warnings remain. Logs saved under `implementation/merge-{parity,contracts,test,test_changed}.log`. Selftest and the configured framework:verify merge check follow before any merged call.

Read the completion owner's available leaf briefs under composition-contract before completion. No external fixtures or live model sessions created by this merge pass.

Configured selftest completed with exit 0: 2268 pass / 0 fail, 16301 assertions across 154 files, 98.34 seconds. Full log saved as `implementation/merge-selftest.log`. All five configured checks are green on the resolved head. Running the sole configured merge_checks entry, `bun run framework:verify`, on the same head.

## Merge verification failure

Target: `a8b3e0516ff54bf92b8ffb85cce59c618f2714fa`. Tested head: `b6b88a90073907d348dd1446ffba93dc4a2efef9`.

All five configured checks passed. The configured merge check `bun run framework:verify` exited 1. Full output: `implementation/merge-verify.log`. The core suite passed, including all 13 variant-review browser cases. The fast suite failed at lint, which reported one error.

F5 Fix: `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:539` declares `let manifest;`, failing `lint/suspicious/noImplicitAnyLet`. Reproduced with `bunx --no-install biome lint . --diagnostic-level=error --max-diagnostics=100` (exit 1):

```text
× This variable implicitly has the any type.
537 halt('INVALID_INPUT', `--writer-manifest file not found: ${args.writerManifest}`);
539 let manifest;
541 manifest = loadWriterManifest(args.writerManifest);
Checked 1188 files. Found 1 error.
```

Repair must type this binding consistently with the loader return type, then rerun the required checks. No push was attempted.

## check.review after F5 repair (2026-10-07)

Base: `a8b3e0516ff54bf92b8ffb85cce59c618f2714fa`. Prior reviewed/rebased head: `b6b88a90073907d348dd1446ffba93dc4a2efef9`. Reviewed head: `cc4579f58fe349ebf84ea2a33e5f415f2a2a7dff`.

Inspected only the repair diff: one type-only import and `let manifest: WriterManifest` replacing the implicit-any binding. The imported type is the declared return type of `loadWriterManifest`, so the repair preserves manifest parsing and error behavior. F5 is closed. F1–F4 remain closed from the prior reviews. No new concrete defect, reusable Nit, or operator action found.

Verification on this head, all exit 0:
- Error-level Biome lint: 1188 files, no errors. This directly rechecks the prior failing lint rule.
- Extractor fixture runner: all six fixture groups pass, including stale-member coverage rejection.
- All configured checks (`parity`, `contracts`, `test`, `test_changed`, `selftest`) pass. Selftest: 2268 pass / 0 fail, 16301 assertions across 154 files, 146 seconds. Existing backlink-portfolio contract warnings remain.
- Repair diff whitespace check passes. Logs saved in `implementation/check-F5-{lint,extractor,parity,contracts,test,test_changed,selftest}.log`.

No documented runtime behavior changed. Re-read the extractor CLI contract and the batching subroutine's resolved-members/writer-manifest join instructions. No AREA.md, assertion, fixture, recorded output, or test file changed in this repair. No new Test-Change trailer is required. Existing trailers below retain their prior review disposition and cited sources. The whole framework merge check belongs to the next merge pass.

### Test-Change trailers in base..HEAD

```text
Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js F3 repair — exports validateCompositionRules for same-fixture boundary test; no existing expectation changed
Test-Change: .claude/hooks/tests/reader-consistency.test.ts F3 repair — extends proof to batching/assembly/architecture consumed outputs
Test-Change: .claude/hooks/tests/composition-spine.test.ts F4 — stage-2 stand-in replaced by real writer-recording replay
Test-Change: .claude/hooks/tests/batch-size-fit.test.ts sibling fixture repair — adds members:null key required by commit 9ed185145's reads.create contract; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts brief-4 AC2/AC4 — runner generates writer-manifest.yaml from writer frontmatter and members-<family>.json from composition.pages; gains stale-member coverage assertion
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-field-empty/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/location.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/industry.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/ brief-4 AC3 — new decoy fixture: page_type service writer page excluded by pages[]
Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js brief-4 AC6 — PAGES_REQUIRED validator added, no existing expectation changed
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/pages-required-negative.json brief-4 AC6 — new negative fixture, no existing expectation changed
```

Verdict: **ready**.

## Solo merge attempt b03b01af-cb57-413a-8e01-6ae624520533

Old base: `a8b3e0516ff54bf92b8ffb85cce59c618f2714fa`. Prior reviewed head: `cc4579f58fe349ebf84ea2a33e5f415f2a2a7dff`. Rebase target/new AKROGON_BASE: `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`. Resolved head: `c8b7f79541291bd2d9b04bfd0cb41fe4471f6624`.

Preserved both true sides of the fixture-list conflict. Preserved upstream composition spine as `composition-authority-spine.test.ts`, byte-identical to its original upstream file, beside this leaf’s `composition-spine.test.ts`. Neither suite’s assertions were removed. Regenerated checksum conflicts with the existing generator. Full range diff saved before checks in `implementation/merge-attempt2-range-diff.txt`.

### Attempt 2 check failure

Target: `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`. Tested head: `c8b7f79541291bd2d9b04bfd0cb41fe4471f6624`. Parity, contracts, test and test_changed passed. `bun run hooks:selftest` exited 1: 2370 pass, 2 fail, 16603 assertions across 163 files. Full logs: `implementation/merge2-{parity,contracts,test,test_changed,selftest}.log`.

F6 Fix: preserved upstream `composition-authority-spine.test.ts` stage-6 extraction parity still launches the extractor without `--members`/`--writer-manifest`. The combined real extractor now requires those inputs, per this leaf’s D8 and the resolved-member dispatch contract. The suite fails at line 250 with `HALT: INVALID_INPUT: missing required --members`, expected exit 0, received 1. Update the boundary invocation from the fixture composition and writer census, preserving the recorded page-data parity assertions.

F7 Fix: `reader-consistency.test.ts` composition-validation boundary passes a handcrafted writer inventory inconsistent with the composition’s writer-source declarations. The combined real validator now checks all sources (sibling content-authority contract) and returns `CONTENT_SOURCE_UNKNOWN: plumbing-repair, body, order=2` at line 266 instead of null. Reconcile this proof input with the actual fixture’s writer sources, keeping the full-member and divergence assertions. This repair is required because the configured check is red.

No merge check or push attempted after the failed configured check. Worktree clean after rebase and verification. Routing both integration failures to check.fix.

## check.review after F6/F7 repair (2026-10-08)

Base: `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`. Prior rebased/reviewed head: `c8b7f79541291bd2d9b04bfd0cb41fe4471f6624`. Reviewed head: `7df6d377d8fba6e6c484badd560e7f2862dcc8d6`.

Inspected only the repair diff. F6 is closed: the preserved authority spine now supplies members from recorded composition pages[] and a matching writer manifest to the real extractor. Generated paths and routes match the committed fixture writer frontmatter. Recorded page-data equality assertions remain unchanged. F7 is closed: clean fixture entries now contain both declared hero/body writer sources, consistent with the actual template composition and the upstream validator’s source-marker contract. Stale-member and orphan/divergence assertions remain unchanged. F1–F5 remain closed. No new blocking defect, reusable Nit, or operator action found.

Verified both affected suites: 29 pass / 0 fail, 145 assertions. All five configured checks pass. Full hooks:selftest: 2372 pass / 0 fail, 16608 assertions across 163 files, 158.59 seconds. Parity: 23 pass. Contracts retain existing backlink-portfolio warnings. All terminal results exit 0. Logs saved in `implementation/check-F67-{focused,parity,contracts,test,test_changed,selftest}.log`. Repair whitespace check passes. No merge checks run in review.

No documented runtime behavior changed and no AREA.md changed. Re-read the resolved-member dispatch documentation and the composition validator’s complete-source-marker contract. Both repair Test-Change trailers cite the actual F6/F7 contract conflicts and accurately state unchanged expectations. Earlier trailers retain their previous source judgments.

### Test-Change trailers in base..HEAD

```text
Test-Change: .claude/hooks/tests/composition-authority-spine.test.ts F6 repair — extractor invocation gains --members/--writer-manifest per resolved-member dispatch contract; recorded page-data parity assertions unchanged
Test-Change: .claude/hooks/tests/reader-consistency.test.ts F7 repair — writtenSections lists full writer source sets required by upstream validateSourceMarkers; member-scope and divergence assertions unchanged
Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js F3 repair — exports validateCompositionRules for same-fixture boundary test; no existing expectation changed
Test-Change: .claude/hooks/tests/reader-consistency.test.ts F3 repair — extends proof to batching/assembly/architecture consumed outputs
Test-Change: .claude/hooks/tests/composition-spine.test.ts F4 — stage-2 stand-in replaced by real writer-recording replay
Test-Change: .claude/hooks/tests/batch-size-fit.test.ts sibling fixture repair — adds members:null key required by commit 9ed185145's reads.create contract; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts brief-4 AC2/AC4 — runner generates writer-manifest.yaml from writer frontmatter and members-<family>.json from composition.pages; gains stale-member coverage assertion
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-field-empty/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/location.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/industry.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/ brief-4 AC3 — new decoy fixture: page_type service writer page excluded by pages[]
Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js brief-4 AC6 — PAGES_REQUIRED validator added, no existing expectation changed
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/pages-required-negative.json brief-4 AC6 — new negative fixture, no existing expectation changed
```

Verdict: **ready**.

## Solo merge attempt 6c43db44-a17d-4810-987a-17a2f8463ee0

Old base: `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`. Prior reviewed head: `7df6d377d8fba6e6c484badd560e7f2862dcc8d6`. Target/new AKROGON_BASE: `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Resolved head: `b99140c744ed45b95dc1fa6a1bcd455ada0c5678`. Three conflicts affected only generated checksums; regenerated with existing script. Range diff saved before checks in `implementation/merge3-range-diff.txt`.

All five configured checks passed on resolved head b99140c744ed45b95dc1fa6a1bcd455ada0c5678: parity 23 pass; contracts/test/test_changed green; selftest 2394 pass / 0 fail, 16722 assertions across 165 files, 154.29 seconds. Logs saved in implementation/merge3-*.log. Running the configured framework:verify merge check. Completion briefs gathered for composition-contract.

F8 Fix: the upstream content-authority extractor fixtures added since the prior reviewed base omit composition `pages[]`. The real configured `framework:verify` reaches `test:extract-template-family` and its fixture runner rejects these inputs before their authority cases execute. This leaf’s new member-dispatch contract (D8) requires the fixture composition’s explicit member list. Preserve each fixture’s source/authority expectations and recorded outputs, adding assignments for its existing writer unit IDs. Example: `pass-two-source-order/fixture.json` expects `src/data/services/plumbing.json`, its writer has slug `plumbing` and route `/services/plumbing/`, but its service composition lacks `pages[]`.

Observed failing output (18 cases):

```text
framework:verify:core | test:extract-template-family                   | [FAIL] fail-consumer-collision: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-consumer-id-required: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-duplicate-source: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-empty-source-list: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-mixed-authority: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-props-only-empty: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-props-only-missing-label: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-props-only-missing-value: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-template-shared-source-collision: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-template-shared-source-unresolved: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] fail-two-source-partial-conditional: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] pass-consumer-override-two-instances: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] pass-props-only: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] pass-template-shared-source-slices: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] pass-two-source-conditional-absent: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] pass-two-source-first-wins: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] pass-two-source-order: service.json: fixture compositions must list resolved member unit_ids in pages[]
framework:verify:core | test:extract-template-family                   | [FAIL] pass-two-source-reversed: service.json: fixture compositions must list resolved member unit_ids in pages[]
```

The runner exited 1. Full configured merge check is still completing its remaining suites; terminal result follows.

Configured `bun run framework:verify` completed with exit 1. Terminal log saved to `implementation/merge3-verify.log`. Only failing child command: `test:extract-template-family` (exit 1), due to the 18 missing-pages[] fixture inputs recorded in F8. No failed hook tests or additional failed child commands were present. Target e077b26b850e1f83bc53cf3be1a7e827193283c1, tested head b99140c744ed45b95dc1fa6a1bcd455ada0c5678. Removed generated Python cache. No push attempted.

## check.review after F8 repair (2026-10-08)

Base: `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Prior reviewed/rebased head: `b99140c744ed45b95dc1fa6a1bcd455ada0c5678`. Reviewed head: `15c45fb3a0bdca6bf1e6c0d24f2825cdc0d51f21`.

Reviewed only the repair diff. All 19 JSON changes add exactly `pages: ["plumbing"]`. Independently parsed every before/after fixture and confirmed that removing the new pages field restores the original JSON exactly. Each fixture has the existing service-pages/plumbing.md writer file with slug plumbing. No source, authority, assertion or recorded output changed. F8 is closed. F1–F7 remain closed. No new concrete defect, reusable Nit, or operator action found.

The real `bun run test:extract-template-family` runner now passes all fixture cases, including the 18 previously failing groups and stale-member rejection. Parity rerun: 23 pass / 0 fail. Contracts rerun: exit 0 with existing backlink-portfolio warnings. Whitespace check passes and worktree is clean. A’s report and saved `implementation/merge-verify-a.log` establish the full framework verification on this repair head: terminal `EXIT=0`; included hooks:selftest 2394 pass / 0 fail across 165 files and core completion in 1990.54s. Reused that full-suite evidence because this repair only changes the inspected extractor fixture inputs, and independently reran the affected boundary. No merge check rerun during review.

Re-read the batching documentation’s pages[]/resolved-member join contract. No documented runtime behavior changed, and no AREA.md changed. All 19 new Test-Change trailers cite F8 and D8, matching the actual assignment additions while preserving prior expectations. Earlier trailers retain their previous source judgments.

### Test-Change trailers in base..HEAD

```text
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-consumer-collision/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-consumer-id-required/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-duplicate-source/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-empty-source-list/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-mixed-authority/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-props-only-empty/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-props-only-missing-label/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-props-only-missing-value/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-template-shared-source-collision/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-template-shared-source-unresolved/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-two-source-partial-conditional/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-two-source-partial-conditional/compositions/service-noncond.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-consumer-override-two-instances/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-props-only/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-slices/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-conditional-absent/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-first-wins/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-order/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-reversed/compositions/service.json F8 repair — adds pages[] member list required by D8 contract; no expectation changed
Test-Change: .claude/hooks/tests/composition-authority-spine.test.ts F6 repair — extractor invocation gains --members/--writer-manifest per resolved-member dispatch contract; recorded page-data parity assertions unchanged
Test-Change: .claude/hooks/tests/reader-consistency.test.ts F7 repair — writtenSections lists full writer source sets required by upstream validateSourceMarkers; member-scope and divergence assertions unchanged
Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js F3 repair — exports validateCompositionRules for same-fixture boundary test; no existing expectation changed
Test-Change: .claude/hooks/tests/reader-consistency.test.ts F3 repair — extends proof to batching/assembly/architecture consumed outputs
Test-Change: .claude/hooks/tests/composition-spine.test.ts F4 — stage-2 stand-in replaced by real writer-recording replay
Test-Change: .claude/hooks/tests/batch-size-fit.test.ts sibling fixture repair — adds members:null key required by commit 9ed185145's reads.create contract; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts brief-4 AC2/AC4 — runner generates writer-manifest.yaml from writer frontmatter and members-<family>.json from composition.pages; gains stale-member coverage assertion
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-field-empty/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/service.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/location.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/industry.json brief-4 AC2 — gains pages[] member list
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/ brief-4 AC3 — new decoy fixture: page_type service writer page excluded by pages[]
Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js brief-4 AC6 — PAGES_REQUIRED validator added, no existing expectation changed
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/pages-required-negative.json brief-4 AC6 — new negative fixture, no existing expectation changed
```

Verdict: **ready**.

## Solo merge attempt 06a3b2e5-9bf9-4b18-9d8b-dacc560571ba

Old base: e077b26b850e1f83bc53cf3be1a7e827193283c1. Prior reviewed head: 15c45fb3a0bdca6bf1e6c0d24f2825cdc0d51f21. Target/refreshed AKROGON_BASE: 8f3d204fa5e60241c31ce82c2537a0a4d12c963d. Resolved head: 4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57.

Resolved generated checksum conflicts with existing generator. Batch-size fixture conflict preserves the composer members key and upstream retirement of design-shape-extraction-batch (source: upstream commit 912d04004, retired skill absent). No new expectation changes. Range diff saved before checks in implementation/merge4-range-diff.txt. Running every configured check with its installation-lock wrapper and merge verification.

All five configured checks passed on 4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57. Parity: 23 pass; contracts/test/test_changed green; selftest: 2485 pass, 2 existing todos, 0 fail, 17156 assertions across 173 files, 150.54s. Logs saved in implementation/merge4-{parity,contracts,test,test_changed,selftest}.log. Framework verification is completing its final variant-review suite, with repaired extractor fixture runner green. Completion briefs already gathered in this session.

Framework merge verification completed with exit 0 on 4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57; core 2008.85s, full log saved in implementation/merge4-verify.log. All configured checks and merge_checks green.

Phase results: merged --check returned `ok` (exit 0). The final merged call returned `moved merged` (exit 0). No issue complete or epic complete line was emitted, so no broadcast was due.

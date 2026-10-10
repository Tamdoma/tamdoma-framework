# Slot B review

Date: 2026-10-09
Phase: check.review (initial, blind)
Base: 495ef81382c71efdce5e5c8152909bef77c7bf7b
Reviewed head: 0eb294a65bd62cac3e8f3ecdd2c587a791d69dd5
Verdict: fix

Read brief, design, plan including implementation notes, report, area entry points, reference index, changed code/tests/docs and the live media-resolution and checkpoint contracts. No debate artifacts exist on this debate:no leaf. No peer review was read. Worktree was clean. No code changes or commits were made.

## Fixes

### F1: Publication exposes a mixed revision after interruption

Location: `.claude/skills/_shared/scripts/photo-intake-optimizer.ts:230-234` and recovery at lines 122-128.

Source and consequence: C3 explicitly requires killing a rerun midway after a source deletion or rename to preserve the previous completed revision. Publication renames `photos` to `photos.prev`, then staging to `photos`, then the staging map to the live map. Interruption after the second rename exposes the new tree with the old map. The previous revision's mapped files are absent from the live tree. Interruption after the first rename also removes the live tree entirely. On restarting after the second rename, recovery deletes `photos.prev` because a managed directory exists, before completing another conversion.

Evidence: generated a real PNG, ran the real optimizer, renamed its source, and ran a temporary copy of the unchanged optimizer with only `process.exit(77)` inserted immediately after `fs.renameSync(stagingDir, managedDir)`. The subprocess exited 77 with no stderr. Read-back returned:

```json
{"oldMapStillPublished":true,"oldMappedOutputExists":false,"liveFiles":["renamed-f7012b9a.webp"],"previousTreeRetained":true}
```

This is the interruption outcome C3 names, rather than an additional acceptance criterion. The probe and pool were removed. Existing C3 tests fabricate stale staging or a missing tree and then run a successful recovery. They do not interrupt publication and inspect the live revision before rerunning.

Required repair: publish the tree and its map through one completed-revision switch, with interruption proof at the publication boundaries showing that the previous completed revision remains usable. Preserve the design's public paths and currentness checks.

### F2: README Best For mappings are read from a directory that never contains them

Locations: `design-create-mockup/subroutines/prep/page-planner.md:115`, `design-create-components/subroutines/phases/whole-skill-default.md:112`, and the optimizer's ignored-file branch.

Source: the supplied README Best For mapping is explicitly named by brief done-criterion 8. The optimizer ignores `.md` files and publishes only derivatives and copied logos. Both changed consumers read README from the newly managed `media_path`.

Consequence today: when an operator supplies `media/photos/README.md` naming `team.png`, the derivative exists but the consumer skips the mapping because `media/web/photos/README.md` does not exist. The operator's explicit photo assignment never reaches the map lookup. This violates C8/D12.

Evidence: ran the real optimizer with a generated `team.png` and `README.md` containing `team.png: team hero`. Read-back:

```json
{"probe":"README mapping","sourceReadme":true,"consumerReadme":false,"entries":[".spec/shared/business/media/photos/team.png"]}
```

Required repair: direct consumers to the actual source README metadata, while resolving its named photos through the map and consuming derivative bytes. Add functional proof that a supplied mapping remains readable and resolves to the correct output. The current resolution test checks only literal strings in instruction files and passes despite this failure.

### F3: The live media_path resolver still supplies the originals directory

Locations: `.claude/workflow/orchestrator/input-resolution.md:144-156` (unchanged owner), and changed consumer instructions in `page-planner.md:113-114` / `whole-skill-default.md:110-111`.

Source: the real orchestrator's Step 2.6 is explicitly the single v1 owner of `media_path`, because `skill-dependencies.yaml` declares `resolver_skip: true`. It still globs `/.spec/shared/business/media/photos/` and sets that exact originals path in mockup/component handoffs. `handoff-drafting.md:80` confirms this ownership. The four blueprint steps run the optimizer but do not change this resolution rule.

Consequence today: ordinary handoffs after successful intake still send `media_path` to originals. The changed consumers merely assert that it points at the managed tree, then glob the supplied value. They inventory the original large photos instead of managed WebP derivatives. Component Step 0.5 also follows `business-data-discovery.md`, whose photo discovery still globs originals when an explicit path is absent. This violates the brief's downstream media_path requirement, C8, and D12's rule that consumers never glob originals.

Evidence: followed the unchanged single-owner rule and its handoff-drafting pointer through the changed consumer glob instructions. This is a live documented dispatch source, not a hypothetical caller. Static resolution tests inspect only four consumer files and never inspect the rule that creates the handoff value.

Required repair: update the actual media_path resolution boundary and the affected component discovery path so these consumers receive/inventory managed files. Prove the handoff value and consumed inventory after real optimization. Treat this as missing planned integration, not as optional cleanup.

## Verification and coverage

- Reused report evidence for the configured checks: parity/contracts via test_changed passed, full hooks:selftest passed (2962 pass, 6 todo), and both typechecks passed. No reported check failure needs a base comparison. Checks were not repeated without a new concern.
- Reran the five targeted files because publication and consumer wiring had specific concerns: optimizer, validator, resolve, spine, and business-write-process. Result: 32 pass, 0 fail, 279 assertions. Frozen dependency setup completed with no changes.
- C1/C2/C5/C6 have real image/conversion and gate evidence. C4 includes all four blueprint missing-result cases and representative current/stale/empty cases. C7's narrow branch passes its declared-window fixture tests. C9 runs photo intake real, with explicitly labelled provisional stages 2-6. C3 and C8 remain blocked by F1-F3 despite green tests.
- `git diff --check <base>...HEAD` passed.
- Shape-inline-trace recording receipt/evidence identify live run `fa11195-20261009T015321Z`, source revision fa11195a2, session and dispatch identities, and a real capture command. All 10 recorded artifact hashes match. The changed component instruction tree explains the recording refresh, with no manually edited expected output claimed.
- No AREA.md changed, so the changed-area path-listing rule does not apply. Changed documentation behavior was reviewed against the live resolver and produced F2/F3, rather than a claim that documentation was unchanged.

## Test-Change trailers

The trailers in base..HEAD are listed below. `business-write-process.test.ts` only adds narrow-entry cases and leaves existing assertions intact. The directory-level recording trailer names the live re-recording but is not an exact-file citation. The later citation commit supplies exact paths for every changed existing recording file. Those citations are supported by the matching receipt, capture identity and hashes above. No unsupported changed/deleted old expectation was found.

```text
0eb294a65
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/_section-inventory.yaml re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/handoff.json re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/about.yaml re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/homepage.yaml re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/location-a.yaml re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/product-a.yaml re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/artifacts/shape-manifests/service-a.yaml re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/child-transcript.jsonl re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/evidence.json re-recorded live run fa11195-20261009T015321Z; skill tree moved
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json re-recorded live run fa11195-20261009T015321Z; skill tree moved

a22478d63
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace re-recorded run; no expectation weakened

1c700bb25
Test-Change: .claude/hooks/tests/business-write-process.test.ts added photo-intake narrow-entry cases; no existing expectation changed
```

## Nits and operator actions

None. There are no reusable deferred Nits or operator-only blockers. A reusable publication lesson from F1 is recorded under the registered checkout's learnings directory for the operator to commit.


## check.repair — 2026-10-09

Starting head: 0eb294a65bd62cac3e8f3ecdd2c587a791d69dd5.
Repaired head: e58b19f517fd5dc5500ea4053d7e623b5b0099bd.
Read both initial reviews. Finding references below include the seat because A and B both use F1/F2. No plan/design edits, operator actions, or deferred B Nits.

### Repaired A-F1: APNG detection

- Test commit: 5db0008ee. Added a valid two-frame RGBA APNG fixture and real optimizer regression. Fixture self-check proves sharp recognizes PNG but exposes no `pages`; the test also checks exclusion, no derivative and unchanged source bytes.
- Before fix: `bun test --isolate ./.claude/hooks/tests/photo-intake-optimizer.test.ts` exited 1, 7 pass/1 fail. `C5: APNG uploads are excluded even when sharp reports no pages` expected converted 0, received 1.
- Fix commit: f732ac7da. For metadata-confirmed PNG, traverse PNG chunk framing up to IDAT and exclude an acTL animation declaration. No dependency or change to the photo recipe.
- After fix: same command exited 0, 8 pass/0 fail, 124 assertions. Existing still-PNG conversion tests remain green. Unsupported entries follow the existing tested triage hold/release path.

### Repaired A-F2: qualified blueprint gate

- Test commit: 0b6c54938. Added real checkpoint approval cases for all four supported package-qualified references. The unresolved gate must remain armed when no photo map exists.
- Before fix: `bun test --isolate ./.claude/hooks/tests/validate-photo-intake.test.ts` exited 1, 8 pass/1 fail. For `website/local-business-website`, expected invalid-gate, received resolved.
- Fix commit: e58b19f51. Match the resolved blueprint reference's basename using the existing path import before evaluating photo intake.
- After fix: same command exited 0, 9 pass/0 fail, 46 assertions, including all four qualified cases and all previous bare-name cases.

Both test commits have exact-path Test-Change trailers citing the reviewed source/brief criterion. Existing assertions and fixtures were not changed or deleted.

### Handed to A

- B-F1: completed-revision publication requires changing plan D5's multiple-path publication/recovery architecture. The skill reserves plan/design changes for A. Implement one publication switch and termination proof, preserving public tree/map contracts.
- B-F2: repair the README input instructions in page-planner and whole-skill-default and prove mapping resolution. Changing whole-skill-default requires re-recording the live shape-inline-trace against the new skill tree. The skill reserves required live runs for A, so this inseparable instruction/recording repair is handed over together.
- B-F3: supply managed media_path at its single owner and fix component discovery when no explicit media_path exists. This is a missing planned integration under D12, reserved for A by the skill. Update the affected change list and prove the resolved handoff/inventory.

### Verification

- Combined five targeted files: 34 pass, 0 fail, 294 assertions. This covers recipe/names/retirement/unsupported/logo (C1/C2/C3-tree/C5/C6), checkpoint cases (C3-refusal/C4/C5), narrow write entry (C7), consumer literals (C8), and real spine stage 1 (C9). Existing C3/C8 tests remain insufficient for the still-open B findings. C3 and C8 are not declared complete.
- `bun run hooks:typecheck`, `bun run skills:typecheck`, and direct strict tsc on the optimizer all exited 0.
- Configured parity, contracts, test, and test_changed commands each exited 0 using frozen dependency setup and AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b. Contracts printed existing backlink-report warnings and `contracts: ok`.
- Check logs: `/tmp/akrogon-1000/photo-intake-optimiz-da420baf33d7/photo-repair-parity-o8iwy_uw`, `photo-repair-contracts-k9hwn7uy`, `photo-repair-test-kd_6_06v`, `photo-repair-test_changed-xkezbswz` in that same directory.
- An initial log-reporting helper omitted the pathlib import and stopped after parity completed. Corrected the helper and completed all four commands above. This was a helper failure, not a failing repository check.
- `git diff --check 0eb294a65...HEAD` passed. Worktree clean after the four repair commits. No merge checks run.
- Full `bun run hooks:selftest`: exit 0, 2964 pass, 6 todo, 0 fail, 19577 assertions, 204 files, 121.81s. Log: `/tmp/akrogon-1000/photo-intake-optimiz-da420baf33d7/photo-repair-selftest.HchPei`. All configured check outcomes are green. No unrelated red-check/base comparison was needed.
- Destination: check.fix for the three Handed to A items. The leaf remains incomplete until those fixes and their proofs land.


## check.review re-check — 2026-10-09

Repair base: e58b19f517fd5dc5500ea4053d7e623b5b0099bd (B's recorded repair head).
Reviewed head: 4250ac5f94a538b76501e1b2d62e7d7700ffc89b.
Scope: only A's five repair commits after B's repair head, against the three handed-over findings. No code changes or commits during this re-check.
Verdict: fix.

### Earlier findings

- B-F2 closed: both actual consumer instructions now read the source intake README and resolve its original filenames through the map. The supplied README regression runs real intake, proves readability and verifies that its mapped derivative exists. The refreshed live recording passes its replay checks.
- B-F3 closed: input-resolution.md Step 2.6 now assigns the managed directory in media_path, and shared structural discovery's photo/logo rows inventory managed paths. The extended resolution checks cover those two live owner documents. The handoff-drafting pointer continues to point at this owner.
- A-F1/A-F2 remain repaired: the unchanged APNG and qualified-blueprint regressions passed in the combined rerun.
- B-F1 remains open for the reason below. No additional blocking finding was introduced by this re-check.

### B-F1: previous completed revision still disappears from public paths on interruption

Locations: photo-intake-optimizer.ts publication now moves the tree and map away with two renames, then moves the staged tree/map in with two more renames. It is not one completed-revision switch despite the commit/report/comment claiming that behavior.

Source/criterion: brief C3 explicitly requires a rerun killed midway to leave the previous completed revision in place. This is the same original finding, including its missing-live-tree interruption case, not a new availability requirement. Consumers still use the fixed managed tree/map paths and cannot read the internal photos.prev location.

Consequence: after tree-move-away, the live map refers to files whose public tree is absent. After staged-tree move-in, the public map is absent and the old mapped derivative is absent. Keeping backup bytes restorable and making approval refuse is only part of C3. It does not keep the previous completed revision available in place. The repair removes the old-map/new-tree combination but does not close the original interruption defect.

Verification: generated a real PNG, completed intake, renamed the source, and for each boundary ran a temporary copy of the current optimizer with only process.exit(77) inserted immediately after the existing rename. Both subprocesses exited 77 with no stderr; read-back before any recovery returned:

```json
{"boundary":"K2a","exit":77,"stderr":"","liveTreeExists":false,"liveMapExists":true,"previousMappedOutputExists":false}
{"boundary":"K3","exit":77,"stderr":"","liveTreeExists":true,"liveMapExists":false,"previousMappedOutputExists":false}
```

Temporary scripts and fixture pools were removed. The committed K2a/K2b tests explicitly expect a missing public tree, and K3 explicitly expects a missing public map, so their green result cannot prove C3. Successful recovery is tested, but the state before recovery still violates the outcome.

Required repair: publish a completed revision with one switch visible to both public tree and map readers. At each termination boundary before that switch, assert the original public map and every original mapped output remain readable with their old hashes, before running recovery. At/after the switch, prove the complete new revision. Avoid relabelling multiple renames as one switch. Update the plan's recovery/publication notes to describe the actual mechanism.

### Verification evidence

- Frozen dependency setup completed with no changes.
- Six-file targeted run (optimizer, resolve, validator, spine, business-write, shape-inline-trace): 49 pass, 0 fail, 368 assertions, 2.98s. This rerun was justified by changed publication code and changed recording/consumer inputs.
- Reused A's post-repair report evidence for full hooks:selftest (2970 pass, 0 fail, 121.63s), test_changed/parity/contracts, hooks:typecheck, strict optimizer tsc and skills:scan, all exit 0. No new concern calls for another full-suite run. No red command/base comparison occurred.
- git diff --check e58b19f51...HEAD passed. Worktree clean.
- Shape recording receipt pins source revision 8a374d7ca, skill tree 6bca5df833bb80dfd7ac953c730301c294f1f534, live run 8a374d7-20261009T021958Z, session 2c865ad5-3e32-4d9a-a516-9398b88f3c18, dispatch a48c2b2a6321a611e and capture command. All 10 recorded hashes match, and all 9 replay tests pass.
- No AREA.md changed. Reviewed changed behavior docs and their unchanged handoff-drafting ownership pointer. No new dead-pointer finding.

### Repair Test-Change trailers and source assessment

```text
8a374d7ca
Test-Change: .claude/hooks/tests/photo-intake-resolve.test.ts added source-README and resolution-boundary cases; no existing expectation changed
6b75d1825
Test-Change: .claude/hooks/tests/photo-intake-optimizer.test.ts added B-F2 README resolution case; no existing expectation changed
689b838f9
Test-Change: .claude/hooks/tests/photo-intake-optimizer.test.ts added B-F1 boundary cases; C3 prev planting follows completed-revision layout per brief C3
```

The resolve test did change its existing filter to exempt source README metadata. That change has a real cited source: brief C8's supplied README mapping and B-F2's proven source path, which contradict the old blanket original-path exclusion for metadata. Its source is valid despite the trailer's shorthand. Translating the planted recovery fixture into the revised backup layout retains the old recovery assertion and cites C3. Added cases do not remove an existing regression assertion. The recording refresh is supported by the receipt/capture evidence above. The publication tests' inadequate outcome is accounted for in the existing B-F1, not a separate new finding.

No deferred B Nits or operator actions. The earlier publication lesson already covers the remaining mechanism and was not duplicated. Requested destination: check.repair for unresolved B-F1.


## check.repair — 2026-10-09, second pass

Head unchanged: 4250ac5f94a538b76501e1b2d62e7d7700ffc89b. Worktree clean. The latest re-check has exactly one open Fix, B-F1. A-F1/A-F2/B-F2/B-F3 are closed. No operator actions or deferred B Nits.

### Handed to A

- B-F1: the public tree/map publication mechanism and plan D5 recovery notes still require a design change. Four sequential renames cannot preserve a complete revision at both public paths at every interruption boundary. The skill reserves plan/design changes for A. Replace the publication mechanism, rather than changing the acceptance assertions to permit missing public outputs.

Concrete required outcome remains the latest re-check's read-back: at K2a and K3 the old public derivative must remain readable with its recorded hash until one completed-revision publication switch. The current tests explicitly expect public tree/map absence. Change those expectations with citation to brief C3 and this recorded source, demonstrate fail-before/pass-after, and inspect public files before recovery. Choose the switch architecture with its implications for the fixed public paths, initial publication, existing completed pools and the write-gate path contract accounted for in the plan. A recovery-only adjustment does not resolve the finding.

No code, tests, plan or design changed in this pass, and no commits were made. There are no other doable Fixes. Reused the unchanged-head re-check evidence: 49 targeted tests pass, full selftest/typecheck/parity/contracts report evidence is green, while C3 remains blocked by the demonstrated interruption outcome. No checks were rerun without a code change or missing evidence. No merge checks run. Request check.fix for A's publication redesign.


## check.review re-check — 2026-10-09, second repair

Repair base: 4250ac5f94a538b76501e1b2d62e7d7700ffc89b.
Reviewed head: 950fa5e8c5ff333474cb025e8ac88e0231a8085f.
Scope: the two new repair commits, changed publication code and its three changed test files, plus plan/report notes. Worktree clean. No review code edits or commits.
Verdict: fix.

### B-F1 remains open: updated logos replace old revision bytes before the map switch

The content-derived photo names and atomic map rename now preserve the old mapped photo bytes before the switch in the tested photo cases. However, the logo branch still writes the new logo to its fixed output filename and renames it into place during preparation, before the map rename. The code comment explicitly acknowledges this old-map/new-logo window and relies on validator refusal. Refusal does not preserve the previous completed revision, as already established by B-F1/C3.

Source: an operator replaces `media/photos/logos/brand.png` with updated brand artwork at the same filename, then reruns intake. Logos are part of the managed revision under brief C6 and the design. Kill before the map switch leaves the old map published but its recorded logo output hash no longer matches the live bytes. The previous completed revision is destroyed before publication.

Evidence: generated a valid red PNG logo, completed real intake, replaced the supplied logo with a valid blue PNG, then ran a temporary current-optimizer copy with process.exit(77) immediately after writing the prepared new map and before its rename. Before recovery, read-back returned:

```json
{"exit":77,"stderr":"","oldMapStillPublished":true,"oldMappedLogoHashMatches":false,"recordedHash":"f2507968259800dea79bd8b5eb29a3e43da0b5a895138c9cbc7ae31ea372025d","actualHash":"cb5c32c08024110f4c294b1ecc533fa2f474d30a09cef7b9c35ba712d791ec40"}
```

The K-suite seeds ordinary photos only. Required repair: extend the completed-revision publication guarantee to updated logos, and add the same pre-switch read-back proof for their old map and old output hashes. This is the still-open original finding, not a new acceptance criterion.

### F4: interruption after the map switch approves a tree containing retired photos

Introduced by this repair: previously the full replacement tree was prepared before map publication. The new code publishes the map first and only then deletes outputs absent from that map. A kill at that boundary leaves a current new map but a live directory containing retired derivatives. evaluatePhotoIntakeGate checks listed output hashes and source membership, but never compares the managed directory's membership to the map. Changed consumer instructions still glob media_path.

Source: C3 explicitly names source deletion/rename followed by an interrupted rerun. After an operator renames `team.png` to `renamed.png`, a kill immediately after the new map rename preserves the retired `team` derivative beside the new derivative. The photo validator approves this unfinished tree, and the real media_path glob includes the retired file. This violates C3's exact-set/completed-result/refusal outcome and the design's managed-tree current eligible set requirement.

Evidence: generated a real PNG, completed intake, renamed its source, and ran a temporary current-optimizer copy with only process.exit(77) inserted after `fs.renameSync(newMapPath, mapPath)`. Against that same owned temporary project root, invoked the real evaluatePhotoIntakeGate on the normal default hook state. Read-back:

```json
{"exit":77,"stderr":"","mapEntries":1,"managedFiles":["renamed-b8fbb67f.webp","team-a6e24f0e.webp"],"retiredOutputStillExists":true,"gate":{"approved":true}}
```

K3 asserts only listed hashes before recovery, then checks exact membership after a successful rerun. It therefore misses the observable retired file and approval of unfinished publication. Required repair: make retirement part of the completed revision before it can satisfy approval, and prove exact managed membership plus approval disposition immediately after each publication termination boundary, before recovery. Do not depend on a later rerun to make an approved revision exact.

Both probes removed their temporary optimizer copies and image pools on completion. Neither changed the worktree or used live project state.

### Other earlier findings and verification

- B-F2/B-F3 and A-F1/A-F2 remain closed. No consumer instructions or recordings changed in these two commits.
- Frozen dependency setup made no changes. Targeted optimizer, validator, resolver and spine rerun: 28 pass, 0 fail, 266 assertions, 552ms. Publication code changed and had specific concerns, which justified the rerun.
- Reused report evidence for full hooks:selftest (2970 pass, 0 fail, 117.10s), parity/contracts via test_changed, hooks:typecheck and strict optimizer tsc, all exit 0. Green checks do not establish the untested logo/retirement outcomes. No red check/base comparison was needed.
- git diff --check 4250ac5f9...HEAD passed. No AREA.md or behavior document changed. Reviewed publication claims in the code and the updated plan/report notes.

### Repair Test-Change trailers

```text
20548cbae
Test-Change: .claude/hooks/tests/photo-intake-optimizer.test.ts rewrote B-F1 boundaries for single-switch per brief C3
Test-Change: .claude/hooks/tests/validate-photo-intake.test.ts C3 litter follows single-switch recovery per brief C3
```

The test changes cite the real C3 outcome and prior re-check. Replacing assertions that accepted missing public outputs is justified by that outcome. Retiring backup-layout fixtures follows removal of that architecture. The validator test's new litter/filter setup retains refusal and the prior published-file inventory assertions. Remaining insufficient publication assertions are accounted for by B-F1/F4, not a separate test-format defect.

No deferred B Nits or operator actions. The existing tree-plus-manifest publication lesson already covers these incomplete-revision mechanisms. Requested destination: check.repair for B-F1 and F4.


## check.repair — 2026-10-09, third pass

Starting head: 950fa5e8c5ff333474cb025e8ac88e0231a8085f.
Repaired head: d9d4c53e766cc33c0706ad0e6051db0b33a5c1af.
Latest open findings were B-F1 and F4. No plan/design changes or operator actions. No deferred B Nits.

### Repaired F4: refuse incomplete retirement

Test commit bb40f4c61 adds a regression through the real resolveCheckpointGate approval path: generate a real PNG, complete intake, rename the source, and interrupt a temporary copy of the optimizer immediately after its map rename. The fixture proves the retired output still exists before approval. It then requires refusal with the gate remaining armed, and successful approval after a real rerun removes the retired output. The temporary script is cleaned up on both success and failure. No old assertion/fixture changed. The exact-path Test-Change trailer cites review-B F4 and brief C3.

Fail-before: `bun test --isolate ./.claude/hooks/tests/validate-photo-intake.test.ts` exited 1, 9 pass/1 fail. `F4: post-switch interruption refuses approval until retired outputs are removed` expected invalid-gate, received resolved.

Fix commit d9d4c53e7 adds managed output membership validation at the existing approval boundary. It reuses the existing directory walker and shared managed-tree path constant. Any visible managed file absent from the map is refused with its path and the stale output-membership cause. Existing per-entry output hash checks already catch missing listed files. Approval can only pass once retirement is complete; hidden optimizer temporary files remain outside the consumed inventory.

Pass-after: the same command exited 0, 10 pass/0 fail, 53 assertions. It verified both refusal before cleanup and release after cleanup.

### Handed to A

- B-F1: updated logos still replace previous revision bytes at a fixed output filename before map publication. Completing this guarantee requires revising the plan's logo naming/publication decision, reserved for A by the skill. Preserve byte-identical logo output and prove old logo/map hashes remain readable before the revision switch. The previously recorded logo interruption proof remains applicable because this pass does not change optimizer publication or output bytes.

All other findings remain closed. C3's incomplete-retirement approval case is repaired, but C3's previous-logo-revision preservation remains blocked. No merge readiness is claimed.

### Verification

- Five targeted suites covering C1-C9: 41 pass, 0 fail, 358 assertions, 1.81s. Green existing publication tests do not cover the still-open logo case, recorded separately above.
- hooks:typecheck and skills:typecheck both exited 0. Skill typecheck log: `/tmp/akrogon-1000/photo-intake-optimiz-da420baf33d7/photo-repair3-skill-types.NA0aVq`.
- Every configured parity/contracts/test/test_changed command exited 0, with the printed frozen-install setup and AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b. Contracts had the existing backlink-report warnings and reported contracts: ok.
- Logs under `/tmp/akrogon-1000/photo-intake-optimiz-da420baf33d7/`: photo-repair3-parity-4734p5ru, photo-repair3-contracts-2hkey3fb, photo-repair3-test-8whb9g7d, photo-repair3-test_changed-56pe27h4.
- git diff --check 950fa5e8c...HEAD passed. No merge checks run. Full selftest result is appended below on completion.
- Full configured selftest (frozen setup followed by bun run hooks:selftest): exit 0, 2971 pass, 6 todo, 0 fail, 19641 assertions, 204 files, 123.86s. Log: `/tmp/akrogon-1000/photo-intake-optimiz-da420baf33d7/photo-repair3-selftest.hpbXQa`. All configured checks green. Worktree clean after the suite cleaned up its temporary fixture. No unrelated red/base-run case.
- Requested check.fix for the one Handed to A item. Current fix_rounds is 2 and configured fix_rounds cap is 3, so the command owns the cap disposition of this third handoff.
- Actual phase command result: `moved check.fix`. The third handoff was accepted. Next owner is implement-issue A, phase check.fix, for B-F1.


## check.review re-check — 2026-10-09, third repair

Repair base: d9d4c53e766cc33c0706ad0e6051db0b33a5c1af.
Reviewed head: 4a6f71ced8b0d3e214df4212acde54c186e3a8d0.
Scope: two new commits touching only optimizer publication and its tests, plus updated plan/report notes. Worktree clean. No review code changes or commits.
Verdict: fix.

### B-F1 remains open: map switches before updated logos form a complete revision

Source: the same operator update to `media/photos/logos/brand.png` and interrupted rerun recorded in the prior re-check. C3 requires a killed run to preserve the previous completed revision, and the design requires outputs/map to publish as one completed revision.

The repair correctly keeps the old logo bytes during preparation. It then overwrites the public map before renaming the staged logos into place. Kill immediately after the map rename leaves the new map and old logo bytes. The old map is no longer published or retained, and the new published revision has an output hash mismatch. With several changed logos, interruption between their placements also mixes old and new logo bytes. Moving the mismatch to the other side of map publication does not close B-F1.

Consequence today: neither the previous completed revision nor a complete new revision is available through the public tree/map after this interruption. The validator refuses, which preserves the refusal requirement but cannot restore the completed-revision preservation requirement.

Evidence: generated a real red PNG logo, completed intake, replaced the source with a real blue PNG, and ran a temporary copy of the current optimizer with only process.exit(77) immediately after `fs.renameSync(newMapPath, mapPath)`. Before recovery, read the published map/output and ran the real photo validator against the same owned temporary project. Read-back:

```json
{"exit":77,"stderr":"","oldMapStillPublished":false,"publishedMapMatchesLogoBytes":false,"publishedHash":"cb5c32c08024110f4c294b1ecc533fa2f474d30a09cef7b9c35ba712d791ec40","actualHash":"f2507968259800dea79bd8b5eb29a3e43da0b5a895138c9cbc7ae31ea372025d","gate":{"approved":false,"message":"photo intake result stale: output hash mismatch for .spec/shared/business/media/web/photos/logos/brand.png; rerun the photo intake optimizer"}}
```

Temporary script/pool were removed. Committed K6 explicitly requires a new map paired with old logo bytes and only checks a successful subsequent rerun. That expected intermediate shape contradicts C3 and the one-completed-revision publication requirement. K5 now proves pre-switch preservation, but K6 must require a complete published revision rather than the mixed state. These are updates to the still-open original finding, not additional blockers.

Required repair: the revision switch must cover all published output bytes, including updated logos, together with the map. Before the completed switch, old map and old output hashes must remain readable. After it, new map and all new output hashes must match without another required placement step. Account for more than one changed logo and interruption between output placements. Do not substitute eventual recovery or refusal for preservation of a complete published revision. Revise the plan's publication/naming mechanism as needed rather than asserting that a map rename alone completes fixed-name logo publication.

### Earlier findings and verification

- A-F1/A-F2/B-F2/B-F3/F4 remain closed. The F4 real checkpoint interruption/refusal/recovery regression passes unchanged.
- Frozen install made no changes. Reran the four targeted optimizer/validator/resolver/spine files because publication code changed: 31 pass, 0 fail, 295 assertions, 652ms.
- Reused report evidence for full hooks:selftest (2973 pass, 0 fail, 122.80s), test_changed/parity/contracts, hooks:typecheck and strict optimizer tsc, all exit 0. No new concern requires another full-suite run. No failing check/base comparison occurred.
- git diff --check d9d4c53e7...HEAD passed. No AREA.md, consumer behavior document or recording changed in this repair. Updated publication notes were read and evaluated against the actual rename ordering.

### Test-Change trailer

```text
1129e9878
Test-Change: .claude/hooks/tests/photo-intake-optimizer.test.ts added B-F1 logo boundary cases; no existing expectation changed
```

The commit only adds tests and leaves old assertions intact. Its source is the real updated-logo interruption in B-F1. K5 verifies the repaired pre-switch case. K6's insufficient required outcome is accounted for by the existing B-F1 above. No new test-format finding or deferred B Nit.

No operator actions. The existing publication lesson already covers the remaining tree/map coherence mechanism. Requested destination: check.repair for the one unresolved B-F1.


## check.repair — 2026-10-09, fourth pass

Head unchanged: 4a6f71ced8b0d3e214df4212acde54c186e3a8d0. Worktree clean. Read the latest re-check: B-F1 is the only open Fix. All other findings remain closed. No operator actions or deferred B Nits.

### Handed to A

- B-F1: the publication design still separates the map switch from fixed-name logo placement. It requires a plan/design change, reserved for A by the skill. The latest re-check already demonstrates the post-switch old-logo/new-map mismatch. Reordering placements cannot atomically publish several fixed-path files and their map. Select a coherent completed-revision publication layout/reader boundary that includes every output, preserve the public contracts, and make K6 assert a complete revision before any recovery rather than accepting the mixed state.

No other doable Fix remains. No code, tests, plan or design changed, and no commits were made in this pass. Reused unchanged-head verification: 31 targeted tests pass and reported full selftest/typecheck/parity/contracts checks pass, while C3 remains blocked by the real interruption proof. No test rerun is justified by a change or missing evidence. No merge checks run.

Requested destination: check.fix for the one Handed to A item. fix_rounds is already 3 with a configured cap of 3; the command owns the fourth-handoff disposition.

Actual phase result: `moved failed`. The fourth handoff exceeded the configured repair cap. B-F1/C3 remains unresolved. Pass ended with no automatic repair or merge dispatch.


## check.review re-check — 2026-10-09, fourth repair

Repair base: 4a6f71ced8b0d3e214df4212acde54c186e3a8d0.
Reviewed head: 10d8a639b9a6fdf867ad2109c7f8b0a464893408.
Scope: two new repair commits, optimizer logo naming/preparation and revised C6/K5/K6 expectations, plus updated plan/report notes. Worktree clean. No code changes or commits during review.
Verdict: ready.

### B-F1 closed

The plan-level fixed-logo-filename assumption was removed. Logos now retain their original extension and byte-identical content under a path-plus-content-derived output name. A changed logo is prepared alongside its old output, before the map rename; the old map and old named output remain readable until that switch. The new map then names already prepared bytes for every output, with no deferred logo placement. Existing output-membership refusal (F4) keeps any unfinished retirement from satisfying approval.

The changed C6 expectation is justified by the real source: brief C6 requires byte identity and matching hashes, while C3 requires completed-revision preservation. The design requires deterministic unique output names per source path, not exact original logo filenames. The previous exact-name assumption was a plan choice and its revision is explicitly recorded in A's plan notes. Logo consumers structurally discover managed logos and map source filenames to output paths, so no exact-name live consumer contract was found in the affected paths.

K5 proves old map/old logo hash preservation before the switch. K6 now proves complete new mapped outputs immediately after it, before recovery. Its old mixed-state assertion was wrong under brief C3 and the last re-check's real logo-update source, so changing it is justified.

Additional live proof: generated two valid red PNG logos, completed real intake, replaced both with valid blue PNGs, and ran a temporary current-optimizer copy with only process.exit(77) after the map rename. Read the current map/output bytes and invoked the real validator in the same owned temporary project before recovery:

```json
{"boundary":"post-switch two updated logos","exit":77,"stderr":"","publishedEntries":2,"allPublishedHashesMatch":true,"oldMappedOutputsRetained":true,"gateBeforeRetirement":{"approved":false,"message":"photo intake result stale: output membership changed, unlisted file .spec/shared/business/media/web/photos/logos/brand-5b568319.png; rerun the photo intake optimizer"}}
{"gateAfterRetirement":{"approved":true}}
```

After a real rerun completed retirement, approval passed. Temporary scripts/image pools were removed. The proof confirms complete mapped new bytes for more than one changed logo, plus the F4 refusal/release boundary. The old public map/new-or-old logo mismatch no longer exists.

### Earlier findings and verification

- A-F1/A-F2/B-F2/B-F3/F4 remain closed. All recorded Fixes are resolved. No new concrete defect introduced by this repair was found.
- Frozen dependency setup made no changes. Four targeted optimizer/validator/resolver/spine files rerun due changed logo code: 31 pass, 0 fail, 299 assertions, 640ms. This includes byte-identical C6 copies, interruption K5/K6, and the real checkpoint F4 refusal/recovery regression.
- Reused A's post-repair report evidence: full hooks:selftest 2973 pass, 0 fail, 118.69s; test_changed/parity/contracts, hooks:typecheck and strict optimizer tsc all exit 0. No full-suite repeat is needed without a further concern. No red check/base comparison occurred.
- git diff --check 4a6f71ced...HEAD passed. No AREA.md, consumer instruction or recording changed in this repair. Read affected unchanged logo discovery/copy contracts to check naming compatibility. The new logo naming is expressed in code, map output paths and updated plan notes.

### Test-Change trailer and judgment

```text
acbdb8cc2
Test-Change: .claude/hooks/tests/photo-intake-optimizer.test.ts C6/K6 follow content-named logos per brief C3/C6
```

The exact-path citation is supported by the brief outcomes and the prior real-source reproduction. Old exact-name expectations contradicted preservation for changed logos; old K6 expected a mixed published revision. New assertions preserve byte-identity, source/output hashes, mirrored logo subfolder and extension, and require complete new mapped bytes before recovery. No unsupported removal of a regression expectation.

No deferred B Nits or operator actions. No new reusable deferred concern to record. The existing publication lesson/history already covers this mechanism and is not duplicated. Requested destination: merge with verdict ready.


## merge — 2026-10-09, solo attempt ff4d46d2-3921-4d14-998f-90340b00d3ef

Prior reviewed head: 10d8a639b9a6fdf867ad2109c7f8b0a464893408. Old base: 495ef81382c71efdce5e5c8152909bef77c7bf7b. Fetched/rebased target: origin/main at 38662799a2c5003678f690684d582e607efedc76. Resolved head before recording refresh: 0eab498d0182ee65786c6f9e5ae75cf62dced9c1. Refreshed akrogon config returns AKROGON_BASE=38662799a2c5003678f690684d582e607efedc76.

Rebase conflict: upstream and leaf independently refreshed the shape-inline-trace recordings. The first leaf refresh commit conflicted in nine recorded files. Resolved by restoring that whole recording directory from its original captured a22478d63 snapshot, not by merging transcript/artifact lines. The later leaf captured recording then applied unchanged. Upstream canonical-section code edits and all photo-intake code changes remain present. A new live recording of the combined skill tree will replace the transient conflicted recordings before checks.

Range-diff before verification:

```text
 1:  41ad4f5d8 =  1:  3e4fd5c0a feat: add photo intake optimizer with WebP recipe and map (U1)
 2:  1c700bb25 =  2:  dda978e91 feat: narrow photo-intake-optimizer writes to managed tree and map (U3)
 3:  88b0ee499 !  3:  c271bf653 feat: refuse info-gathering approval without a current photo result (U2)
    @@ Commit message
         its source classifier for the validator. Proves C3-refusal, C4, C5-hold.
     
      ## .claude/hooks/infrastructure/hook-state-checkpoint.ts ##
    -@@ .claude/hooks/infrastructure/hook-state-checkpoint.ts: import { mutateHookStateStrict, readHookState, getStateMdPath } from './hook-sta
    +@@ .claude/hooks/infrastructure/hook-state-checkpoint.ts: import { preserveAttemptRecord } from './hook-state-tracking';
      import type { CheckpointGateState, HookStateData, SkillDispatch } from './hook-state-core';
      import { withLeaseLock } from './session-lease';
      import type { ParsedHandoff } from '../types';
 4:  23f595adc =  4:  ae9fb3d1b feat: point media_path consumers at the managed tree via the map (U4)
 5:  3c0f346e5 =  5:  8dc151494 feat: create media chain spine with real photo stage (U5)
 6:  fa11195a2 =  6:  e5bcff38f fix: avoid top-level await in optimizer CLI entry
 7:  a22478d63 <  -:  --------- test: re-record shape-inline trace at fa11195
 -:  --------- >  7:  51e1e6e3f test: re-record shape-inline trace at fa11195
 8:  55d3b2029 =  8:  e527410ff fix: drop unused os import in validator test
 9:  0eb294a65 =  9:  2250e56f3 test: cite re-recorded shape-inline-trace fixtures
10:  5db0008ee = 10:  8058b4d4c test: reproduce APNG intake flattening
11:  f732ac7da = 11:  d8b6a571e fix: exclude APNG uploads before conversion
12:  0b6c54938 = 12:  d222f55b5 test: reproduce qualified blueprint photo gate bypass
13:  e58b19f51 = 13:  7c4b0e90d fix: enforce photo gate for qualified blueprint references
14:  689b838f9 = 14:  55b1f1508 test: prove publication boundaries keep a complete prev revision (B-F1)
15:  b8f336498 = 15:  cb9f935fd fix: publish tree and map through one completed-revision switch (B-F1)
16:  6b75d1825 = 16:  0668f699d fix: resolve README mappings from source through the map (B-F2)
17:  8a374d7ca = 17:  e8b0fbb34 fix: read README from source intake; resolve media_path at its owner (B-F2/B-F3)
18:  4250ac5f9 = 18:  f4deb45eb test: re-record shape-inline trace at 8a374d7
19:  20548cbae = 19:  6ed257eb0 test: prove single-switch publication keeps previous readable (B-F1)
20:  950fa5e8c = 20:  c2f345546 fix: prepare-then-switch publication with atomic map rename (B-F1)
21:  bb40f4c61 = 21:  2784491b5 test: reproduce approval before photo retirement completes
22:  d9d4c53e7 = 22:  697fbfbf9 fix: refuse photo approval until retired outputs are removed
23:  1129e9878 = 23:  ca7c910f3 test: prove updated logos stay readable until after the switch (B-F1)
24:  4a6f71ced = 24:  65911012f fix: place logo bytes only after the map switch (B-F1)
25:  acbdb8cc2 = 25:  ff5c8f2bc test: prove content-named logos publish atomically (B-F1)
26:  10d8a639b = 26:  0eab498d0 fix: publish logos under content-derived names before the switch (B-F1)
```

Fresh combined-tree live recording `0eab498-20261009T035249Z` completed at source `0eab498d0182ee65786c6f9e5ae75cf62dced9c1`. Both original and promoted receipts passed `check-shape-inline-trace` with `{"pass":true,"failure":null}`. The complete authentic capture replaced the stale fixture without editing recorded expectations. Each changed fixture has a real-capture Test-Change citation. Final check head: `9722632da1f732838e7a627376ec23a97ad38ad5`.

Merge check `parity` on `9722632da1f732838e7a627376ec23a97ad38ad5`, target/base `38662799a2c5003678f690684d582e607efedc76`: exit 0, 1.05s. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'`.

```text
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed [20.41ms]
(pass) write-edit-baseline: write_to_protected_spec_path_blocked [19.60ms]
(pass) write-edit-baseline: write_to_protected_spec_core_blocked [19.13ms]
(pass) write-edit-baseline: read_tool_passthrough [20.28ms]
(pass) write-edit-baseline: write_deliverable_quoting_coming_soon_allowed [21.84ms]
(pass) write-edit-baseline: write_deliverable_coming_soon_allowed [21.08ms]
(pass) write-edit-baseline: write_deliverable_quoting_bracket_name_allowed [22.06ms]
(pass) write-edit-baseline: write_partner_identity_bracket_name_blocked [20.50ms]
(pass) write-edit-baseline: write_partner_identity_valid_slug_allowed [19.85ms]
(pass) write-edit-baseline: write_workspace_state_quoting_client_placeholder_allowed [23.17ms]

 23 pass
 0 fail
 23 expect() calls
Ran 23 tests across 1 file. [1032.00ms]
```

Merge check `contracts` on `9722632da1f732838e7a627376ec23a97ad38ad5`, target/base `38662799a2c5003678f690684d582e607efedc76`: exit 0, 0.83s. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'`.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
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

Merge check `test` on `9722632da1f732838e7a627376ec23a97ad38ad5`, target/base `38662799a2c5003678f690684d582e607efedc76`: exit 0, 1.81s. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'`.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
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

Merge check `test_changed` on `9722632da1f732838e7a627376ec23a97ad38ad5`, target/base `38662799a2c5003678f690684d582e607efedc76`: exit 0, 1.81s. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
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

Merge check `selftest` on `9722632da1f732838e7a627376ec23a97ad38ad5`, target/base `38662799a2c5003678f690684d582e607efedc76`: exit 0, 119.98s. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`.

```text
(pass) photo intake publication boundaries (B-F1) > K6: kill after the switch leaves the complete new revision including new logo bytes [26.82ms]
(pass) photo intake publication boundaries (B-F1) > K3: kill after the switch leaves the complete new revision; rerun restores the exact set [26.47ms]

5 tests todo:
(todo) stage 2: research > stage 2 research: blocked until voc-research-step, local-area-facts merge
(todo) stage 3: prep > stage 3 prep: blocked until website-writing-brief, voc-research-step, local-area-facts, selected-page-rewrite merge
(todo) stage 4: write > stage 4 write, website lane: blocked until website-writing-brief merge
(todo) stage 5: review > stage 5 review: blocked until copy-review-step merge
(todo) stage 6: verify > stage 6 verify: blocked until copy-gates-cleanup merge

 3031 pass
 5 todo
 0 fail
 20227 expect() calls
Ran 3036 tests across 210 files. [119.95s]
```

Merge check `merge_verify` on `9722632da1f732838e7a627376ec23a97ad38ad5`, target/base `38662799a2c5003678f690684d582e607efedc76`: exit 0, 566.33s. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`.

```text
framework:verify:core | test:cf-workers-deploy       | (pass) cf-rest deleteAccessServiceToken DELETEs the encoded token path [0.04ms]
framework:verify:core | test:cf-workers-deploy       | (pass) cf-rest Access methods map API failures to their gate halt codes [0.23ms]
framework:verify:core | test:cf-workers-deploy       | (pass) cf-rest zoneByName GETs zones?name and returns null on an empty result [0.11ms]
framework:verify:core | test:cf-workers-deploy       | (pass) cf-rest listEmailSendingSubdomains GETs the zone subdomains path [0.07ms]
framework:verify:core | test:cf-workers-deploy       | (pass) parseDryRunGzipSize parses the fixture sample and halts without a figure [0.08ms]
framework:verify:core | test:cf-workers-deploy       | (pass) assertNoSiteUrlRefusal halts only on the siteUrl refusal body [0.04ms]
framework:verify:core | test:cf-workers-deploy       | (pass) toPermissionHalt translates status and 10000 halts and rethrows the rest [0.08ms]
framework:verify:core | test:cf-workers-deploy       | (pass) translateAllocationFailure maps 10000 to permission, wraps errors, rethrows halts [0.07ms]
framework:verify:core | test:cf-workers-deploy       | 
framework:verify:core | test:cf-workers-deploy       |  352 pass
framework:verify:core | test:cf-workers-deploy       |  0 fail
framework:verify:core | test:cf-workers-deploy       |  1924 expect() calls
framework:verify:core | test:cf-workers-deploy       | Ran 352 tests across 3 files. [439.14s]
framework:verify:core | test:cf-workers-deploy       | Done in 439.15s
framework:verify:core | Done in 439.15s
```

All five configured checks and the configured merge check passed on `9722632da1f732838e7a627376ec23a97ad38ad5`. `framework:verify` completed in 566.33s with exit 0. The verification-created untracked Python cache was removed. `merged --check --attempt ff4d46d2-3921-4d14-998f-90340b00d3ef` then returned `ok`. Every leaf brief under the completion epic `mockup-delivery` was gathered before submission.

Final `merged --attempt ff4d46d2-3921-4d14-998f-90340b00d3ef` exited 0 and printed `moved merged`. Remote read-back confirmed `origin/main` at `9722632da1f732838e7a627376ec23a97ad38ad5`. Worktree clean. No `issue complete` or `epic complete` line was emitted, so no completion broadcast was triggered.

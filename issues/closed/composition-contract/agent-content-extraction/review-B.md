# Slot B review

Date: 2026-10-08
Phase: check.review (initial, blind)
Base: `1d0f1c422d82de316c2ecaaf64b7ed20d33ce416`
Reviewed head: `5bfa51b87a8b84fd1c9b719790618978a8147a01`
Verdict: **fix**

Read the brief, locked design, full plan and implementation notes, implementation report, reference index, affected agent-facing behavior documents, candidate-binding implementation, log reader integration, saved-revision implementation, coverage extraction/pairing, spine diff and recording metadata. Debate is off, so positions-B/rebuttal-B do not exist. No peer review was read. No source edits or commits were made.

## Fixes

### F1 — Source-backed Props are checked against reconstructed values, not extracted values

Location: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:352`.
Actual source: stage-6 recorded plumbing data contains `service-body.blocks` as an array. The worker's component input `family/component-library/sections/SectionContent.astro` declares `blocks: string[]`. Assembly consumes these structured blocks. When a worker emits an object instead of an array, synthesis flattens its values and replaces the actual prop with refs. `candidate-binding.js:resolvePropValue` manufactures an array because Props asks for one, so the actual mismatch disappears.

Trace: ran the real stage-7 command with all committed family sources, composition, Props, manifest, log, IA and assets. Baseline exit 0, no findings. In a temporary copy, replaced only plumbing `service-body.blocks` with an object mapping `0` and `1` to the original two blocks. Exit 0, stdout empty, stderr empty. The data now violates the array Props contract and breaks array consumers, but is approved.

Hits brief criterion 3 (Props type mismatch must fail), D3, and the common function-check contract. Existing `fail-props-misfit` only checks an unmatched scalar literal and misses values converted to refs. Validate actual extracted values against Props independently of source-ref synthesis. Add a source-backed array/object negative.

### F2 — A short substring certifies a full writer paragraph

Location: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:173` (`shortExact`), used by source coverage synthesis.
Actual source: the committed writer output and stage-6 plumbing recording contain `Spine Plumbing Co handles repairs and installs for Harrison homes.`. Mode A requires verbatim content and the locked function contract requires nothing written to be dropped. `a.includes(b) || b.includes(a)` certifies either direction of containment, so a partial extraction certifies the complete source unit.

Trace: same real stage-7 invocation and inputs as F1, baseline exit 0. Changed only `service-body.blocks[0].content` to `Spine Plumbing` in a temporary copy. Exit 0, stdout empty, stderr empty, despite losing the rest of the source paragraph. This is a mutation of recorded real writer output, not an invented source sentence.

Consequence: incomplete content passes the approval check and reaches assembly without a named finding. Hits brief criterion 3's dropped-content protection, D3, and design's preservation rule. Existing dropped-block case removes an entire unit and misses partial loss. The extracted value may contain a full source unit, but a source unit containing only the extracted fragment cannot establish preservation.

### F3 — Valid CUSTOM-page entries are invisible to the checker

Location: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:528`.
Actual source: `phases/content-extraction.md` Mode A Step 3 emits CUSTOM entries under `data.sections[consumerId]`; `phases/page-assembly.md` explicitly consumes that format. The checker unconditionally reads `pageData[entry.cons]`, which supports TEMPLATE output only.

Trace: the passing `pass-full` fixture already declares `$schema: composition-v1` and `content_source` sections, but incorrectly places its CUSTOM entries at top level. Copied it to a temporary directory, moved the unchanged entries under `sections` as the live worker/assembly contract requires, and ran the real CLI with that fixture's writer, manifest, composition, Props, log and assets. Exit 1 with blank-shown/unbound-unit findings for every consumer, including `plumbing intro blank-shown heading` and `plumbing intro unbound-unit intro#residential-plumbing`.

Consequence: an ordinary CUSTOM-page extraction cannot pass the newly required post-extraction gate. Hits D1/D3 and brief's every-page/common-check contract. Fix the data join according to the composition schema and cover the documented CUSTOM envelope.

### F4 — Saving an approved mirror makes rendered coverage halt on the working copy

Locations: `approved-page-data.js:85`, render coverage `scripts/lib/data-extractor.ts:34`, and `scripts/lib/route-pairing.ts:20`.
Actual source: Step 4's `save` copies page data into `_approved` and retains the working file. Page assembly now imports the mirror and records that imported path in `.page-map.json`. Render coverage still recursively enumerates both files; it skips private filenames, not the `_approved` directory or the unapproved counterpart.

Trace: created a temporary project with `src/data/pages/home.json`, ran the actual save CLI (exit 0, `saved 1 file(s) to _approved/`), and supplied the page-map binding that the changed CUSTOM assembly Step 7 requires: route `/`, data_file `src/data/_approved/pages/home.json`. The actual `extractDataFiles` returns both `/src/data/_approved/pages/home.json` and `/src/data/pages/home.json`. Actual `pairDataFilesToRoutes` then throws `PAIRING_UNMATCHED_FILE` for `src/data/pages/home.json`. No missing route or malformed map is involved.

Consequence: a normal approved production project fails rendered coverage before checking any content. Hits brief criteria 7/10 and D7/D9. The stage-11 scaffold copies data directly into `_approved` and contains no working counterpart, so its green stage-12 test misses the normal save output. Verify the actual approved revision consistently and cover a project produced by `save`, with both copies present.

### F5 — Approval happens before media integration, so assembly reads stale media data

Locations: `phases/content-extraction.md:230` (save), `:236` (media integration), `phases/media-asset-integration.md:235-264` (working-file writes), `phases/page-assembly.md:187/236` (mirror reads), `finalize/coverage.md:61` (checks approved revision).
Actual source: the supported media manifest integration updates per-page `galleryImages` and `heroImage`, with manifest-wins authority, after extraction. Step 4 now snapshots the page before Step 5 performs those updates. Neither Step 5 nor finalize refreshes the mirror after the integration, and final coverage is instructed to check the earlier approved copy.

Trace: followed the documented sequence in a temporary project: actual save CLI, then add the media integration's `galleryImages` field to the working page. Working file contains `[{src: /images/heater.jpg, caption: Heater}]`; the mirror has no `galleryImages`. The live media instructions write `src/data/<family>/<slug>` while the changed assembly instructions import `src/data/_approved/<family>/<slug>`.

Consequence: pages with a media manifest assemble stale or absent gallery/hero assignments, including stale values that should have been overridden. Hits criterion 7 and the existing media manifest-wins contract. Approve the complete post-integration revision before downstream consumption and test that the saved data includes the integration result. This requires reconciling the phase instructions, not merely changing a fixture.

### F6 — The locked real writer proof was not run after writer guidance changed

Source/criterion: design's Standing design explicitly requires one real extraction call **and one real writer call**, through their consumers and checks, for this leaf's extraction and writer prompt changes. U4 changes `write-content/kit/contracts.md` and `templates.md`. The report lists live extraction and assembly runs only and calls every criterion verified. The retained stage-2 metadata identifies `design-create-compositions`, dated before this leaf's writer changes, not a run of the changed writer.

Consequence: the required consumer-bound proof of the new free-structure writer guidance is absent. The new structured source text added directly to family fixtures proves downstream handling, not the updated writer's behavior. This is a material verification gap against a locked design requirement, rather than uncertainty about model output. A must run and record the required writer proof through the prescribed launch/tier/consumer checks, feed its output through the relevant extraction/render checks, and report the actual evidence. B cannot replace a required live run with a handcrafted fixture.

## Verification

- Reused report evidence for configured parity/contracts/test/test_changed/selftest checks: PASS at reviewed head. No changed code or unrelated-check concern warranted repeating the full suite.
- Installed using configured setup under `flock` before additional dependency-using proofs: frozen lockfile install succeeded, no changes.
- Independently ran `bun run test:check-extracted-entries`: all 18 cases PASS.
- Independently ran `bun run test:approved-page-data`: all 3 cases PASS.
- Independently ran `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`: 66 pass, 0 fail, 304 assertions. Real Astro builds and typed scalar-drop negative pass.
- Diagnostic probes above intentionally exercise contract failures outside the committed test suite. Their expected negative results are not red configured checks. No base-run disposition applies.
- All temporary probe files were allocated under exported TMPDIR and removed on success. Worktree clean after verification.
- Dispatch docs remove script/review lanes, writer docs remove selector mandate, worker instructions retain structured entries and #165 rules. D6 fixtures have before/after pairs, but F1-F3 show the checker does not cover all live input contracts.
- Stage-6/10 metadata, transcripts, launch/session replay and structured payload assertions support extraction/assembly proof. The deleted `composition-authority-spine.test.ts` cases are retained in `composition-spine.test.ts` stages 2/3/10, with script parity replaced as requested.
- No AREA.md appears in the diff, so no changed-area path listing applies. Affected behavior documents were reviewed even where unchanged, including media integration, page-map pairing, and the common candidate-binding library.

## Test-Change trailers

The following trailers appear in base..5bfa51b87a8b84fd1c9b719790618978a8147a01. Their cited sources are valid: criterion 1 supports retired-review refusal, criterion 5 supports removing the old shape-halt fixture, criteria 2/9/10/11 support grown structured sources, Props stubs, recording re-capture, added spine stages and removal of script parity. The named duplicate suite remains covered by composition-spine.test.ts. No unsupported existing-test deletion or assertion rewrite was found. These valid trailer sources do not cure F1-F6.

- `Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/compositions/service.json deleted: form gates retired by brief criterion 5; the shape-mismatch halt no longer exists.`
- `Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/fixture.json deleted: form gates retired by brief criterion 5; the shape-mismatch halt no longer exists.`
- `Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/writer/service-pages/plumbing.md deleted: form gates retired by brief criterion 5; the shape-mismatch halt no longer exists.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionContent.astro declared structured items/rows/images props for extraction entries and stage-7 Props checks (brief criteria 2, 10).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionCta.astro declared blocks prop for extraction entries and stage-7 Props checks (brief criteria 2, 10).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/SectionStats.astro declared blocks prop for extraction entries and stage-7 Props checks (brief criteria 2, 10).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/drain-cleaning.md grew criterion-2 structures inside existing sources; stage-2 bindings still cover them (brief criterion 2).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md grew criterion-2 structures inside existing sources; stage-2 bindings still cover them (brief criterion 2).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/README.md spine stage-6/7/11/12 ownership; script stand-in replaced by recording (brief criterion 9).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts spine stage-6/7/11/12 ownership; script stand-in replaced by recording (brief criterion 9).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/stages.json spine stage-6/7/11/12 ownership; script stand-in replaced by recording (brief criterion 9).`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/captures/posttool-toolu_01JsizJaCi2iiTVvxWNWtTPT.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/captures/pretool-toolu_01JsizJaCi2iiTVvxWNWtTPT.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/captures/subagentstop-a66118b5ab2984e9a.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/handoff.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/drain-cleaning.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/meta.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/output/log.md stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/output/site/src/pages/services/[...slug].astro stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/session.json stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/transcript-child.jsonl stage-10 coherence re-record on stage-6 output (brief criterion 9); re-recorded, never hand-patched.`
- `Test-Change: .claude/hooks/tests/composition-spine.test.ts added stage-6/7/11/12 cases and retired the script-parity block; updated stage-10 join/guard forms and stub Props expectations for the coherence re-record and stub-declared structured keys (brief criteria 2, 9, 10, 11); no other existing expectation changed.`
- `Test-Change: .claude/hooks/tests/composition-authority-spine.test.ts deleted as a duplicate of composition-spine.test.ts, which asserts the same stages 2, 3 and 10 over the same fixtures plus stages 5, 6, 7, 11 and 12.`
- `Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts brief criterion 1 retires the review-only dispatch rule; review_only success expectations replaced by retired-mode refusal.`

## Operator actions

None. No credential, permission or live-mutation authorization blocked this review.

## Phase result

`akrogon phase agent-content-extraction check.repair --slot B --verdict fix` returned `recorded`. Slot B verdict is recorded. The initial aggregate is waiting for slot A, so no move to repair is established yet.

## 2026-10-08 check.repair

Repair base: `5bfa51b87a8b84fd1c9b719790618978a8147a01`.
Repair head: `e490d4a94ca6bd0aff9c089b0e53246d56282c6c`.
Reviewed both seats' findings. Duplicate references are qualified below as A/Fn or B/Fn. No plan/design edits, required live calls, operator mutations, or merge_checks were performed.

### Repairs and evidence

| Finding | Test commit | Fix commit | Evidence |
|---|---|---|---|
| B/F1 actual Props | `be988b8a5` | `9bb900b7e` | New test replaces the real stage-6 blocks array with an object. Before: expected exit 1, received 0 (0 pass, 1 fail). After: exit 1 with `plumbing service-body props-misfit blocks` (1 pass, 0 fail). Actual values are passed as literals to the existing common Props validator, separately from synthesized source refs. |
| B/F2 truncated source | `38d3fd778` | `5eba78bc1` | New test truncates the recorded writer paragraph to `Spine Plumbing`. Before: expected exit 1, received 0 (1 pass, 1 fail). After: exit 1 with unbound-unit (2 pass, 0 fail). Coverage now requires the value to contain the complete source text. |
| B/F3 CUSTOM envelope | `3daeb0c65` | `7c752281d` | New test converts the recorded template composition to CUSTOM authority fields and wraps unchanged entries under `sections`. Before: expected exit 0, received 1 (2 pass, 1 fail). After: exit 0 with no findings (3 pass, 0 fail). The checker joins CUSTOM entries through `pageData.sections`. All 23 old CUSTOM fixture data files were wrapped without changing values or expectations because Mode A Step 3 and assembly require this envelope. Each changed old fixture has its own Test-Change trailer citing that live contract. |
| B/F4 approved coverage | `c0dd727e4` | `dda7dbe89` | New test uses the actual save CLI, retains the working file, and pairs the saved path through the real page-map boundary. Before: PAIRING_UNMATCHED_FILE on working `src/data/pages/home.json` (0 pass, 1 fail). After: exactly one approved file pairs, its Licensed payload is extracted (1 pass, 0 fail). An existing approved directory defines the coverage data root. Projects without a saved revision retain their existing data-root contract. Render INDEX documents that selection. |
| B/F5 and A/F2 approval order (same defect) | docs fix | `b691665c0` | Before: extraction Step 4 saved, Step 5/6 then mutated working files, finalize checked the stale approved mirror. After: extraction Step 4 checks working entries, integrations update working data, finalize Step 4 checks the final working files and saves the mirror. Followed the corrected sequence with actual save CLI on a temporary final location page: `saved 1 file(s) to _approved/`, then read-back equals final data and preserves galleryImages, heroImage and providers. No prose-wording test added. |
| A/F1 dispatch example | docs fix | `84c444e29` | Before: four IDs/page_count 4 despite the five-page example. After: homepage, services-plumbing, services-electrical, locations-harrison and industries-restaurants are present in both ID lists, page_count is 5. No prose-wording test added. |

`e490d4a94` refreshes only the two newly added regression-test checksum entries using the repository generator. All temporary test/probe directories and commit-message files were removed. No unrelated files were changed.

### Proof against the plan

- Criteria 1/8: dispatch and writer-selector sweeps have no matches. Writer examples and design-owner gap routing remain intact.
- Criteria 2/9: retained real extraction/assembly recordings, tier/launch metadata and stage-6 replay remain the proof. Extraction guidance inside Mode A and the fixture family were not changed during repair. The approval sequencing change is outside the model extraction mapping instructions. No recording was hand-patched.
- Criteria 3/4/5/6: check-extracted-entries fixtures pass all 18 cases, plus the three source-backed regression tests. The legacy extractor fixture command passes, including the removed shape-halt behavior's surviving extraction cases.
- Criterion 7: approved-page-data fixtures pass 3/3. Corrected final approval order was checked with gallery, hero-image and provider fields. Approved render regression passes with both working and saved files present.
- Criteria 10/11: typed render fixture verifier passes 12/12. Full hooks:selftest includes the real stage-11 Astro builds and stage-12 scalar-drop negative. Its terminal result is recorded below once complete.
- Final focused regressions: 4 pass, 0 fail, 13 assertions across the two new files.
- hooks:typecheck: exit 0. `git diff --check` against repair base: clean. Worktree clean.
- Configured parity: exit 0, 23 pass/0 fail. Configured contracts: exit 0. Configured test: exit 0 (23 parity pass plus contracts). Configured test_changed: exit 0 with the required exported AKROGON_BASE (23 parity pass plus contracts). These commands include the configured frozen-install lock. Contracts has only the previously recorded untouched backlink-portfolio output warnings.

### Handed to A

- B/F6: required live writer run through the prescribed consumer/launch/tier and checks, followed by its recorded downstream proof. Required live runs belong to A under check.repair. Existing composer/extractor/assembly recordings are not substituted for this missing writer proof. Keep the report's unverified evidence accurate until this run is complete.

### Operator actions

None. No permission or credential blocker was encountered. All doable Fixes were repaired. This is a handoff for required live evidence, not an operator-only stop.

### Final check result

Configured selftest completed with exit 0: 2609 pass, 6 existing todo, 0 fail, 17847 assertions across 182 files, 119.88 seconds. All five configured checks passed. The sole outstanding Fix is B/F6, handed to A above.

`akrogon phase agent-content-extraction check.fix --slot B` returned `moved check.fix`. A owns the remaining required live writer proof.

## 2026-10-08 check.review after A's check.fix

Prior initial reviewed head: `5bfa51b87a8b84fd1c9b719790618978a8147a01`.
B's already-verified repair head / A repair base: `e490d4a94ca6bd0aff9c089b0e53246d56282c6c`.
Reviewed A repair head: `d0faf7d06491646d6db426ee25040e23f51c39bb`.
Scope: A's repair diff from e490d4a94, plus confirmation of earlier findings. No new findings were opened outside that repair diff. No code edits or commits during this review.
Verdict: **fix**.

### Earlier findings

B/F1-F5 and A/F1-F2 remain repaired. Replayed B's four regressions: all pass. The actual-Props validation, complete-source matching, CUSTOM envelope, approved coverage selection and final approval order remain in place.

B/F6 is resolved: writer-proof records a real write-batch call under the changed writer guidance, followed by dev-extract-batch consuming those recorded outputs. Writer metadata dates the run at 2026-10-08T19:28:12.769Z, revision 0fb1f919ca327fa1d459d6bec552f42829f3ae7f. Extraction metadata dates its run at 19:33:43.074Z, revision f35d4c6d4e27cfaafebcba6e8053921e16baef87. Capture uses launchSkillSession, skipPermissions false, Sonnet 5.5 parent/medium, Skill allowlist and trusted consumer-u4. Recorded session/transcript replay confirms the pinned Sonnet 5.5/high children. Writer logs report both units done. The real checker accepts the recorded structured entries, and the pinned Astro build plus typed render coverage passes through inputs.dist_root. The render scaffold is explicitly deterministic, not presented as a live assembly run.

### F7 — Joint matching hides reordered steps

Introduced by `e9b334a83`, at `check-extracted-entries.js:312-337`; the resulting ref lists are built at lines 370-375.

Source/criterion: brief done-criterion 3 explicitly requires reordered steps to fail with a named finding. The existing fail-reordered-steps writer input is the criterion's numbered workflow: Isolate the water supply, Replace the failed section, Pressure-test the line. The component contract declares steps: string[]. The repair newly allows ordered-step units to be certified from consecutive partial values.

Reproduction: copied that existing fixture into TMPDIR, retaining its writer, manifests, CUSTOM composition, Props, log, IA and asset root. Changed only extracted sections.steps.steps to:

```json
["Pressure-test", "the line", "Replace the", "failed section", "Isolate the", "water supply"]
```

Ran the actual checker with those inputs. Prior B repair head e490d4a94, in a detached checkout installed with the configured frozen-install lock: exit 1, reporting unbound-unit for steps#ordered-step-1, -2 and -3. Current head: exit 0, stdout empty, stderr empty. Both commands completed; the temporary checkout was removed. This is a diagnostic comparison of the repair change, not a red configured-check/base-defect disposition.

Cause: the new joint loop walks candidates in inventory/source order and inserts matches into a Map in that order. It discards the actual matching value position. byKey then emits refs from that Map, so the shared step-order check receives steps 1, 2, 3 even though the extracted values hold steps 3, 2, 1. Source coverage and Props validation both pass, silently approving the reversed workflow.

Consequence today: the newly accepted split-value extraction can reverse a numbered process while passing the post-extraction gate. This blocks under criterion 3's named outcome. The check.review rule for a scenario explicitly named by a done-criterion applies, rather than treating this as an unsupported handcrafted-input concern. It is introduced by A's repair: the same input is rejected at the prior repair head.

Repair: preserve actual extracted destination order when generating refs for jointly matched ordered steps, or exclude ordered steps from joint matching. Add a regression at the real CLI boundary that fails before the repair and passes after it. Existing fail-reordered-steps uses complete step values and does not enter the new joint branch, so its green result misses this failure.

### Verification

- New writer-proof suite plus both B repair regression files: 19 pass, 0 fail, 128 assertions. This includes the real Astro build and typed coverage of the live writer output.
- Post-extraction fixture suite: 19/19 cases pass, including composition-directory dispatch. The joint-order probe above still returns a false pass.
- Diff check against A's repair base: clean. No AREA.md changes. Opened the changed CLI contract, capture driver, proof inputs/recordings, render tests and the unchanged shared candidate-binding step-order rule.
- Test-Change trailers in e490d4a94..HEAD: none. Every changed test/fixture path is newly added relative to that repair base. The changed existing verifier script is outside the path rule in src/test-files.ts. No prior test assertion or fixture was rewritten/deleted by A's repair.
- No operator blocker, reusable Nit or lesson claim is held in this re-check. Final configured-check results follow below.

Final configured checks: parity, contracts, test, test_changed and selftest all completed with exit 0. Selftest: 2624 pass, 6 existing todo, 0 fail, 17962 assertions across 183 files, 116.64 seconds. Logs and exact commands/statuses are saved in implementation/recheck-B-checks/results.json and the adjacent per-check logs. All temporary probe files and the detached comparison checkout were removed. Worktree remains clean. Verdict fix solely for F7.

Phase result: `akrogon phase agent-content-extraction check.repair --slot B --verdict fix` returned `moved check.repair`. B owns repair of F7.

## 2026-10-08 check.repair: F7

Repair base: `d0faf7d06491646d6db426ee25040e23f51c39bb`.
Repair head: `bba913d5eb70558c5cc2b33383b857dcff2aa5ca`.
Latest reviewed Fix: F7 only. Earlier findings remain resolved. No operator action or item handed to A remains.

- Test commit `4af7f787c`: adds `joint-step-order.test.ts`, which copies the existing numbered-workflow fixture and submits the exact reversed partial-value sequence recorded in F7 to the actual CLI. Before fix: expected exit 1, received 0. Terminal result: 0 pass, 1 fail, 2 assertions.
- Fix commit `bba913d5e`: removes ordered-step from JOINABLE and updates the matching comment. A step is certified through its complete extracted value, which preserves the existing destination-order check, rather than through a source-ordered joint window. Adds only this new test's generated checksum entry. No shared-library or model-instruction change.
- After fix: the regression returns exit 1 with named `plumbing steps unbound-unit steps#ordered-step-1` (also -2 and -3), so its test passes. Joint-step regression plus the live writer proof replay: 16 pass, 0 fail, 118 assertions. Recorded writer/extraction outputs still pass the real CLI, the real pinned-Astro build, and typed rendered coverage.
- Post-extraction fixtures: 19/19 pass. This retains the complete-value reordered-step negative, all other criterion-3 failures, missing-unit coverage, form-mismatch case, and #165 before/after cases.
- No existing assertion, fixture or recording changed. The regression is a new test file, so no old-file Test-Change trailer is needed.
- Recorded reusable lesson under the registered checkout's learnings: LESSONS.md plus history/2026-10-08-agent-content-extraction-joint-step-order.md. Mechanism: synthesized refs must preserve destination order or exclude order-sensitive units. Left uncommitted for the operator as required. No reusable Nit is held.
- Plan proof: dispatch and writer-selector sweeps have no remnants (criteria 1/8). Legacy extractor fixtures pass (criterion 5), approved-page-data fixtures pass (criterion 7), render coverage fixtures pass 12/12 (criterion 10). Full selftest replays the structured extraction/spine/real-build/scalar-drop proof for criteria 2/9/10/11, plus B's existing Props/truncation/CUSTOM/approved-data regressions. No model instruction or writer input changed, so retained live recordings remain current.
- git diff --check against repair base is clean. The worktree is clean. Temporary regression directories were removed on both failed and successful runs. Exact final configured checks and terminal results follow below.

Final configured checks: parity, contracts, test, test_changed and selftest all completed with exit 0 at repair head bba913d5e. Selftest: 2625 pass, 6 existing todo, 0 fail, 17965 assertions across 184 files, 109.14 seconds. Commands, statuses and logs are saved under implementation/repair-F7-checks/. No merge_checks ran. F7 is repaired, every prior Fix is resolved, no operator actions or A handoff remains.

Phase result: `akrogon phase agent-content-extraction merge --slot B` returned `moved merge`.

## 2026-10-09 solo merge attempt df030461

Prior reviewed head: 7011a1f3697a719049d3c736926058de754d30b6. Old base: 70cb76dfccdf6258b78049efad5abfddb28667e9. Rebase target: b89a1559d6ee6b0c34d8561d5ec2932a230d7244. Resolved head: 9aa5918f37b2a4a32732c61d619121bf38d6a604. Package conflicts retain main motion-probe and leaf check-extracted-entries / approved-page-data entries. No assertions or fixtures changed. Range-diff: implementation/merge-df030461/range-diff.txt.

Merge checks: parity, contracts, test, test_changed and selftest exited 0. Selftest: 2803 pass, 11 todo, 0 fail, 18826 assertions across 196 files. framework:verify exited 1. Target: b89a1559d6ee6b0c34d8561d5ec2932a230d7244. Tested head: 9aa5918f37b2a4a32732c61d619121bf38d6a604. Full commands and outputs: implementation/merge-df030461/results.json and per-check logs.

Failure: runner-reporting.test.js corrupts the removed fail-shape-mismatch fixture, causing ENOENT before its aggregation assertion. This leaf deliberately retired that fixture under brief criterion 5. Repair should use surviving extractor cases to prove failure aggregation without restoring the retired shape gate.

```text
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | 27 |       cpSync(join(import.meta.dir, 'vendor-purpose-split'), join(scratch, name), { recursive: true });
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | 28 |     }
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | 29 |     expect(run(scratch).status).toBe(0);
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               |                                      ^
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | error: expect(received).toBe(expected)
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | 
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | Expected: 0
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | Received: 1
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | 
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction/.claude/skills/dev-build-astro/test/offer-privacy/reporting.test.ts:29:33)
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | (fail) offer-privacy runner reports every failing case [8.55ms]
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | 
framework:verify:core | framework:verify:rest-b      | test:sb-offer-reporting               | .claude/skills/dev-build-astro/test/offer-reservation/reporting.test.ts:
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 41 | }
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 42 | 
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 43 | function editFixtureJson(root, name, mutate) {
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 44 |   const file = join(root, name, 'fixture.json');
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 45 |   const fixture = JSON.parse(readFileSync(file, 'utf8'));
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       |                                   ^
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | error: ENOENT: no such file or directory, open '/tmp/akrogon-1000/agent-content-extrac-cd20151421fc/runner-reporting-QaOH36/fail-shape-mismatch/fixture.json'
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       |       at editFixtureJson (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction/.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js:45:30)
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       |       at corrupt (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction/.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js:133:7)
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction/.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js:291:17)
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (fail) runner failure reporting > verify-extract-template-family-fixtures reports both corrupted cases [3.40ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) runner failure reporting > verify-404 --self-test reports both corrupted cases [21.05ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) runner failure reporting > verify-analytics-id --self-test reports both corrupted cases [9.80ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) runner failure reporting > verify-astro-architecture --self-test-layout-head-slot reports both corrupted cases [37.78ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) runner failure reporting > verify-astro-architecture --self-test-sitemap-finalizer reports both corrupted cases [47.24ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) runner failure reporting > verify-astro-architecture --self-test-site-url reports both corrupted cases [41.36ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) runner failure reporting > verify-page-map --self-test reports both seeded cases [6.82ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) runner failure reporting > verify-astro-architecture --self-test-motion-mount reports both seeded cases [39.78ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) sequential chain failure reporting > test:motion-coverage reports both corrupted legs [1406.37ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) sequential chain failure reporting > test:sitemap-finalizer reports both corrupted legs [103.89ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (pass) sequential chain failure reporting > test:redirect-continuity parent runs both legs and reports both failures [821.94ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 1 tests failed:
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | (fail) runner failure reporting > verify-extract-template-family-fixtures reports both corrupted cases [3.40ms]
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       | 
framework:verify:core | framework:verify:rest-a      | test:sb-runner-reporting                       |  28 pass
```

Phase result: akrogon phase agent-content-extraction check.fix --slot B --attempt df030461-02e9-4b90-b057-2ad6ea6800c3 returned moved check.fix. No push occurred. Generated untracked Python cache removed.

## 2026-10-09 check.review after merge repair

Repair base: `9aa5918f37b2a4a32732c61d619121bf38d6a604` (rebased head recorded at merge).
Reviewed head: `35d42aea55a8f74c516d65a2a2723dc33b27fce2`.
Scope: the two repair commits only. Verdict: **ready**. No new Fix, Nit or operator action.

- `eb30a14a2` resolves the recorded runner-reporting ENOENT. The corruption targets surviving `fail-field-empty`, which has a genuine SECTION_FIELD_EMPTY failure, plus `pass-three-families`. Both statuses are inverted and both case names remain asserted. Aggregation proof remains intact. Brief criterion 5 justifies retiring the old shape fixture.
- `35d42aea5` resolves both the privacy doc-contract failure and its dependent reporting failure seen in the merge log. The executable privacy model, fixture seeds and immutable shared-data assertions read the approved mirror required by brief criterion 7 and the existing page-assembly privacy-split contract. Vendor comparisons, split decisions, consent config and redirect expectations are unchanged.
- All earlier extraction, writer-proof, approval and F7 fixes remain intact. No model instruction, recording, source input or runtime extraction code changed. No AREA.md changes. No documented production behavior changed by this repair, which aligns proof with the already-live contract.

### Test-Change trailers

- `eb30a14a2`: `.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js` cites brief criterion 5 retiring the shape gate and fixture. Valid source, surviving case still checks both failures.
- `35d42aea5`: `.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts` cites brief criterion 7 moving assembly reads to the approved mirror. Valid source, model and doc contract match the live paths.
- `35d42aea5`: `.claude/skills/dev-build-astro/test/offer-privacy/vendor-purpose-split/fixture.json` cites the same criterion for the shared seed path. Valid source, seed content unchanged.

These cover all three changed old test files under src/test-files.ts. No test deletion or unsupported expectation change.

### Verification

Configured frozen installation completed successfully under its lock before focused proof. At reviewed head:

- `bun run test:sb-runner-reporting`: exit 0, 29 pass, 0 fail, 98 assertions across 2 files. The previously failing extraction-runner aggregation case passes.
- `bun run test:sb-offer-privacy`: exit 0, doc contract and vendor-purpose-split case pass.
- `bun run test:sb-offer-reporting`: exit 0, 4 pass, 0 fail, 18 assertions across 4 files. Previously failing privacy aggregation passes.
- Repair diff whitespace check clean. Worktree clean. No edits or commits during review.

Reused A's final-head selftest evidence (2803 pass, 0 fail, 196 files) and test_changed evidence (parity + contracts pass) from implementation/report.md. Earlier complete plan proof remains valid because this repair changes only test plumbing. No merge_checks run in this review. Merge owns fresh framework verification.

Phase result: `akrogon phase agent-content-extraction merge --slot B --verdict ready` returned `moved merge`.

## 2026-10-09 solo merge attempt a82007d6

Prior reviewed head: 35d42aea55a8f74c516d65a2a2723dc33b27fce2. Rebased without conflict onto 495ef81382c71efdce5e5c8152909bef77c7bf7b. Resolved head: 2ccc3953415f2d40d2039365692a8c8dd999ebc0. Worktree clean.

All configured checks passed at 2ccc3953415f2d40d2039365692a8c8dd999ebc0: parity, contracts, test, test_changed, selftest and merge verify each exited 0. Selftest: 2949 pass, 6 todo, 0 fail, 19444 assertions across 203 files (167.32 seconds). Framework verify completed successfully, including repaired offer privacy and runner-reporting cases (29 pass). Commands and logs: implementation/merge-a82007d6/results.json and adjacent logs. Completion-owner briefs were gathered from composition-contract before completion.

Merge check acknowledgement: ok. Completion call under attempt a82007d6-cc5b-4615-9228-b1809bbf5550 returned moved merged (exit 0). No issue complete or epic complete line was emitted, so no completion broadcast was due.

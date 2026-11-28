# Slot B review

- Date 2026-11-24
- Target `origin/main`
- Base `6c71a5c918089a72cbb7843b95b78d6477efb35d`
- Reviewed head `aeb05337bf24dc853b7f7ab376e8b48f273f2273`
- Verdict `fix`

## Fixes

- **F1. The batch worker still receives instructions that prevent writing reviewed images.** The website blueprint dispatches the custom and template build subroutines through `design-compose-batch`. Custom Step 5 tells the batch worker to pick a photo, limits writing `media_path` to direct mode, and says batch without a mockup writes suggestion text only. A custom page with a suitable photo can therefore ship with just a suggestion. The template's section instructions likewise keep the condition that writer pages name per-member images, even though the preceding line gives the choice to the composer. They omit the dimension check and the reason for the photo in the rationale. Resolve these instructions at custom Step 5 and template lines 125–127 so batch writes from the declared pool, preserves approved mockup slot structure, and records why the chosen photo fits. This blocks the brief's authoring behavior and plan D7. [Custom Step 5](/home/ivan/.akrogon/worktrees/framework/composer-picks-photos/.claude/skills/design-create-compositions/subroutines/build/page-composition.md:114) [section instructions](/home/ivan/.akrogon/worktrees/framework/composer-picks-photos/.claude/skills/design-create-compositions/subroutines/build/template-composition.md:125)
- **F2. A literal intake path fails the composition path gate.** The real optimizer emitted `.spec/shared/business/media/web/photos/hero-ad75da75.webp` for an uploaded JPEG. The new create and repair instructions do not tell the worker to convert that pool `output_path` into the required composition spelling. Copying it as directed by D7/D9 fails composition finalize Gate 3 for both `media_path` and `by_page.*.media_path`. The local-business blueprint runs this gate after the composer and before the slot audit, so a valid client photo can block the build. Specify the leading `/` when writing the selected map path. Evidence is `review-b-optimizer-path` below. [composition finalize Gate 3](/home/ivan/.akrogon/worktrees/framework/composer-picks-photos/.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:155)
- **F3. A unit without either photo file cannot start.** All three planner examples tell the planner to emit `source_paths: null` when both files are absent, a case the leaf explicitly supports for runs without photo intake. Real `batch-lane create` accepted and emitted that unit. At Skill admission, `buildDeclaredOutputAuthority` passes the null value to `normalizeRepoRelative`, which throws on `filePath.replace` and blocks dispatch. Use the existing list shape with `[]` when empty and prove the emitted handoff can open its read window. This hits D5/D6, R3 and the brief's criterion 2. Evidence is `review-b-photo-contract` below. [planner examples](/home/ivan/.akrogon/worktrees/framework/composer-picks-photos/.claude/skills/design-create-compositions/subroutines/prep/page-planner.md:249)
- **F4. Repair replaces the audit's fresh read paths with the planner's older list.** A site can add its optional photo README after prep and run the slot audit against existing compositions. Audit unit derivation then supplies the README in both `photo_notes_path` and `source_paths`. The join at `.claude/skills/_shared/scripts/batch-lane.ts:552–555` overwrites the finding's `source_paths` when the existing manifest row has a list. The real repair lane emitted `photo_notes_path` with the current README, but its authority list named only the map. The worker must issue a Read for the README, and the business guard admits only the paths in that authority list. The reverse case can leave a deleted path in the list and fail preflight. Preserve the audit's declaration through repair and cover the real manifest join in the test, which currently has no repair manifest row. This blocks brief criterion 2 and plan D8/R2. Evidence is `review-b-photo-contract` below. [Audit unit derivation](/home/ivan/.akrogon/worktrees/framework/composer-picks-photos/.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:90)
- **F5. The slot audit still gives two incompatible repair field contracts.** The production `composition-slots` route receives this subroutine. Its inputs table says every mapped finding gets `assignment_manifest_path`, while Unit Derivation says to attach the new photo keys. The inputs table does not resolve the optional README at all. A gate following the table can emit the old handoff or omit the notes, leaving the repair worker without its required read. Keep the assignment manifest as the audit's Step 0 output and give the audit the exact photo inputs and repair fields. This hits criterion 2 and D8. P2's negative assertion currently sees only Unit Derivation, so it passes with the conflicting instruction in the same subroutine. [this subroutine](/home/ivan/.akrogon/worktrees/framework/composer-picks-photos/.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:44)
- **F6. The build's contract still instructs a halt for reviewed reuse.** The live Astro contract says two pages using one source in the same slot halt with `IMAGE_SLOT_SHARED_IDENTITY` at line 349. A normal family can now deliberately use one reviewed photo for every member, and the real wired recheck permits that. A builder following that contract can halt a valid family. Remove the obsolete error from the contract as D4 and acceptance criterion 4 require. [The live Astro contract](/home/ivan/.akrogon/worktrees/framework/composer-picks-photos/.claude/skills/dev-build-astro/kit/contracts.md:349)

## Verification

- Reopened the current kept implementation logs. `check changed-tests-post-rebase: 0 implementation/check-changed-tests-post-rebase-1795489772601-912601.log` ran 187 cases across eight files after the last test changes, including the six named touched suites, publisher tests, and the business-read guard. Stage 3 ran within the full media-intake file. The combined run used the planned `--isolate` semantics and kept all cases. The configured cheap receipt is green on the reviewed head (`implementation/check-cheap-1795489802710-949694.log`). The separate typecheck and wiring logs (`check-typecheck-1795489596655-490160.log`, `check-wiring-1795489600758-530223.log`) are green. The relevant inputs for those two runs are identical across the opening rebase.
- `check review-b-neighbors: 0 implementation/check-review-b-neighbors-1795489999081-1273803.log` covers the three planned neighbors absent from the 187-case log. The finished-site review, composition spine and template extraction spine passed all 146 cases.
- `check review-b-p1-before-after: 0 implementation/check-review-b-p1-before-after-1795490096132-1416905.log` ran the same P1 assertion against base and head with the pool input both revisions can accept. Base failed at the unwanted `home|feature|image` entry. Head passed. Current suite assertions verify the actual reviewed hashes and per-member bindings.
- `check review-b-photo-contract: 1 implementation/check-review-b-photo-contract-1795490043150-1340803.log` extends the existing scratch-repo proof with the planner's no-photo shape and the audit's map plus newly added README. Both reproduced defects. The original positive create and guard cases in the same diagnostic passed. The preceding probe failed to resolve its temporary test's dependencies and was discarded.
- `check review-b-optimizer-path: 0 implementation/check-review-b-optimizer-path-1795490067651-1376361.log` ran the real local optimizer. Its managed path did not match the finalize gate's documented prefixes.
- The ref index, relevant area entry points, and affected skill documents were followed. The diff changes no `AREA.md` or references to removed paths. The two stale instructions with live consumers are F5 and F6. `git diff --check` passed.
- Review launched zero paid sessions. The locked design cuts the live composer proof and repair re-record. The old audit replay actively checks the real checker against the recorded inputs, including a stale custom pool pick that must still leave the slot unfilled. The historical repair replay remains evidence of that old run. The future paid repair capture still has a manifest-based objective at `capture.ts:495`, as the report's recapture limitation anticipates.

## Test-Change trailers

All 13 paths matched by `src/test-files.ts` in `origin/main..HEAD` have trailers on `aeb05337bf`. The cited outcomes are applicable.

| Trailer path | Source and judgment |
|---|---|
| `.claude/hooks/tests/image-slot-assignment.test.ts` | Brief criterion 1 and D1/D3/D4 remove pool picks and shared-identity expectations. Reviewed hashes, invalid membership, normalization and missing-byte refusals remain covered. The recorded audit still covers the original legacy custom-pick regression. |
| `.claude/hooks/tests/media-intake-spine.test.ts` | D10 moves the real stage 3b pack to reviewed fills. The old pool expansion case expects the removed picker. SECONDARY and UNASSIGNED_PAGE remain covered, as do reviewed member bindings. |
| `.claude/hooks/tests/composer-photo-reads.test.ts` | New criterion-2 proof. It exercises real lane and hook code. F3–F5 identify where its fixture and doc assertion miss the production contract. |
| `.claude/hooks/tests/batch-size-fit.test.ts` | D6 changes the create reads. The fixture shape follows the live declaration. |
| `.claude/hooks/tests/gate-repair-verdict.test.ts` | D8 replaces the repair's assignment-manifest key with photo reads. The test keeps its gate-verdict assertion. |
| `.claude/hooks/tests/apply-change-routes.test.ts` | D6 changes the required repair keys. The fixture still dispatches the same route. |
| `.claude/hooks/tests/site-media-publisher.test.ts` | D1 removes the way the test produced a mixed manifest. The recorded old assignment format supplies the legacy state and the test still exercises the real publisher and hash checks. |
| `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts` | D1 removes the CLI pool argument and D8 supplies the seeded repair's map. The changed checks align with those sources. The paid capture itself is outside this review. |
| `.claude/hooks/tests/fixtures/image-slot-assignment/pack/compositions/custom/about.json` | D10 adds the reviewed custom fill. |
| `.claude/hooks/tests/fixtures/image-slot-assignment/pack/compositions/templates/service.json` | D10 adds the reviewed member fill. |
| `.claude/hooks/tests/fixtures/image-slot-assignment/pack/compositions/.spec/shared/business/media/photos/team.jpg` | D10 supplies the custom fill's hashable bytes. |
| `.claude/hooks/tests/fixtures/image-slot-assignment/pack/compositions/.spec/shared/business/media/photos/plumbing-team.jpg` | D10 supplies the member fill's hashable bytes. |
| `.claude/skills/dev-build-astro/test/image-prop-wiring/slot-recheck-shared-identity/fixture.json` | D4 expressly deletes the fixture for the removed error. The other real wiring fixtures passed. |

## check.repair (2026-11-24)

Reviewed head `aeb05337bf24dc853b7f7ab376e8b48f273f2273`. Slot A's initial review is at `implementation/review-A.md` on the same head. It identifies the same custom and template instructions, audit inputs and obsolete Astro halt. Repaired head `49613e22d3318d8e06a7e4d7a2252ba3cfcc307a`.

- **F1 (A F2 and A F3).** Custom Step 5 restricted `media_path` to direct mode. `ab7a53b187` tells batch to write the reviewed path and explain the choice, including for slots identified by the mockup. The template rule began with “When the writer pages name per-member images”. `3f3dd8779c` tells the composer to choose entries by dimensions and notes, record the reason, and allows one reviewed path for every member.
- **F2.** The optimizer produced `.spec/shared/business/media/web/photos/hero-ad75da75.webp` in `check review-b-optimizer-path: 0 implementation/check-review-b-optimizer-path-1795490067651-1376361.log`. Gate 3 requires `/.spec/` for this path. `a79e229376` tells the custom, template and repair writers to prefix the map's `output_path` with `/` when writing `media_path`. This preserves the selected derivative and passes the documented prefix check.
- **F3.** The planner said to use `source_paths: null` when neither photo input exists. `c3debf4979` uses `[]` in all three unit examples and the field definition. `49613e22d3` adds a criterion 2 case at the real batch create and declared-read-authority boundary. The executable lane and hook stay unchanged. The case uses the original null value as its deliberate break and fails in path normalization, with all seven existing cases passing (`check repair-b-no-photo-before: 1 implementation/check-repair-b-no-photo-before-1795490670230-2952474.log`). Switching only that input to the fixed empty list preserves the case and passes it with all seven existing cases.
- **F5 (A F4).** The audit inputs table said `assignment_manifest_path` was “attached to every mapped `missing_slots` unit”. `eac59ff901` makes it a Step 0 output and resolves the map and optional README for the repair. Unit Derivation copies those two resolved fields and lists only the existing paths in `source_paths`. This aligns the human-readable audit inputs with the required repair keys.
- **F6 (A F1).** The Astro contract still said a shared identity halts `IMAGE_SLOT_SHARED_IDENTITY`. `8dbc315d4f` removes that clause. The contract retains `IMAGE_SLOT_UNASSIGNED` for unwired slots and the wired checker passes the remaining fixtures.

`check repair-b-proofs: 0 implementation/check-repair-b-proofs-1795490745182-3001758.log` ran 334 cases across all six planned suites and five neighbors, then passed `hooks:typecheck` and `test:image-prop-wiring`. `git diff --check` passed. This pass used local proof and zero paid sessions.

### Handed to A

- **F4.** Preserve the audit's `source_paths` through the `batch-lane repair` manifest join for `missing_slots`. The join currently replaces the finding's array with the planner's stale array. Any repair needs both the executable change and a regression case exercising that join. Existing P3 writes an audit finding but supplies no matching repair manifest row. Use the scenario in `check review-b-photo-contract: 1 implementation/check-review-b-photo-contract-1795490043150-1340803.log` for criterion 2. Prep declares only the map, the operator adds the optional README, and the audit declares both files. Verify the emitted handoff opens a read window that admits both. An explicit empty audit list also owns the declaration when the planner's file has since been removed.

## check.review after check.fix (2026-11-24)

- Base `6c71a5c918089a72cbb7843b95b78d6477efb35d`
- Initial reviewed head `aeb05337bf24dc853b7f7ab376e8b48f273f2273`
- Slot B handoff head `49613e22d3318d8e06a7e4d7a2252ba3cfcc307a`
- Reviewed repair head `208de08e6cbe3101b42d0401e92d904646e95c04`
- Verdict `ready`

**F4 closed.** The repair join at `.claude/skills/_shared/scripts/batch-lane.ts:555` takes the manifest value when the unit omits `source_paths`. An audit-provided list survives even when empty. The final test exercises both a README added after planning and a removed path still present in a planner row. It opens the emitted repair handoff's own declared read window after closing the create window, then runs the real Read hook on the newly added README. This confirms criterion 2. The existing manifest join for callers that omit the field and the separate `schema_facts` join retain their prior behavior. The audit's Unit Derivation and the batch handoff docs agree with this behavior. No `AREA.md` or index pointer changed. F1, F2, F3, F5 and F6 retain the repairs and evidence recorded above.

**Evidence**

- `check fixa-f4-red: 1 implementation/check-fixa-f4-red-1795491013045-4094711.log` shows the old join resurrecting the deleted `NOTES-GONE.md` and refusing the repair in preflight.
- `check fixa-f4-green2: 0 implementation/check-fixa-f4-green2-1795491761195-1729815.log` passed all eight cases after the final lookup and window-isolation changes. The intermediate run failed on test-local `env` scope, corrected on the reviewed head. The before-run's preflight failure occurs before the item lookup or window setup.
- `check fixa-proofs: 0 implementation/check-fixa-proofs-1795491791628-1787803.log` and `check fixa-neighbors: 0 implementation/check-fixa-neighbors-1795491806871-1829486.log` passed 334 cases on the final head across the planned suites and their neighbors. The new assertions run in the same isolated suite. Hook typechecking passed in `check fixa-typecheck: 0 implementation/check-fixa-typecheck-1795491804400-1819433.log`. The unchanged image-wiring inputs retain the green `repair-b-proofs` result.
- The configured cheap check is green for the final head in `implementation/check-cheap-1795491831957-1836450.log`. `git diff --check` passed. The worktree is clean. The implementation and review evidence show zero paid sessions. The live composer choice remains outside the proof as recorded in the design.

**Test-Change trailers**

- `59243c7e44`, `.claude/hooks/tests/composer-photo-reads.test.ts` cites criterion 2 and F4's stale planner row reproduction. The expanded input and assertions cover the lost README and the stale deleted path while preserving the previous repair-unit photo assertions.
- `208de08e6c`, same path, cites filesystem-dependent item order and the sibling window that could satisfy the Read check. Selecting by unit ID and opening only the repair window keep the same expected files and check the intended authority. The final proof ran after this change.

## check.repair after red merge (2026-11-24)

- Merge exit `red`, run `74582500-9f66-4b8f-abdf-c921912f3bec`
- Rejected top `208de08e6cbe3101b42d0401e92d904646e95c04`
- Base `6c71a5c918089a72cbb7843b95b78d6477efb35d` from the merge receipt's `patch_base`. The exit carries no separate refusal or base verdict.
- Recorded command `bun run framework:verify`. The full output is `implementation/check-verify-1795492319325-2305314.log`. Land's named `hooks:selftest -t` rerun in `implementation/check-verify-1795492323973-2305314.log` confirms the same single failure.

**F7 resolved.** The oversized template test drives the real `batch-lane fit` command. The leaf's `design-compose-batch` create reads now require the map, notes and source list per brief criterion 2 and D5. Its committed oversized fixture still declared `assignment_manifest_path: null`. The command failed preflight on `missing required key photo_map_path` before it could exercise the size limit. The failure comes from the leaf's read contract change. Slot B corrected the fixture in `29664536f51e52a0728879341c06fd47a31c5ed0`. The fixture now uses `photo_map_path: null`, `photo_notes_path: null` and `source_paths: []`. All 12,000 members and the test's refusal assertions are preserved.

- `check repair-b-family-fit-before: 1 implementation/check-repair-b-family-fit-before-1795492369325-3732469.log` reproduces preflight failure on the rejected head with `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts`. All 34 cases ran.
- `check repair-b-family-fit-after: 0 implementation/check-repair-b-family-fit-after-1795492387751-3792644.log` runs the same command with the corrected fixture. All 34 cases passed.
- `check repair-b-family-fit-break: 1 implementation/check-repair-b-family-fit-break-1795492405380-3878186.log` uses the corrected fixture with a temporary bypass of `batch-lane fit`'s per-batch refusal. The same 34 cases ran. The oversized case failed because `fit` returned 0. The product file was restored and the fixture is the only committed change.

No paid sessions.

`akrogon verify` returned green on `29664536f51e52a0728879341c06fd47a31c5ed0` under leaf receipt `a4c0c9c7-669e-4164-b0e8-7d2ef8d597b7`. The configured check is `check cheap: 0 implementation/check-cheap-1795492443870-3934315.log`. All required evidence for this repair is green.

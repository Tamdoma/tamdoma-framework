# Slot B review

Base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`  
Reviewed head `f2dd82946725586c4bd026abb9d507ca58a39f0b`  
Verdict `fix`

## Fixes

### F1. Unknown projection names can resolve to inherited object properties

`extract-template-family.ts` reads composition JSON directly and passes the bound string to `deriveBoundEntry`. The registry in `.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts:47` is a plain object, and the lookups in `derive.ts:492` and `derive.ts:1053` accept inherited properties. In a related-links composition, an unknown name equal to an inherited callable can pass the check-mode lookup and be called as a builder in write mode. An inherited value such as the object constructor returns the raw routes array as `items`. The existing extractor CLI fixture with `constructor` confirmed exit 0 in check and write mode and wrote four raw plan entries in `items` in write mode. The probe logged these outcomes without asserting success. Evidence `implementation/check-b-projection-name-cli-1795624848675-128145.log`. Criterion 3 and D4 require `PROJECTION_UNKNOWN` naming the page, section, and prop in both modes. Use lookup semantics that accept registered names only, and exercise both modes in the existing extractor refusal suite.

### F2. The build entry resolves a relative plan path from the Astro project

A site operator can run the website build entry from the site workspace where `page-plan.yaml` exists and pass it as `--page-plan page-plan.yaml`, with the Astro project in a child directory. `.claude/skills/dev-build-astro/scripts/build-entry.ts:202` forwards the relative path unchanged and line 203 starts derivation from the Astro project directory. The extractor therefore looks for a different file and halts before writing projected data. The criterion 4 fixture failed when invoked from its workspace with the file in its current directory and the other arguments kept absolute. It reported `HALT: INVALID_INPUT: --page-plan file not found: page-plan.yaml`. Evidence `implementation/check-b-workspace-plan-cli-1795624849189-456635.log`. This breaks the plan forwarding in criterion 4 and D3 for a valid path supplied to the CLI. Resolve the path from the build entry invocation directory before changing the child cwd, and exercise that boundary in the existing build-entry fixture.

## Verification

- `akrogon run-check --name b-planned-builder -- bun test ./.claude/hooks/tests/projection-builder.test.ts` passed all 6 tests for criteria 1 and 2. Log `implementation/check-b-planned-builder-1795624428126-109904.log`.
- `akrogon run-check --name b-planned-extraction -- bun test ./.claude/hooks/tests/projection-extraction.test.ts --timeout 60000` passed all 11 tests for criterion 3. Log `implementation/check-b-planned-extraction-1795624430110-109996.log`.
- `akrogon run-check --name b-planned-build-entry -- bun test ./.claude/hooks/tests/page-data-build-entry.test.ts` passed all 18 tests, including the real Astro build in criterion 4. Log `implementation/check-b-planned-build-entry-1795624444804-109893.log`.

I read back the three logs. All were run at the reviewed head using the exact commands in the criterion-to-proof map. The implementation report batches the first two test files and uses different timeout flags for the builder and build entry. Those invocations select the same cases, and the exact invocations above establish current results. No planned test or runner configuration is disabled or filtered by the diff. No paid or live operation was planned or run.

The leaf verify receipt `12c94a9b-699f-4a3a-9c49-6ffb76605cda` records setup and `cheap` at exit 0 on the reviewed head. I read back its logs. `git diff --check` passed.

## Test-Change trailers

- `2d98f6fb4c` names `.claude/hooks/tests/page-data-build-entry.test.ts` and cites the criterion 4 website build. The change adds that case and extends fixture helpers with an optional argument. Existing calls and assertions retain their behavior. The builder and extractor tests are new paths added before the planning freeze.
- `216e21646c` names `.claude/hooks/tests/projection-builder.test.ts` and cites the real module location and sibling test import convention. The planning import resolved beneath a nonexistent `.claude/.claude/`. The corrected import reaches `projections.ts` and leaves every assertion intact. The exact builder rerun confirms that the cases now execute.

## Documentation

The three CLI headers document the new flag. The skill and reference indexes and the page-data output contract still apply. The composition authoring contract and blueprint or subroutine calls passing the plan are assigned to the sister leaf by design correction 5. The diff contains no `AREA.md` changes. The builder copies the plan title and route verbatim while the derivation still reads heading and intro from the writer.

## 2026-11-25 check.repair

Both initial reviews cover `f2dd82946725586c4bd026abb9d507ca58a39f0b`, still the leaf HEAD. Slot A recorded no Fixes or operator actions. The planned tests passed on the defective head. The review probes establish the defects, and each needs a regression test alongside its product change. The worktree is clean.

### Handed to A

- F1 (criterion 3) needs a registry lookup fix and a red-first CLI regression in `projection-extraction.test.ts`. The current unknown-name case uses `county-cities`, which does not exercise inherited keys. Use the existing fixture to require `PROJECTION_UNKNOWN` naming page, section, and prop in both modes for the name confirmed by `implementation/check-b-projection-name-cli-1795624848675-128145.log`.
- F2 (criterion 4) needs a path-forwarding fix and a red-first website-lane regression in `page-data-build-entry.test.ts`. The current fixture uses an absolute plan path. Run from the fixture workspace with the Astro project below it, pass the relative plan path, and verify the emitted items. The failing invocation is recorded in `implementation/check-b-workspace-plan-cli-1795624849189-456635.log`.

The tracked main branch has advanced since review and changes the build-entry script and test for `h1-from-seo-plan`. Preserve those changes during A's refresh.

## 2026-11-25 check.review after repair round 1

Prior range `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3..f2dd82946725586c4bd026abb9d507ca58a39f0b`  
Reviewed range `9fc908d221a431b3377fb78eb37c9abf66d7e5f9..ff008d31181890460144ee0f0c569ae8edc12e91`  
Verdict `ready`

I ran `git range-diff` on those ranges. The changed replay commits (`1da4a9f43f`, `b5c1bae6fe`, `efa167b0eb`) preserve the upstream H1 tests, `--meta-mapping` forwarding and `planH1` derivation alongside the projection changes. The repair adds test commit `6d6f02e74d` before product commit `ff008d3118`. The revised CLI behavior fits the existing usage headers and page-data contract.

- F1 resolved. The own-key check prevents inherited names from reaching either builder call. The inherited-name cases failed in check and write mode before the fix, then passed on the repaired head, including the write-mode assertion that no file appears. Red evidence `implementation/check-fix-red-extraction-1795625267460-892696.log`.
- F2 resolved. The build entry resolves the plan in the invocation directory before spawning derivation in the Astro project. The relative-path case failed with the missing-plan diagnostic before the fix and now writes the projected items for both members. Red evidence `implementation/check-fix-red-build-entry-1795625274624-927418.log`. A separate probe reused the original absolute-path invocation on the repaired head and passed. Log `implementation/check-b-recheck-absolute-plan-1795625462278-1027016.log`.

The `Test-Change` trailers on `6d6f02e74d` cite the two review findings and their observed CLI behavior. The extractor adds refusals in both modes and leaves the existing cases in place. The build test changes the invocation to exercise the failing path while keeping the original output assertions. The two replayed planning trailers on `1da4a9f43f` and `f9802b145d` retain the original cited sources and apply after the rebase.

I reran the exact three planned proof commands on `ff008d3118` and read back the logs.

- Builder, 6 passed. `implementation/check-b-recheck-builder-1795625440901-1015365.log`.
- Extractor, 13 passed. `implementation/check-b-recheck-extraction-1795625443153-1015461.log`.
- Build entry, 23 passed, including the upstream H1 cases. `implementation/check-b-recheck-build-entry-1795625470405-1015352.log`.

Leaf verify receipt `5f337d21-7209-441b-b58c-dbb29d3d924d` records setup and `cheap` at exit 0 on `ff008d3118`. `git diff --check` passed.

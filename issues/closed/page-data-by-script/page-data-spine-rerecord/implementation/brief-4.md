# Brief 4 — U4: spine walks the derivation; stage-6 recording deleted; stage-10 inputs are derived page data (criteria 1, 7)

## 1. Goal

Make `composition-spine.test.ts` run the real `extract-template-family.ts` for stage 6 and its `--check` mode for stage 7, hold the derived page data as committed `recordings/stage-10/inputs/page-data/services/`, delete `recordings/stage-6/`, repoint every reader of the old stage-6 tree, move stage-11 bindings to `src/data/services/` (and `src/data/pages/` for the synthetic status page), and update `capture.ts` so a stage-10 re-record seeds committed inputs only. Plan D1-D5. **You do not run `capture.ts`** — the paid re-record is A's step after your commit lands.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts` — all green (its 4 criterion-1 cases read `stages.json`, `recordings/`, and the stage-10 inputs you write).
2. `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` — stages 2-9 green; stage-10 recording asserts and stage 11/12 will be partially red because the recorded `[...service].astro` still reads `_approved` (the re-record is A's next step). Everything not dependent on the stale stage-10 output must pass.
3. `bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts ./.claude/hooks/tests/extracted-entries-regressions.test.ts ./.claude/hooks/tests/conditional-consumer-ts-binding.test.ts ./.claude/hooks/tests/extract-template-family-spine.test.ts` — all green.
4. `recordings/stage-6/` is deleted; no `.claude/hooks/tests` reference to `stage-6` or `STAGE6` remains outside prose comments that describe the change.
5. `stages.json` stage 6 names `extract-template-family.ts`, stage 7 names its `--check` mode, stage 10 provenance names derived page data; no stage names `dev-extract-batch`.
6. `stage11-site/.page-bindings.json` data_file/sources read `src/data/services/<slug>.json`; the synthetic status page in the test uses `src/data/pages/thank-you.json`; no `_approved` string remains in `composition-spine.test.ts`, `stage11-site/`, or `capture.ts`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/composition-spine.test.ts` — the file you rewrite (stage-6 describe ~L1576-1645, stage-7 ~L1647-1667, stage-10 asserts ~L1669-1740, stage-11 builder ~L2010-2080, stage-12 `_approved` paths ~L2147, L2327-2347, plus another `check-extracted-entries` invocation near L2600).
- `.claude/hooks/tests/extract-template-family-spine.test.ts:36-108` — `migratedComposition()`, `mediaAndComponentFlags()`, `runExtraction()` helpers to reuse/copy, and the PAGES members shape.
- `.claude/hooks/tests/fixtures/composition-spine/extract-script/plumbing.json` — the derived TEMPLATE envelope goldens.
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — `stage10Inputs` (L107-116), `seedStage10Consumer`, `stage6()` (L275-353), `stage10()` (L359-445), header usage comment L16-20.
- `.claude/hooks/tests/recording-driver-inputs.test.ts` — `fakeRoot` stage-6 files must become committed stage-10 inputs.
- `.claude/hooks/tests/extracted-entries-regressions.test.ts` — all `STAGE6` reads repoint to a new committed fixture you create (below).
- `.claude/hooks/tests/conditional-consumer-ts-binding.test.ts` — reads stage-10 inputs; `PageData` shape becomes `{sections: {...}}`.
- `.claude/hooks/tests/page-data-guidance.test.ts` criterion-1 cases — the exact strings/paths asserted.
- `.claude/hooks/tests/fixtures/composition-spine/stage11-site/src/components/sections/` + the recorded `stage-10/output/site/src/pages/[...service].astro` — what the new recorded page will replace; scaffold components must render the derived props (items/stats/cta/images) the new page will pass.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` header — exact CLI.

## 4. Change list and needed interfaces

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/page-data-spine-rerecord-u4` at commit `bb12f13458`. Owned paths:

- `.claude/hooks/tests/composition-spine.test.ts` — stage-6 describe: build a tmp project, run `extract-template-family.ts` (copy the helper pattern from `extract-template-family-spine.test.ts`; members = `[{unit_id:'plumbing',route:'/services/plumbing'},{unit_id:'drain-cleaning',route:'/services/drain-cleaning'}]`), assert derived `{slug,route,pageType:'TEMPLATE',sections}` files exist for both slugs and byte-equal the committed `recordings/stage-10/inputs/page-data/services/<slug>.json`; keep the 'consumer-keyed' and 'conditional on plumbing only' assertions against `sections`. Stage-7: invoke the same script with `--check` (no `--out`, no media map needed if `--check` skips fold reads — verify from the script), expect exit 0 and no `PAGE_DATA_MISFIT`. Stage-10 asserts: keep dispatch/handoff/spec asserts; replace `data['id']` join asserts with model-independent ones — page imports `normalizePage` from `../utils/section-content`, imports data from `../data/services/`, names every consumer ID and renders sections through the scaffold components; `_approved` gone. Stage-11 builder: data dest `src/data/services/`; `plumbingDataPath` and the thank-you synthetic paths drop `_approved` (`src/data/pages/thank-you.json`). Second `check-extracted-entries` call site (~L2600): it feeds stage-6 output — either repoint to derived stage-10 inputs if the checker still has a job there, or delete the block if it duplicated stage-7 (judge by what it asserts; report which).
- `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/{plumbing,drain-cleaning}.json` — overwrite with the derived output (should equal `extract-script/*.json` byte-for-byte; if it doesn't, trust the derive script output you generate and note the diff).
- `git rm -r .claude/hooks/tests/fixtures/composition-spine/recordings/stage-6/`
- `.claude/hooks/tests/fixtures/composition-spine/stages.json` — provenance text per criterion 5.
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — `stage10Inputs` stops copying stage-6 output (page-data inputs are committed already); `stage6()` and its `--stage 6` branch, `seedStage10Consumer`'s stage-6 dependency and the header usage lines update; `stage10()` keeps reading committed inputs; handoff `objective` rewritten to describe `normalizePage` + `sections[consumerId]` typed props + `src/data/services/` import paths (word it as the assemble-batch contract, since the model reads it verbatim).
- `.claude/hooks/tests/recording-driver-inputs.test.ts` — `fakeRoot` writes committed `stage-10/inputs/page-data/services/*.json` instead of stage-6 output; expectations updated.
- `.claude/hooks/tests/extracted-entries-regressions.test.ts` — repoint `STAGE6` to a new committed fixture dir `fixtures/extracted-entries/` you create, carrying the legacy blocks-era `page-data/services/*.json`, `manifest.json`, `log.md` copied from the old `recordings/stage-6/` (this keeps the checker's regression corpus alive after stage-6 deletes). Header comments updated.
- `.claude/hooks/tests/conditional-consumer-ts-binding.test.ts` — `PageData` type reads `.sections`.
- `.claude/hooks/tests/fixtures/composition-spine/stage11-site/.page-bindings.json` — derived `src/data/services/` paths.
- `.claude/hooks/tests/fixtures/composition-spine/stage11-site/src/components/sections/*` — only if a component still reads `sectionParts`/blocks that derived props no longer carry: render the typed props (items/stats/cta fields/images) so stage-12's rendered-text coverage still sees every stored field. Keep exports and structure.

## 5. Do-not, reasons and exceptions

- Do not run `capture.ts` — it spawns a paid claude session; A runs it under the leaf's standing grant after your commit lands.
- Do not edit `page-data-guidance.test.ts`, `family-resolver.test.ts`, `phase-*.test.ts`, `image-slot-assignment.test.ts`, or any skill file under `.claude/skills/` — other surfaces own them; a red expectation there is a mismatch to A.
- Do not reintroduce `_approved` anywhere; the offer lane's own fixtures may keep it, your paths may not.
- Stage-10 output asserts must be model-independent (import paths, `normalizePage`, consumer IDs present) — the re-recorded page's exact markup is model output.
- Do not `git stash`; WIP-commit then `git reset --soft bb12f13458` and make one returned commit.
- Mismatch over scope change; a revised brief from A is the only exception.

## 6. Ordered steps

Advisory size: ~10 files, under 60 turns. `composition-spine.test.ts` stage 11 does a real Astro build — expect a slow run (minutes).

1. Run the derive script by hand into a tmp dir against the fixture family to learn its exact output and flags; write the results into `recordings/stage-10/inputs/page-data/services/`.
2. Rewrite the test file's stage 6/7/10/11/12 surfaces; delete stage-6; move `extracted-entries` fixtures; repoint the driver test.
3. Update `capture.ts`, `stages.json`, `.page-bindings.json`, scaffold components as needed.
4. Run section-7 commands; iterate.

## 7. Commands

`bun test --isolate ./.claude/hooks/tests/page-data-guidance.test.ts`
`bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts ./.claude/hooks/tests/extracted-entries-regressions.test.ts ./.claude/hooks/tests/conditional-consumer-ts-binding.test.ts ./.claude/hooks/tests/extract-template-family-spine.test.ts`
`bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` (partial: stages 2-9 + all non-stage-10-output asserts green; report exactly which stage-10/11/12 cases remain red pending re-record)

## 8. Done-when, evidence and report

Criteria 1, 3, 4, 5, 6 green; criterion 2's stage-10-dependent reds enumerated; one commit (existing-file changes to `composition-spine.test.ts` and any other test file need `Test-Change: <path> <reason>` trailers; deleted stage-6 recording needs no trailer unless `src/test-files.ts` matches it — check `git check-ignore`-style by looking at src/test-files.ts path rules if unsure).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

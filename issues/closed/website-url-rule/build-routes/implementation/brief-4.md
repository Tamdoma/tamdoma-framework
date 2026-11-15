# Brief 4: U4 stage-10 capture driver and fixture data (plan D9)

## 1. Goal
The composition-spine stage-10 capture asks dev-assemble-batch for the SERVICE family's root rest route file `src/pages/[...service].astro`, which emits each member at its writer-manifest route. The staged inputs carry those per-member routes (plan D9, criterion 4). A runs the paid capture afterwards. You do not run it.

## 2. Numbered acceptance criteria
1. `.claude/hooks/tests/fixtures/composition-spine/family/assembly/manifest.yaml`: unit `service-template` `path` is `src/pages/[...service].astro`.
2. `.claude/hooks/tests/fixtures/composition-spine/family/assembly/unit-specs/service-template.yaml`: the line `route: /services/<slug>/` is replaced by a top-level list:
   ```yaml
   members:
     - unit_id: plumbing
       route: /services/plumbing
     - unit_id: drain-cleaning
       route: /services/drain-cleaning
   ```
   The rest of the file stays (title, inputs).
3. `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` `stage10()` only:
   - `outPageRel` is `SPINE_TMP + '/site/src/pages/[...service].astro'`.
   - The objective's three import paths become `../data/_approved/services/<slug>.json`, `../layouts/BaseLayout.astro` and `../components/sections/`. Change "Assemble the SERVICE template route" to "Assemble the SERVICE family's root rest route file". Add one sentence: "Emit each member at its route from the spec's members list (the writer-manifest routes)."
   - The output copy target and the final console.log path are `path.join(recDir, 'output', 'site', 'src', 'pages', '[...service].astro')`.
   - After `seedStage10Consumer(ROOT, CONSUMER);` and before the handoff is written, delete the replay tests from the consumer: `fs.rmSync(path.join(CONSUMER, '.claude', 'hooks', 'tests', 'composition-spine.test.ts'), { force: true })` and the same for `build-routes.test.ts`. Add a one-line comment: the capture child must not read the test that judges it (lesson 2026-10-08).
   - Nothing else in `capture.ts` changes (stage 2, stage 6, `stage10Inputs`, `seedStage10Consumer`, launch pins).
4. `.claude/hooks/tests/recording-driver-inputs.test.ts` still passes unchanged. `bunx tsc --noEmit -p tsconfig.hooks-tests-fixtures.json` shows no new error in `capture.ts`, if that config covers it. Otherwise skip it and say so.

## 3. Read-first list
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` `stage10()` (about lines 330-410)
- `.claude/hooks/tests/fixtures/composition-spine/family/assembly/manifest.yaml`, `unit-specs/service-template.yaml`
- `.claude/hooks/tests/composition-spine.test.ts` stage 10 describe (around line 1583), which shows what the recording will be judged on. Do not edit it.
- `/home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owned paths: the three files in criteria 1-3. Prerequisite: U2 (page-assembly step 2 text) has landed on the lane, and your worktree starts from it. The shared resource, the paid capture consumer `.temp/proof-34b/consumer-action`, is used only by A, never by you.

## 5. Do-not, reasons and exceptions
- Never run `capture.ts`. It launches a paid model session under a 2-run operator grant that A tracks.
- Do not edit `recordings/`, any `*.test.ts`, `family/content/` or `stage11-site/`. Tests and recordings are locked, and `family/content` feeds the kept stage-2 and stage-6 recordings.
- Do not change the launch model, effort, skills or the other stages. The grant names that exact launch.
- Exception: a revised brief from A.
Reasons restated: paid grant owned by A, locked tests and recordings, kept upstream recordings, and the fixed launch identity. The only exception is a revised brief from A.

## 6. Ordered steps
1. Edit the two YAML fixtures (criteria 1-2).
2. Edit `capture.ts` `stage10()` (criterion 3).
3. Run section 7.
4. Commit with the message `test(composition-spine): stage-10 capture asks for the root rest route file with per-member routes (build-routes D9)`. Do not add a co-author line. All three files are test files under the akrogon path rule, so the message's final trailer block carries exactly these three lines:
   ```
   Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/assembly/manifest.yaml build-routes Q1/D9 route file per family: the assembly unit writes src/pages/[...service].astro
   Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/assembly/unit-specs/service-template.yaml build-routes D9: staged spec carries per-member writer-manifest routes instead of a /services/<slug>/ prefix
   Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts build-routes D9: stage-10 asks for the root rest route file, root-relative imports, and removes replay tests from the consumer (lesson 2026-10-08)
   ```
Advisory size: 3 files, under 12 turns.

## 7. Commands
- `bun install --frozen-lockfile --backend=copyfile` once in your worktree.
- `akrogon run-check --name u4-driver -- bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts`

## 8. Done-when, evidence and report
Done when criteria 1-4 hold and the commit exists. Return the commit ID and the `check u4-driver:` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

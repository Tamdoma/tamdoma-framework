# Leaf review B: framework-small-fixes

Disagreements only, read as the implementer. Evidence is from the live tree at b7b3010176. Paths are under `.claude/skills/` unless they start with another root.

## motion-frontmatter / motion-frontmatter-out

- V1, brief criterion 3, wrong fact. `embedded-style-offset` is not a row of `scripts/verify-fixtures.ts`. It is a case in `motion-vocabulary/fixtures/corpus.json` (the one with frontmatter before a `<style>` block), which `verify-fixtures.ts` runs. The offset table in `verify-fixtures.ts` has two rows, `frontmatter` and `script`. As written the criterion names the same case twice, once under a wrong home.
  Change to: "Template findings keep their location: the `embedded-style-offset` case in `motion-vocabulary/fixtures/corpus.json` (frontmatter before a `<style>` block) reports its findings at the same lines and columns as on the base, and the `script` row of the offset table in `scripts/verify-fixtures.ts` passes unchanged."
- V2, design "Leaf architecture", wrong path. `design-create-mockup` has no `scripts/run-mockup-coverage.js`. The script is `_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js`, called from `design-create-mockup/subroutines/finalize/variant-assembler.md`.
  Change to: "... and `motion-vocabulary/scripts/run-mockup-coverage.js` (called from `design-create-mockup/subroutines/finalize/variant-assembler.md`)".
- V3, brief criterion 2, wording. On the base, `---` directly followed by `---` does not match the frontmatter regex in `extractMarkupSourceRecords`, so no frontmatter record is made and the file already passes. The criterion is fine as an edge case, but it cannot be shown red.
  Change to: add "This case is not red on the base." so the check seat does not ask for a red run.

## label-body-pair / matcher-owns-label-pair

No disagreement. One fact for the plan, not a change: I searched the render fixtures for a `Label:` followed by closing markdown (`:** `, `:_ `, `` :` ``) and found none, so the normalized split has no known fixture to flip under criterion 3.

## workspace-target-line / activate-workspace-target-line

- V4, brief criterion 2 and design "Live run", cannot pass as written. `.spec/` is ignored (`.gitignore`, the `.spec/` line), so a leaf worktree has no `/.spec/orchestrator/state.md`. There is no "other workspace active" to start from, and `git checkout -- .spec` has nothing to restore.
  Change criterion 2 to: "One fork run of `Skill(admin-activate-workspace, "website")` in the leaf worktree, after the run seeds `/.spec/orchestrator/state.md` there with `workspace:` set to another existing package (for example `seo`), sets `workspace: website` in that file, and the fork's result reports no missing target. ..."
  Change design to: "The worktree has no `.spec/` (ignored). The run creates it and deletes it afterwards."
- V5, design "Open for the plan", unproven base. Nobody has shown that activation completes inside the framework repo itself. The skill has only Read, Write, Glob and Grep, and step 4 writes under `/.spec/workspaces/website/`, which the spec-path hook admits only for the active workspace. If the hooks refuse the writes in this repo, criterion 2 fails for a reason outside the leaf.
  Change to: add to "Open for the plan": "First run the unchanged skill with `website/local-business-website` (the form the report says works) in the seeded worktree. If that does not activate, the proof moves to a scratch consumer project built from the leaf's tree, and the plan says so."

## factory-update-streams / harness-owns-empty-stdout

- V6, brief criterion 1, cannot pass within the stated surface. `spawnRunner` in `test/fixture-harness.ts` is not exported, and the exported `runRunner` and `runRunnerWithGenesis` pass fixed script paths. A stub runner cannot go through `spawnRunner` from `fixture-harness-proof.test.ts` today.
  Change to: add to the design's owned surfaces: "`spawnRunner` is exported so the proof test can pass a stub script."
- V7, brief criterion 3, scope too wide. "No fixture under `admin-factory-update/test/` keeps its own empty-stdout-on-failure check" also covers runs that never pass through `spawnRunner`. `install-scripts.fixtures.ts` and `root-meta.fixtures.ts` have their own `spawnSync` helpers, and `replay-consumer.ts` uses `spawnUpdater`. Deleting a check on those runs would remove coverage the harness does not replace.
  Change to: "No fixture keeps its own empty-stdout check on a non-zero run made through `runRunner` or `runRunnerWithGenesis`, and ..."
- V8, design "Leaf architecture", wrong fact. `root-meta.fixtures.ts` (named from C) holds no such check. Its only stdout comparison is an exact match on an exit-0 run of the print script through its own `runPrint`. The copies I find are nine, all on `runRunner` or `runRunnerWithGenesis` runs: `consumer-path` one, `install` one, `install-scripts` one, `root-check` one, `release-runner` five (my map said four).
  Change to: drop "C named `root-meta`" and write "`release-runner` five times". Keep "the plan confirms the set".

## git-failure-reason / git-failure-names-cause

- V9, brief "What" and design "Owned surfaces", contradicts Taken and the code. Taken says "one expression per function". The brief says "through one shared expression". The two functions fail differently: `gitTry` catches a thrown error from `execFileSync`, while `gitStdoutToFile` reads `res.error` from `spawnSync`, which does not throw. One shared expression needs a new helper, which adds lines.
  Change the brief to: "`gitTry` falls back to the thrown error's message and `gitStdoutToFile` to `res.error`'s message when git wrote nothing to stderr, one expression in each function".
  Change the design's "Proof boundary" to: "... `gitStdoutToFile` gets the same fallback at its own failure site, so the reviewing seat reads that line."
- V10, design "Proof boundary", wrong fact. Criterion 1 does not surface the first git call. `ensureRemote` in `run-factory-update.ts` treats a failed `config --get` as "remote absent" and goes on to `remote add`, so the line the fixture sees is "Failed to add tamdomasource: ..." from the second call. The criterion still passes because it says "the failing step" without naming one.
  Change to: "criterion 1 reaches `gitTry` through `ensureRemote`'s `remote add` call".
- V11, brief "What", scope note. `gitStdoutToFile` on a non-zero exit with empty stderr has no error object, so its reason stays empty in that one case. `gitTry` does not have this gap, because `execFileSync` throws with a message on any non-zero exit. No report shows the case.
  Change to: add to the design's exclusions: "a `gitStdoutToFile` call that exits non-zero with no stderr and no spawn error keeps an empty reason".

## maps-one-tab / maps-reads-one-tab

No disagreement. The design already states the one unproven point (proof p1 is headless; the headed launch tab was not observed).

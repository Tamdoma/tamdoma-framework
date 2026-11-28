# Leaf Review, Slot C: framework-small-fixes

Disagreement-only review of the six drafted leaf contracts under `scratchpad/drafts/` against `origin/main` (`b7b3010176`) and `forks/*.md`.

---

## 1. `motion-frontmatter/motion-frontmatter-out` (`#889`)

1. **Done-criterion 1 cannot fail on the base as written (false-green repro):**
   - **Evidence:** In `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`analyze`), `extractJsEvidence(records)` (the only path that calls `parseJsRecord` and throws `MOTION_JS_PARSE_ERROR`) is skipped whenever `candidates.length === 0` (`if (candidates.length === 0) return [];`). A fixture whose template contains only an executable `<script>` with no `[data-animate]` persistent-hide CSS rule never parses JS and passes on the base instead of failing with `MOTION_JS_PARSE_ERROR`.
   - **Exact text change (`brief.md` `## Done-criteria` #1):** Replace `followed by a template with one real executable <script> and no motion defect` with `followed by a template with a driven [data-animate] reveal (hide rule, terminal rule, and one real executable <script> driver) and no motion defect`. (Criterion 2 then inherits the same driven reveal so the template `<script>` is actually parsed after empty frontmatter.)

2. **Wrong code fact in Done-criterion 3 (`embedded-style-offset` location):**
   - **Evidence:** `embedded-style-offset` is a case in `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json`, not a row of `scripts/verify-fixtures.ts`. The offset table (`offsetFixture`) in `scripts/verify-fixtures.ts` holds only `frontmatter` (deleted by this leaf) and `script` (surviving). As written, Criterion 3 names the same corpus case twice under a wrong path and omits the surviving `script` offset row.
   - **Exact text change (`brief.md` `## Done-criteria` #3):** Replace `and the embedded-style-offset row of scripts/verify-fixtures.ts passes unchanged.` with `(`embedded-style-offset` in `fixtures/corpus.json`), and the surviving `script` row of the offset table in `scripts/verify-fixtures.ts` passes unchanged.`

---

## 2. `label-body-pair/matcher-owns-label-pair` (`#912`)

No disagreement.

---

## 3. `workspace-target-line/activate-workspace-target-line` (`#927`)

1. **Wrong worktree-cleanup fact in `design.md` (`## Leaf architecture`) and `readiness.yaml` (`grants[0].effects`):**
   - **Evidence:** `.spec/` is gitignored and untracked (`.gitignore` lists `.spec/`; `git ls-files .spec` is empty), so `git checkout -- .spec` fails with a pathspec error. Additionally, `.claude/workspaces/website/manifest.yaml` sets `scope: named` and `default_artifact_root: website/`, so `.claude/skills/admin-activate-workspace/SKILL.md` (`## Process` step 5) also creates an untracked `website/` folder in the worktree alongside `.spec/`.
   - **Exact text change:**
     - `design.md` `## Leaf architecture`: replace `(git checkout -- .spec/scratch copy)` with `(remove the untracked .spec/ and website/ directories created by the run; .spec/ is gitignored and website/ is created because .claude/workspaces/website/manifest.yaml has scope: named)`.
     - `readiness.yaml` `grants[0].effects`: replace `local writes in the leaf worktree's .spec reverted after` with `local untracked writes in the leaf worktree's .spec/ and website/ removed after`.

---

## 4. `factory-update-streams/harness-owns-empty-stdout` (`#933`)

1. **Done-criterion 3 and `design.md` (`## Leaf architecture`) over-delete a non-duplicated check (`root-meta.fixtures.ts`), and miscount `release-runner.fixtures.ts`:**
   - **Evidence:** In `.claude/skills/admin-factory-update/test/root-meta.fixtures.ts`, the `run.stdout.length !== 0` check asserts on `runPrint(pair.consumerDir)`, which spawns `print-framework-block.ts` directly — never `spawnRunner` / `runRunner`. Deleting it removes the only empty-stdout check on `print-framework-block.ts` and contradicts the leaf's `Interpretation` ("Duplicate checks are deleted only because the harness check still catches the same bug for every caller"). Separately, `.claude/skills/admin-factory-update/test/release-runner.fixtures.ts` has five `stdout !== ""` checks (exit-7 stub, delegated stop, delegated refusal, older-ref stop, older-ref refusal), not four.
   - **Exact text change:**
     - `brief.md` `## Done-criteria` #3: replace `No fixture under admin-factory-update/test/ keeps its own empty-stdout-on-failure check` with `No fixture under admin-factory-update/test/ keeps its own empty-stdout-on-failure check on a runRunner/runRunnerWithGenesis call`.
     - `design.md` `## Leaf architecture`: remove `C named root-meta;` from `Owned surfaces`, change `release-runner four times` to `release-runner five times`, and add `root-meta.fixtures.ts` (`runPrint` spawns `print-framework-block.ts`, not `spawnRunner`) to `Exclusions`.

2. **Minor visibility note for Done-criterion 1 (`spawnRunner` is currently unexported):**
   - **Evidence:** In `.claude/skills/admin-factory-update/test/fixture-harness.ts`, `spawnRunner` is a private `const` (only `runRunner` and `runRunnerWithGenesis`, which hardcode `RUNNER_PATH` / `GENESIS_RUNNER_PATH`, are exported). For `fixture-harness-proof.test.ts` to run a synthetic failing stub through `spawnRunner`, `fixture-harness.ts` must export `spawnRunner`.
   - **Exact text change (`design.md` `## Leaf architecture` `Owned surfaces`):** Change `admin-factory-update/test/fixture-harness.ts (spawnRunner)` to `admin-factory-update/test/fixture-harness.ts (export spawnRunner and add the check)`.

---

## 5. `git-failure-reason/git-failure-names-cause` (`#940`)

1. **Wrong caller count in `design.md` (`## Leaf architecture`):**
   - **Evidence:** `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` has 24 `gitTry(` call sites, not "roughly 40".
   - **Exact text change (`design.md` `## Leaf architecture`):** Replace `the roughly 40 gitTry callers` with `the 24 gitTry callers`.

2. **Inaccurate wording ("thrown error") for `gitStdoutToFile` in `brief.md` (`## What`):**
   - **Evidence:** In `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `gitTry` calls `execFileSync` (throws on spawn error) whereas `gitStdoutToFile` calls `spawnSync` (returns `res.error` without throwing).
   - **Exact text change (`brief.md` `## What`):** Replace `the thrown error's message` with `the error's message (caught from execFileSync in gitTry, res.error from spawnSync in gitStdoutToFile)`.

---

## 6. `maps-one-tab/maps-reads-one-tab` (`#934`)

No disagreement.

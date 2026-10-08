# Brief 4: Repoint parallel-mandate suite off design-create-components (plan D5/D6, W4)

## 1. Goal

`.claude/hooks/tests/parallel-execution-mandate.test.ts` no longer treats `design-create-components` as a `unit_execution` skill; mandate coverage moves to `write-content` which still carries `unit_execution.allowed_prep: [prep/extract-unit-specs, prep/init-manifest]` and `subroutine_path: write-batch`. Plan decisions D5, D6. Runs only after the lane commit that removes `unit_execution` from `design-create-components/SKILL.md` (dependency: W1 commit).

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts` passes in your worktree (note the `./` prefix — bare path is a name filter that runs zero tests).
2. `UNIT_EXECUTION_SKILLS` no longer lists `design-create-components` (6 skills); `WEBSITE_UNIT_EXECUTION_PHASE_NAMES` and the `landing-pages/advertising-landing-page` entry in `BLUEPRINT_PHASE_NAMES` no longer list `design-components`.
3. Catalog expectation literals match the discovered catalog — derive them at edit time by running the real `discoverUnitExecutionCatalog()` logic (a `bun -e` probe importing `readSkillFrontmatter`, or a temporary console print — never hardcode a guess). Skills: 6; entries and partition split recomputed.
4. Every test that exercised `design-create-components` as a parallelizable/unit-execution skill either repoints to `write-content` (prep-allowed, batch-refusal, work-items, override, mixed-dispatch cases) or — where the case's purpose was design-skill-specific — gains a post-retire assertion: `design-create-components` with `phases/whole-skill-default` and truthy `work.items` now returns `allowed: true` (non-parallelizable path, `validateNonParallelizableSkill` → allowed when `fm.unit_execution` is undefined). Document that consequence in the test name/comment.
5. `designHandoff`, `makeInvocation`, `runParallelRule` helpers may keep the design skill name for the *rule-level* no-evidence cases ((a),(c),(d),(f),(i)) since those pass `work`-less or override handoffs — but verify each still passes; if the now-non-parallelizable skill changes a verdict, repoint the handoff to `write-content`.
6. `batch/shape-extraction-batch` refusal cases repoint to `write-content` (`batch/*` is never an admitted partition — it should still refuse under `unit_execution.batching`).

## 3. Read-first list

- `.claude/hooks/tests/parallel-execution-mandate.test.ts` (whole file; helpers :155-185, catalog test :488-end)
- `.claude/hooks/validation/validate-parallel-execution.ts` (`validateNonParallelizableSkill` :453-470, `validateUnitExecutionEntries` :384-442, `isAllowedPrepSubroutine` :352-365)
- `.claude/skills/write-content/SKILL.md` frontmatter (`unit_execution` :169-178, `routes:` :199-)
- `.claude/skills/design-create-components/SKILL.md` — post-W1 state in your worktree (no `unit_execution`, no `parallelizable`)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/shape-batch-retire-u4`):

- `.claude/hooks/tests/parallel-execution-mandate.test.ts` — only file.

Helpers to repoint: `validateDesign`/`validateDesignWithoutUnitEvidence` → rename or reparameterize to `write-content` (`./.claude/skills/write-content/SKILL.md`); `designHandoff` → `write-content` handoff with matching `blueprint`/`phase` (use `local-business-website` / `content-writing-prep`, real values from that blueprint). Notice-meta expected object (test c) updates its `skill`/`phase` strings accordingly.

## 5. Do-not, reasons and exceptions

- Do not edit `validate-parallel-execution.ts`, other test files, blueprints, or skills — scope is one test file; the validator itself is unchanged.
- Do not weaken assertions to make the suite pass — delete only assertions whose guarded path is gone (design-skill batch surface) and repoint the rest; every deletion needs its reason in a comment.
- Do not add new coverage for hypothetical cases — repoint existing cases.
- If repointing to `write-content` breaks a case because `write-content` frontmatter differs in a way the brief didn't anticipate (e.g. `parallel_recommend_min_items` gates), return a mismatch with the observed frontmatter — exception: a revised brief from A.

Reasons and exceptions restated: one file, repoint or delete-with-reason, surprises return as mismatch.

## 6. Ordered steps

1. Run `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts` to capture the post-W1 failures — the red list is your change list (paste it).
2. Repoint helpers and constants (criteria 2-3, 5-6).
3. Rerun the file green; paste output (criterion 1).
4. Commit: `test: repoint parallel-mandate suite to write-content` with final trailer:
   `Test-Change: .claude/hooks/tests/parallel-execution-mandate.test.ts design-create-components retired its unit_execution path; cases repointed to write-content, stale allowed_prep/catalog assertions removed`

Advisory size: 1 file, under 25 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7`, plus your test file's `bun test ./...` run. `contracts:verify` failures naming files you don't own (blueprints, another test) are cross-worker dependencies — report, don't repair.

## 8. Done-when, evidence and report

Done when the file is green, constants reflect the live catalog, and the commit sits on your detached HEAD with the trailer. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>

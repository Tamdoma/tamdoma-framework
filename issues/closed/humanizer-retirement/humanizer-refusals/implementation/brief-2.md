# Brief 2: validator library keeps only its text-reading parts (U2)

## 1. Goal

`.claude/skills/_shared/libraries/humanizer-validator/` keeps only the four files `test-verify` imports, plus a rewritten `SKILL.md` and `INDEX.md`. Every script, test and package entry naming a deleted file goes. Plan decisions D3, D4, D5 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/humanizer-retirement/humanizer-refusals/plan.md`).

## 2. Numbered acceptance criteria

1. `test-verify`'s `render-ready-core.ts`, `proper-noun-core.ts` and `check-writing-pages.ts` still run on the kept parts. Proof: `bun run test:proper-noun-consistency` and `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts` pass.
2. The library holds exactly `INDEX.md`, `SKILL.md`, `scripts/lib/markdown-body.ts`, `scripts/lib/paragraph-splitter.ts`, `scripts/lib/skip-marker.ts`, `scripts/lib/types.ts`. No `package.json` script, test, hook or skill text names a deleted validator file. Proof: in `.claude/hooks/tests/humanizer-retirement.test.ts`, the "validator library holds only its kept text-reading parts" case passes. The "no package script ... names a deleted validator file" case will pass only after unit U1 (changelog) also lands; in your worktree it may still list only `.claude/skills/cast-draft-changelog/...` files. Any other offender is yours.
3. `bun test --isolate ./.claude/hooks/tests/scratch-writer-isolation.test.ts` passes and `bun run hooks:verify-libraries` passes.

## 3. Read-first list

- The library folder, all files.
- Importers: `.claude/skills/test-verify/scripts/render-ready-core.ts`, `proper-noun-core.ts`, `check-writing-pages.ts`.
- `package.json` lines 145, 172, 185 (`framework:verify:rest-b`), 227 (`framework:verify:rest-d`).
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` lines ~100-120.
- `.claude/hooks/tests/scan-context-loading.ts` (regenerates `.claude/hooks/tests/context-loading-coverage.md`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Delete: `scripts/run-validator.ts`, `scripts/collect-all.test.ts`, `scripts/verify-validator-fixtures.ts`, `scripts/verify-rule-consistency.ts`, `scripts/lib/rule-runner.ts`, `scripts/lib/validator-core.ts`, `scripts/lib/rule-loader.ts`, `scripts/lib/report-emitter.ts`, the whole `kit/` folder (nine rule YAML files and fixtures).
- Keep byte-unchanged: `scripts/lib/{markdown-body,paragraph-splitter,skip-marker,types}.ts` (including the unused rule types in `types.ts`).
- `SKILL.md`: keep the frontmatter keys and values except `description`; rewrite description and body to say this is a shared text-reading library: `markdown-body.ts` extracts the body between YAML frontmatter and `<!-- METADATA -->`, `paragraph-splitter.ts` splits paragraphs and sentences and honors `<!-- pv-skip: <reason> -->` markers via `skip-marker.ts`, `types.ts` holds shared types and `ValidatorHalt`; consumers are the `test-verify` scripts. No runner, no exit codes, no rule table, no mention of the deleted files.
- `INDEX.md`: a short table of the four kept files and what each provides.
- `package.json`: remove the `validators:verify-fixtures` and `validators:rule-consistency` scripts, and remove those two names from the `framework:verify:rest-b` and `framework:verify:rest-d` lists. Touch nothing else.
- `.claude/hooks/tests/scratch-writer-isolation.test.ts`: remove the two cases named `humanizer-validator/scripts/run-validator.ts --stdin` and `cast-draft-changelog/scripts/humanizer-wrapper.ts` (both target deleted files). This is the one test edit this brief authorizes.
- Run `bun .claude/hooks/tests/scan-context-loading.ts`; commit `context-loading-coverage.md` only if it changed.
- Owned paths: the library folder, `package.json`, `.claude/hooks/tests/scratch-writer-isolation.test.ts`, `.claude/hooks/tests/context-loading-coverage.md`. No shared test resource. No prerequisite.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/skills/cast-draft-changelog/**`. Reason: owned by U1, which deletes `humanizer-wrapper.ts` in parallel.
- Do not edit the kept four `.ts` files. Reason: D3 keeps them byte-unchanged so test-verify is unaffected.
- Do not edit any test other than the two case removals in `scratch-writer-isolation.test.ts`. Reason: tests are locked after planning; that edit is authorized here because both cases target deleted files.
- Do not touch `.claude/skills/_shared/libraries/humanizer-contract/` or the backlink audit skill. Reason: owned by U3.
- Exception to all of these: a revised brief from A. Otherwise return a mismatch with evidence.

## 6. Ordered steps

1. Delete the files and folder listed (criterion 2).
2. Run the test-verify proofs (criterion 1).
3. Rewrite `SKILL.md`, `INDEX.md` (criterion 2).
4. Edit `package.json` and `scratch-writer-isolation.test.ts`; run the scratch-writer test (criteria 2, 3).
5. Regenerate the coverage file; run `hooks:verify-libraries` (criterion 3).
6. Run the retirement test (criterion 2).
7. Commit once. The commit message ends with this trailer block (no `Co-Authored-By`):
   `Test-Change: .claude/hooks/tests/scratch-writer-isolation.test.ts removes the run-validator.ts --stdin and humanizer-wrapper.ts cases because both scripts are deleted by named-removals 2a; no other expectation changed`

Advisory size: about 6 edited files plus deletions, under 28 turns.

## 7. Commands

Install first in the worktree: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u2-proper-noun -- bun run test:proper-noun-consistency`
- `akrogon run-check --name u2-unit -- bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts ./.claude/hooks/tests/scratch-writer-isolation.test.ts`
- `akrogon run-check --name u2-libraries -- bun run hooks:verify-libraries`
- `akrogon run-check --name u2-retirement -- bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts` (judge only the two validator cases as described)

## 8. Done-when, evidence and report

All criteria shown with the `check <label>: <exit> <path>` lines cited. One commit with the trailer above.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

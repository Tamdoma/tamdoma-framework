# Brief 1: changelog stops calling the humanizer (U1)

## 1. Goal

The client changelog skill (`cast-draft-changelog`) no longer runs the humanizer validator anywhere. Plan decisions D1, D2 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/humanizer-retirement/humanizer-refusals/plan.md`).

## 2. Numbered acceptance criteria

1. A sourced changelog draft holding `As an AI language model` or one em dash with `enhanced` passes the dry run and write paths. Unsourced claims still halt `UNSOURCED_CLAIM`, bad links still halt `MALFORMED_LINK` / `NON_CANONICAL_LINK`. Proof: the planned cases in `test/run-fixtures.ts` (already committed by A, do not edit) pass under `bun run test:cast-draft-changelog`.
2. No file under `.claude/skills/cast-draft-changelog/` contains the text `humanizer` (any case), `HUMANIZER_BLOCKED` or `HUMANIZER_CONFIG_HALT`. Proof: the "changelog humanizer step" test in `.claude/hooks/tests/humanizer-retirement.test.ts` passes. The other cases in that file belong to other units and stay red in your worktree; that is expected.

## 3. Read-first list

- `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`, `scripts/humanizer-wrapper.ts`, `scripts/lib/halt-codes.ts`, `scripts/run-changelog.ts`, `scripts/atomic-write.ts`
- `.claude/skills/cast-draft-changelog/SKILL.md` (line 4 description, line 50 table row, lines 95-120 steps and checklist), `subroutines/validation/post-render.md`, `kit/quickref.md` (line 63), `subroutines/phases/*.md` (check for humanizer mentions)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `scripts/run-dry-run.ts`: remove `import { runHumanizer } ...` and the `runHumanizer(changelog.bodyMarkdown);` call. Nothing else changes.
- `scripts/humanizer-wrapper.ts`: delete the file.
- `scripts/lib/halt-codes.ts`: remove `humanizerBlocked` and `humanizerConfigHalt` (fix the trailing comma on the new last entry).
- `SKILL.md`: description drops "runs deterministic humanizer validation"; the `validation/post-render` row purpose becomes claim sourcing and link structure only; the step "Run `scripts/humanizer-wrapper.ts` ..." is removed and the following steps renumbered, keeping the step-7 text "composes steps 1-6" correct (adjust to the new count); the checklist line "Humanizer validator is invoked ..." is removed.
- `subroutines/validation/post-render.md`: remove step 4 (the validator envelope and humanizer CLI), renumber, and drop `scripts/humanizer-wrapper.ts` from the script owners line.
- `kit/quickref.md`: remove the Humanizer table row.
- Any other humanizer mention under the skill folder is removed the same way.
- Owned paths: `.claude/skills/cast-draft-changelog/**` except `test/run-fixtures.ts`. No shared test resource. No prerequisite.

## 5. Do-not, reasons and exceptions

- Do not add any replacement instruction (no "check the wording", no "avoid AI phrases"). Reason: the operator's binding decision forbids the refusal coming back as an instruction.
- Do not touch preflight, reconciliation, claim sourcing, link checks or atomic write. Reason: those are the kept checks the criteria prove.
- Do not edit any test file, including `test/run-fixtures.ts` and `.claude/hooks/tests/scratch-writer-isolation.test.ts` (the latter names `humanizer-wrapper.ts` and is owned by another unit). Reason: tests are locked after planning. A wrong or red planned test is a mismatch you return with evidence.
- Do not touch `.claude/skills/_shared/libraries/humanizer-validator/` or `package.json`. Reason: owned by another unit.
- Exception to all of these: a revised brief from A. Otherwise return a mismatch with evidence.

## 6. Ordered steps

1. Edit `run-dry-run.ts`, delete the wrapper, edit `halt-codes.ts` (criterion 1).
2. Run `bun run test:cast-draft-changelog` through run-check; it must be all PASS (criterion 1).
3. Edit `SKILL.md`, `post-render.md`, `quickref.md`, then grep `-ri humanizer .claude/skills/cast-draft-changelog` until empty (criterion 2).
4. Run the retirement test and confirm the "changelog humanizer step" case passes (criterion 2).
5. Commit once.

Advisory size: about 6 files and under 24 turns.

## 7. Commands

Install first in the worktree: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u1-changelog -- bun run test:cast-draft-changelog`
- `akrogon run-check --name u1-retirement -- bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts` (only the "changelog humanizer step" case must pass)

## 8. Done-when, evidence and report

Both criteria shown by the commands above, with the `check <label>: <exit> <path>` lines cited. One commit with a message like `fix(cast-draft-changelog): stop running the humanizer validator`. No `Co-Authored-By` line. No test file changes, so no `Test-Change` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

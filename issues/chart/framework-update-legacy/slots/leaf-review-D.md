# Leaf review D: registry-scan-noise / scan-kind-warning

Slot D, 2026-11-21. Read as the implementer. Checked against main ea587806d7. Disagreements only.

## V1. Criterion 3 names a flag the registry does not have
- Evidence: `.claude/hooks/infrastructure/skill-registry.ts`, the `require.main === module` block. It accepts `manifest <name>` and the positional `selftest` (`args[0] === 'selftest'`). `.claude/workflow/orchestrator/invoke-contract.md` documents `bun .claude/hooks/infrastructure/skill-registry.ts selftest`. `--self-test` falls through to the default branch, which prints the skill list and never prints `argument_kind_coverage`.
- Consequence: criterion 3 as written cannot pass, and the seat has to guess the intended call.
- Fix: say `skill-registry.ts selftest` in brief criterion 3. The same wording sits in forks/registry-warning.md O1 and in slots/map-merged.md Fork 2. The error started in my map (slots/map-D.md R4).
- Side fact, no change needed: nothing in `package.json` or the hooks scripts runs `selftest`. "On request" in the brief is accurate.

## V2. Criterion 2 is half covered already, and the design's file list omits that file
- Evidence: `.claude/hooks/tests/skill-invocation-guard.test.ts`, test "Skill with invalid argument-kind blocks with argument-kind-invalid". It writes a SKILL.md with `argument-kind: bogus` into a `createTempProjectRoot` tree and asserts the `argument-kind-invalid` block through `runEnforcement`. The check sees a membership break too, because `isFrameworkSkill` in `enforcement/normalize.ts` is a registry lookup.
- Missing there: the case criterion 2 names, a SKILL.md with no `argument-kind` key.
- Consequence: the design lists `skill-registry.test.ts`, `pretool-skill.test.ts` and `handoff-resolver.test.ts` as homes for the tests. A seat following it writes a second refusal test beside the existing one.
- Fix: name `skill-invocation-guard.test.ts` in the design's owned surface as the home for criterion 2, adding the missing-key case.

## V3. Criterion 1's tree wording makes the seat guess
- Wording: "a skills tree holding one valid skill, one SKILL.md with no `argument-kind` and one with an invalid value". Read literally that is a three-folder tree.
- Evidence: an allowed dispatch through `pretool/pretool-skill.ts` and a `handoff-resolver.ts draft` both need a real skill plus the schemas and workflow files. `skill-invocation-guard.test.ts` copies the `skills`, `schemas`, `workflow`, `workspaces` and `extensions` subtrees into its temp root for this reason. The resolver's draft tests draft the real `write-content`.
- Consequence: with a three-folder tree the dispatch may not be allowed and the draft may exit before it builds the registry. "Prints none" then passes for the wrong reason.
- Fix: say "a copy of the repo's skills tree plus two added folders". The design's "Open for the plan" item can also be closed: the root override exists, `createTempProjectRoot` in `.claude/hooks/tests/harness/temp-project-root.ts` sets `CLAUDE_PROJECT_DIR`.

## Everything else
None. Checked and correct:
- The emit line and null registration in `skillInfoFromFrontmatter`.
- The `handoff-schema.ts` refusal.
- The `skill.schema.yaml` required field read by `validate-yaml-frontmatter.ts`.
- No other mention of `registry-argument-kind-invalid` outside `issues/`, in any file type, recordings included.
- The exclusions.
- The #783 completion wording.

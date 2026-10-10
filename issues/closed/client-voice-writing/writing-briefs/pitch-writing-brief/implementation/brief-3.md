# Brief 3: PCC-PITCH-002 resolver test (U3)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/pitch-writing-brief-u3
Base for changed tests: AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2

## 1. Goal

Prove that the pitch blueprint's `outline` and `pitch-copy` handoffs carry `business_data_path` and that a handoff without it fails at dispatch. This is the PCC-PITCH-002 half of done-criterion 2 (plan D2). Units U1 and U2 already landed in this worktree's HEAD and made `business_data_path` a required input of `write-draft-pitch-copy` and `dev-create-pitch`.

## 2. Acceptance criteria

1. A new test in `.claude/hooks/tests/handoff-resolver.test.ts`, next to the existing pitch tests (around line 1466, `CLI carries pitch blueprint phase inputs into deploy handoff`).
   - For blueprint state `pitch/client-pitch-presentation` at phase `pitch-copy` (skill `write-draft-pitch-copy`), the resolver CLI `draft` returns a draft handoff with `inputs.business_data_path` equal to the shared-business canonical path, with the source reported as `shared_business`.
   - The same holds at phase `outline` (skill `dev-create-pitch`, route `outline`).
   - Use one parameterized test or two small tests, whichever is shorter. The test must create the shared business dir in the test spec root, the way the existing `complete synthetic handoff isolates verified_inputs hook parity` test does with `fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true })`.
2. The same test, or one next to it, calls `validateHandoffSchema` on a pitch-copy handoff with `business_data_path` deleted. The errors include `Missing required input: business_data_path`. With the key present, that error is absent.
3. Fail-first: temporarily remove `business_data_path` from `write-draft-pitch-copy/SKILL.md` `inputs.required`, show the new test red, restore it, show it green. Paste both outputs. Do not commit the temporary change.
4. No existing assertion in the file changes.

## 3. Read first

- /home/ivan/.claude/skills/implement-issue/ponytail.md
- `.claude/hooks/tests/handoff-resolver.test.ts` lines 1-120 (setup helpers: `setBlueprintState`, `rootSpecPath`, `childEnvironment`, `sourceRoot`, `TEST_DIR`) and 1290-1330 and 1466-1520 (patterns to copy)
- `.claude/hooks/infrastructure/handoff-resolver.ts:880-910` (canonical and shared_business fill)
- `.claude/workflow/skill-dependencies.yaml:43-49`
- `.claude/hooks/validation/validate-handoff-schema.ts:900-910` (missing required input text)

## 4. Change list and interfaces

- `.claude/hooks/tests/handoff-resolver.test.ts`: append tests only.
- The resolver CLI is `bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill> --mode blueprint --blueprint client-pitch-presentation --phase <phase>`, with the report JSON on stdout (`draft_handoff`, `resolved_fields`, `missing_fields`).
- Owned path: that test file. Prerequisites: U1 and U2, both landed. Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not edit skills, the resolver, the validator or blueprints. This unit is test only. The exception: if the resolver does not fill the key, return a mismatch with the CLI output. Do not patch around it.
- Do not change existing assertions, because none is contradicted by a cited source. There is no exception.
- Commit without a co-author line.

Restated: test-only edits, no changes to existing expectations, and a resolver gap goes back as a mismatch.

## 6. Ordered steps

1. Read section 3.
2. Write the tests (criteria 1-2) and run them: `bun test --isolate .claude/hooks/tests/handoff-resolver.test.ts -t "pitch"`.
3. Fail-first (criterion 3).
4. Run the changed-test command.
5. Commit with the trailer:
   `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts added pitch outline and pitch-copy business_data_path resolution and missing-input cases; no existing expectation changed`

Advisory size: 1 file, under 10 turns.

## 7. Commands

First run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` in the worktree. Then:

`AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

Criteria 1-4 hold, with pasted test output (green, plus red from fail-first) and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

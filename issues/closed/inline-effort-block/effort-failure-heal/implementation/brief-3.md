# Brief 3: real pretool-skill end-to-end for an unpinned mismatch

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-failure-heal-u3`. Run all commands from the worktree root.

## 1. Goal

Implement plan D6 (plan AC4, AC5): one end-to-end case that spawns the real `bun .claude/hooks/pretool/pretool-skill.ts` against a temp project whose hook state holds a `mismatch` failure for an unpinned skill, proves exit 0, and saves stdout plus exit code to a file under the test temp dir. Prerequisite brief 1 (the pin filter) has landed.

## 2. Numbered acceptance criteria

- AC3.1 The case builds a temp project with an unpinned fixture skill (SKILL.md without an `effort` key), a valid handoff plus resume-state artifact, and hook-state `effort_failures` holding a `mismatch` for that unpinned skill.
- AC3.2 The case spawns `bun <sourceRoot>/.claude/hooks/pretool/pretool-skill.ts` with stdin `{ tool_name: 'Skill', tool_input: { skill, args: handoffPath } }` and env `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `TAMDOMA_TEST_MODE=true` (the `runGuardedSkill` pattern), asserting exit 0 for an unrelated Skill spawn.
- AC3.3 Stdout plus exit code are written to a file under the test's temp dir (e.g. `<tempRoot>/effort-heal-e2e-output.txt`); the worker report names that absolute path.
- AC3.4 The case asserts the hook-state `effort_failures` entry still exists with identical bytes and `effort-evidence.jsonl` (when present) is unchanged after the allowed spawn.
- AC3.5 All pre-existing cases in the touched file still pass. Fail-first: the new case fails (exit 2) on the pre-brief-1 rule and passes on it.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D6 and `design.md` Standing-design interpretation (real invocation, output saved as artifact)
- `.claude/hooks/tests/pretool-skill.test.ts` (`writeSkillFixtures`, `runSkill`/`runGuardedSkill`, `resetFixture`, tempRoot layout)
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (brief-1 filter, read-only)
- Pattern to copy: the `allows Skill dispatch with a fresh valid resume-state artifact` case plus `runGuardedSkill` env block.

## 4. Change list and needed interfaces

- One file only: either extend `.claude/hooks/tests/pretool-skill.test.ts` in place (preferred, reuses `writeSkillFixtures`/`resetFixture`) or create `.claude/hooks/tests/effort-failure-heal-e2e.test.ts` next to it reusing the same spawn pattern when `resetFixture` conflicts. The report states which file and why.
- Chunks that must land first: brief 1 (rule filter). Consumed output: the rule ignores unpinned-skill mismatches.
- Paths this unit owns: the one chosen test file. Shared test resource: none; brief 2 owns `effort-failures.test.ts`.
- Needed interfaces: hook-state file `<specRoot>/orchestrator/.hook-state.json` with `effort_failures: { <dispatchId>: { skill, phase, handoff_path, status: 'mismatch', record_id } }`; spawn `bun [pretoolSkillPath]` with `cwd: tempRoot`, JSON stdin, `encoding: 'utf8'`, `timeout: 15000`; exit 0 allow vs exit 2 block.

## 5. Do-not, reasons and exceptions

- Do not edit the rule file; brief 1 owns it. Exception: none.
- Do not edit `effort-failures.test.ts`; brief 2 owns it and parallel edits conflict on cherry-pick. Exception: none.
- Do not mock the hook, the registry, or the rule; the standing design requires a real `pretool-skill.ts` process against real files. Exception: none.
- Do not use the live worktree checkout as the spawn cwd; the checkpoint-gate lesson shows a real hook run against the live tree commits and merges mid-implementation. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: rule-ownership, unit-test-ownership, real-invocation evidence, and live-tree safety stay intact unless B revises this brief.

## 6. Ordered steps

1. Add the e2e case (AC3.1, AC3.2, AC3.3, AC3.4); run it red by temporarily reverting the rule file to base, then restore the brief-1 rule (AC3.5 fail-first).
2. Run the full touched file green with `bun test --isolate ./<chosen-file>` (AC3.5).
3. Run the section 7 command.

Advisory size: about 1 file and under 10 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC3.1-AC3.5 hold with pasted red then green output, section 7 output, and the absolute e2e artifact path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

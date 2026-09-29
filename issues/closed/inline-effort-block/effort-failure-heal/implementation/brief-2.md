# Brief 2: rule unit tests for pinned, unpinned, deleted, and mixed failures

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-failure-heal-u2`. Run all commands from the worktree root.

## 1. Goal

Implement plan D4 and D5 (plan AC1, AC2, AC3, AC5): extend `.claude/hooks/tests/effort-failures.test.ts` in place with pinned fixtures and the heal cases. Prerequisite brief 1 (the pin filter) has landed; this unit proves it with red-then-green.

## 2. Numbered acceptance criteria

- AC2.1 `beforeAll` creates pinned fixture skills (each SKILL.md frontmatter carries `model: claude-opus-5-5` plus `effort: medium`) and calls skill-registry `invalidateCache()` after writes. Every existing blocking-expectation case that used registry-absent `dev-a`/`dev-b`/`dev-c` now uses a pinned fixture name and still expects the current `effort-failure` message.
- AC2.2 New case: recorded `mismatch` for the existing unpinned `test-effort-worker` (no `effort` key) allows an unrelated Skill spawn (plan AC1).
- AC2.3 New case: recorded `mismatch` for a registry-absent name (e.g. `test-deleted-skill`) allows the spawn (plan AC2).
- AC2.4 New cases: recorded `mismatch` for a pinned fixture blocks with the current `effort-failure` message, and a same skill/phase/handoff rerun is allowed (plan AC3).
- AC2.5 New case: mixed failures (one pinned, one unpinned) block with the message containing the pinned skill and dispatch id and not containing the unpinned skill or its dispatch id (plan AC5).
- AC2.6 New assertion: after an allowed spawn for an unpinned failure, the hook-state `effort_failures` entry and `effort-evidence.jsonl` bytes are unchanged (plan AC5). Fail-first: the AC2.2/AC2.3/AC2.5 cases fail on the pre-brief-1 rule and pass on it.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D4, D5 and the Concrete scenario paragraph
- `.claude/hooks/tests/effort-failures.test.ts` (full file: `beforeAll` fixture write, `skillInvocation` helper, the 12 rule cases)
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (brief-1 filter, read-only)
- `.claude/hooks/tests/harness/temp-project-root.ts` (env binding; first registry read follows fixture writes)
- Pattern to copy: the existing `setEffortFailure('sess-1:t1', {...})` + `rule.run(skillInvocation(...), PRE_CTX)` + `expect(result.blocks.length)` shape.

## 4. Change list and needed interfaces

- `.claude/hooks/tests/effort-failures.test.ts` only: `beforeAll` pinned fixtures + `invalidateCache`, retargeted blocking cases, new AC2.2-AC2.6 cases.
- Chunks that must land first: brief 1 (rule filter). Consumed output: the rule's `getSkillEffortPin(failure.skill.toLowerCase())` filter semantics.
- Paths this unit owns: that one test file. Shared test resource: none; brief 3 owns the pretool e2e file.
- Needed interfaces: `setEffortFailure(id, { skill, phase, handoff_path, status: 'mismatch', record_id })`; `listEffortFailures()`; `rule.run(skillInvocation(name, { phase, handoffPath }), { phase: 'pre', sessionId })`; `getSkillEffortPin(name)` null for unpinned/missing; `invalidateCache()` from `../infrastructure/skill-registry`.

## 5. Do-not, reasons and exceptions

- Do not edit the rule file; brief 1 owns it and a second edit conflicts on cherry-pick. Exception: none.
- Do not edit `pretool-skill.test.ts` or create the e2e file; brief 3 owns that surface. Exception: none.
- Do not change `completeDispatch` describe blocks except where a blocking expectation breaks on the new rule; their completion-path behavior is out of scope. Exception: a case that fails only because its skill name is registry-absent may be retargeted to a pinned fixture with the reason in the report.
- Do not mock the registry or the rule; the standing design requires real files (fixture SKILL.md on disk, real `rule.run`). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: rule-ownership, e2e-ownership, completion-path scope, and real-file testing stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the new AC2.2/AC2.3/AC2.5 cases first; run the file red by temporarily reverting the rule file to base (`git show HEAD~1:path` or `git stash` the rule only), then restore the brief-1 rule (AC2.2, AC2.3, AC2.5 fail-first).
2. Add pinned fixtures + `invalidateCache()` in `beforeAll`; retarget registry-absent blocking cases to pinned names (AC2.1, AC2.4).
3. Add the AC2.4 rerun-allow and AC2.6 untouched-state/evidence assertions (AC2.4, AC2.6).
4. Run `bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts` green, then the section 7 command.

Advisory size: about 1 file and under 10 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC2.1-AC2.6 hold with pasted red (step 1) then green output for the file plus section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

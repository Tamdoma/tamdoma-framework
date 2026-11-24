# Sub-brief 3: runbook names the audit-phase handoff rule (U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/handoff-inputs-checked-u3` (created at commit `e99812fff3`).

## 1. Goal

Implement plan decision D6 of `handoff-inputs-checked`: `.claude/workflow/orchestrator/mini-blueprint-plan.md` "Verify-Phase Handoffs" gains the `test-audit-design-impeccable` input rule.

## 2. Acceptance criteria

1. The "Verify-Phase Handoffs" section of `mini-blueprint-plan.md` contains a `For test-audit-design-impeccable, set:` block naming `inputs.phase_handoff_path` as the path to the phase handoff being audited, in the same bullet style as the `test-verify` block.
2. The same block names `inputs.previous_phase_handoff_path` for rules needing upstream comparison (the subroutine manifest's optional input).
3. No other section of the file changes; the `<unique-kebab-case>`-style placeholders in "Plan Parsing" are untouched (orchestrator-facing shape, not planner output).

## 3. Read-first list

- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — "Verify-Phase Handoffs" (~line 73), the only section you edit.
- `.claude/skills/test-audit-design-impeccable/SKILL.md` inputs — `phase_handoff_path` required, `previous_phase_handoff_path` optional (context for the rule wording).
- `.claude/hooks/tests/handoff-inputs-checked.test.ts` — locked proof (do not edit): the `Verify-Phase Handoffs` case asserts the section contains `test-audit-design-impeccable` and `inputs.phase_handoff_path`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Insert after the `test-audit-deliverable` block (before the "If a plan asks for a verification surface" paragraph):

```markdown
For `test-audit-design-impeccable`, set:

- `inputs.phase_handoff_path`: path to the phase handoff being audited
- `inputs.previous_phase_handoff_path`: previous phase handoff path when a rule needs upstream comparison
```

Owned paths: `.claude/workflow/orchestrator/mini-blueprint-plan.md` only, restricted to the "Verify-Phase Handoffs" section. Lands-first: none. Shared test resource: none. Worktree creation commit: `e99812fff3`.

## 5. Do-not, reasons and exceptions

- Another leaf (`walk-gates-carry-phase`) edits other sections of this same file: edit only inside "Verify-Phase Handoffs" so its merge stays clean.
- Do not edit SKILL.md or quickref.md — owned by U2. Do not edit any test.
- No `git stash` subcommands — shared stash across worktrees. To set work aside, WIP-commit then `git reset --soft e99812fff3` before the returned commit.
- Requirements conflict → mismatch return, not scope change; a revised brief from A is the exception.

## 6. Ordered steps

1. Add the `test-audit-design-impeccable` block (AC1–AC3).
2. Run the section-7 command; paste its tail into the report.
3. Commit `docs: name the test-audit-design-impeccable phase_handoff_path rule` (no `Test-Change:` trailer).
4. If `bun test` reports missing packages, run `bun install --frozen-lockfile --backend=copyfile` first.

Advisory size: 1 file, under 4 turns.

## 7. Commands

```
akrogon run-check --name u3-docs -- bun test --timeout=60000 ./.claude/hooks/tests/handoff-inputs-checked.test.ts -t "Verify-Phase Handoffs"
```

Expect: the named case green.

## 8. Done-when, evidence and report

- AC1–AC3 hold; section-7 command green; commit on detached HEAD.
- Report commit id, `check u3-docs:` line, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

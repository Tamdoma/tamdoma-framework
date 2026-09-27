# Repair brief 3: positional re-run skips the handoff-path arm (check.fix round 1)

## 1. Goal

Close the repair-2 limitation: a live positional re-run carries `handoffPath: null` (normalize sets it only for handoff skills) while the stored failure holds the raw args string, so the path arm never matches. Per the design ("same skill, phase and handoff path, when present"), a positional invocation has no handoff path and must match on skill plus phase. One-line rule change plus regression test.

## 2. Numbered acceptance criteria

1. Rule allows an invocation with `handoffPath: null`, matching skill (case-insensitive) and phase, against a failure whose `handoff_path` is a non-empty args string. Regression test added.
2. Handoff re-runs still require the normalized path match (existing wrong-phase/wrong-handoff tests green).
3. `hooks:verify`, `hooks:parity`, `contracts:verify`, `hooks:typecheck` green; checksums regenerated last; no new lint errors.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/tests/effort-failures.test.ts`
- Pattern to copy: the existing re-run allow test in `effort-failures.test.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit only:

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — in `isEffortFailureRerun`, skip the handoff-path arm when the invocation carries no handoff path: `if (failure.handoff_path !== null && invocation.handoffPath !== null && normalizeRepoRelative(invocation.handoffPath) !== normalizeRepoRelative(failure.handoff_path)) return false;` (drop the `?? ''` since null is now checked directly).
- `.claude/hooks/tests/effort-failures.test.ts` — regression test: failure with `handoff_path: '--partner acme'`, invocation with `handoffPath: null`, same skill and phase → allowed.
- `.claude/hooks/checksums.json` — regenerate last.

Do not touch completion, normalize, evidence, or CLIs. Stored failure records keep the raw args string for observability.

## 5. Do-not, reasons and exceptions

- Do not weaken any existing assertion. Reason: repair must not hide regressions. Exception: return a mismatch with the failing output if an assertion legitimately conflicts.
- Do not set `handoffPath` for positional skills in normalize. Reason: other rules use its nullness to detect non-handoff skills; broad blast radius. Exception: none.
- Do not touch `.claude/settings.json`, matchers, or pins. Reason: design exclusions. Exception: none.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no weakening edits, no normalize change, no matcher/settings/pin edits, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Write the regression test first, watch it fail. File plus criterion 1.
2. Apply the one-line rule change to green. File plus criteria 1, 2.
3. Regenerate checksums, run typecheck, targeted tests, and the changed-test gate. Advisory size: 3 files, under 10 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-failures.test.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

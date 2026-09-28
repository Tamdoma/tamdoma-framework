# Brief 2: regression tests (plan F3-F5, D4)

## 1. Goal

Add the brief criteria 1-3 regression tests in a new per-module test file.
Plan D4. Source fix from brief-1 is already landed in this worktree; do not
modify source files.

## 2. Numbered acceptance criteria

- C1: New file `.claude/hooks/tests/classify-spec-bash-mutation.test.ts` holds a
  test calling `classifySpecBashMutation` with a guarded
  `.spec/workspaces/<ws>/deliverables/` path plus `;` or `|` inside `<(...)`
  or `$(...)`; it asserts a result object is returned and nothing throws.
  Include the exact #43 shape `comm <(ls | sort) && ls .spec/x` (workspace
  `website`, cwd null) which threw before brief-1.
- C2: A negative test in the same file: the same nested substitution followed
  by a guarded write `> .spec/workspaces/<ws>/deliverables/x.md` asserts
  `allowed: false` (proves the fix is not a scan bypass).
- C3: A test in the same file asserts
  `classifySpecBashMutation('cat .spec/x | python3 -c "import sys"', "website", null)`
  returns `code: 'spec-bash-write-unresolved'` (nested-interpreter block
  unchanged; this was the pre-change baseline verdict).
- C4: The new test file passes; the four suites in section 7 pass unmodified.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (follow it)
- `.claude/hooks/AREA.md` (bun:test only, sandbox preload, run from repo root)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts:1045-1075`
  (`classifySpecBashMutation(command, workspace, cwd)` signature)
- Pattern to copy: table-driven cases in
  `.claude/hooks/tests/write-lane-reachability.test.ts:600-630` for calling the
  classifier; keep this file's style minimal in the same way.

## 4. Change list and needed interfaces

One new file only: `.claude/hooks/tests/classify-spec-bash-mutation.test.ts`.

- `import { describe, expect, test } from 'bun:test'` and
  `import { classifySpecBashMutation } from '../validation/classify-spec-bash-mutation'`.
- Signature: `classifySpecBashMutation(command: string, workspace: string | null,
  cwd: string | null)`. Use workspace `"website"`, cwd `null`.
- C1 variants (each: no throw, result is an object with boolean `allowed`):
  `comm <(ls | sort) && ls .spec/x`,
  `diff <(cat .spec/workspaces/website/deliverables/a.md; echo x) <(echo y)`,
  `echo $(cat .spec/workspaces/website/deliverables/a.md; echo x)`.
  Note: the guarded-path variants may return allowed true or false; the brief
  pins only no-throw plus a result object, so assert exactly that and record
  the observed verdicts in your report.
- C2: `comm <(ls | sort) && echo x > .spec/workspaces/website/deliverables/x.md`
  asserts `allowed === false`.
- C3: pins `code === 'spec-bash-write-unresolved'`.
- Fail-first evidence: run the new file against pre-fix code with
  `git stash -- .claude/hooks/infrastructure/browser-policy.ts .claude/hooks/validation/classify-spec-bash-mutation.ts`
  (C1 #43 shape must fail/throw there), then `git stash pop` and show green.
  Do not leave the stash behind; verify `git status --short` shows the two
  source files modified afterwards.

## 5. Do-not, reasons and exceptions

- Do not modify any source file: brief-1 owns the fix; this unit is tests
  only. No exception.
- Do not weaken assertions to fit observed behavior on C2/C3: they pin locked
  verdicts; a mismatch returns to B with evidence. The only exception is a
  revised brief from B.
- Do not touch checksums: a later unit owns them. No exception.
- Do not change the plan or an interface on mismatch: return a mismatch naming
  the conflict, the actual code, and the smallest brief correction; the only
  exception is a revised brief from B authorizing the change.
- Restated: tests only, C2/C3 verdicts are locked, checksums belong elsewhere,
  mismatches return to B.

## 6. Ordered steps

1. Write the new test file with C1-C3 tests (covers C1-C3).
2. Demonstrate fail-first via stash (C1 #43 shape red on pre-fix code), pop,
  confirm green (covers C1 red/green).
3. Run the section 7 commands (covers C4).

Advisory size: 1 file, under 6 turns.

## 7. Commands

From the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-scan-spans`:

```
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun test --isolate ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts
bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts
bun test --isolate ./.claude/hooks/tests/browser-path-policy.test.ts
bun test --isolate ./.claude/hooks/tests/integration-write-non-canonical.test.ts
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts
```

(`./` prefix is required or bun matches zero tests green. Keep to these
targeted commands; B runs the full suite.)

## 8. Done-when, evidence and report

Done when C1-C4 hold with pasted fail-first (red on stashed pre-fix code) and
green output plus the observed C1 guarded-variant verdicts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

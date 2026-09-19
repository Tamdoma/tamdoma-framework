# Brief 1: run-directory helpers + fixture tests

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir

## 1. Goal

Implement the two skill-owned helper scripts and their deterministic tests (plan D2, D3, D7; brief done-criteria 2 and 4's helper half).

## 2. Acceptance criteria

1. `scripts/allocate-run-dir.ts <deliverable_dir> <phase>`: creates `<deliverable_dir>` recursively if absent; scans it for directories matching `^<phase>-<YYYY-MM-DD>-(\d+)$` where the date is today's UTC date (`new Date().toISOString().slice(0,10)`); reserves the lowest unused positive attempt with an exclusive non-recursive `mkdirSync` (EEXIST advances to the next attempt); prints the absolute run directory path on stdout; exits non-zero with a stderr message on failure. Directories for other phases or other dates are ignored. A pre-existing directory counts as used regardless of contents.
2. `scripts/resolve-run-dir.ts <run_dir>`: exits 0 and prints the resolved path when both `impeccable-audit.json` and `impeccable-audit.md` exist inside `<run_dir>`; otherwise prints `MISSING_INPUT: <filename>` to stderr and exits 2. It never scans sibling directories.
3. `test/run-fixtures.ts` gains cases (same CaseResult pattern as existing code) covering: empty parent → attempt 1; attempts 1 and 3 present → 2; a precreated directory for the computed attempt → next attempt; a failed earlier run's directory (exists, no artifacts) counts as used; two concurrent invocations get distinct attempts; another phase's directories ignored. Resolve cases: recorded dir missing the pair while a complete older pair exists in a sibling → MISSING_INPUT; complete pair under another phase's directory does not satisfy; another run's directory does not satisfy.
4. `bun run test:audit-design-impeccable` passes with the new cases listed in output.
5. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` — existing runner; copy its CaseResult/run() pattern.
- `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts` — existing script style (shebang `#!/usr/bin/env bun`, USAGE const, typed exports).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- New `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts` — CLI per criterion 1. Validate `phase` matches `^[a-z0-9-]+$` and reject usage errors with exit 2.
- New `.claude/skills/test-audit-design-impeccable/scripts/resolve-run-dir.ts` — CLI per criterion 2.
- Edit `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` — add helper cases via `Bun.spawnSync`/`spawn` against `fs.mkdtempSync` parents; keep existing fixture and blueprint-smoke cases untouched. Concurrency case: spawn two `allocate-run-dir` processes against the same parent and assert distinct printed paths, both directories existing.

## 5. Do-not

- Do not edit `SKILL.md`, `kit/`, hooks, or any other skill — briefs 2–4 own those. Reason: parallel scope separation. Exception: a revised brief from B.
- Do not add the scripts to `package.json` `skills:typecheck` — out of scope for this leaf.
- Do not implement an audit runner or change audit rules — design exclusion.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. Write `allocate-run-dir.ts` (criterion 1).
2. Write `resolve-run-dir.ts` (criterion 2).
3. Extend `run-fixtures.ts` with the allocation and resolution cases (criterion 3). Run `bun run test:audit-design-impeccable` — new cases must fail before scripts exist (red), pass after (green).
4. Run the commands in section 7.

Advisory size: 3 files, under 20 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir
bun run test:audit-design-impeccable
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria green with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

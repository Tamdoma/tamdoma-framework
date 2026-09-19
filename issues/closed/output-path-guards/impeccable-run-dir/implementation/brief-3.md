# Brief 3: hook test coverage for the run-directory pair

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir

## 1. Goal

Add the hook-side test coverage for audit artifacts under the run directory (plan D8; brief done-criterion 3). Tests only — no validator or window code changes.

## 2. Acceptance criteria

1. `.claude/hooks/tests/validate-spec-path.test.ts` gains a test asserting `validateSpecPath` allows both `.spec/workspaces/website/deliverables/testing/test-audit-design-impeccable/<phase>-<date>-<attempt>/impeccable-audit.json` and `impeccable-audit.md` (workspace scope) and the root-scope twin `.spec/testing/deliverables/test-audit-design-impeccable/<phase>-<date>-<attempt>/impeccable-audit.json`, and keeps rejecting a traversal-like segment under the run directory.
2. `.claude/hooks/tests/declared-output-window.test.ts` gains a test asserting `validateOrchestratorWork` allows writes to both artifact files under a declared `deliverable_dir` parent (open a window whose `directory_roots` is the skill parent, write into `<parent>/<phase>-<date>-1/`), and rejects: a sibling skill directory (`deliverables/testing/other-skill/...`), a target with no declaration/window, and a cross-workspace target (a `.spec/workspaces/<other>/...` path while the window root is the workspace deliverables dir — assert blocked).
3. `bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/declared-output-window.test.ts` passes.
4. `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first list

- `.claude/hooks/tests/validate-spec-path.test.ts` — harness: `createTempProjectRoot`, `ensureSpecExists`, `writeRootState`/`writeWorkspaceState`.
- `.claude/hooks/tests/declared-output-window.test.ts` — harness: `openDeclaredOutputWindow`, `validateOrchestratorWork`, `authority()` helper.
- `.claude/hooks/validation/validate-spec-path.ts` lines ~150–170 and ~265–280 — deliverables lane patterns (read-only; they already accept nested descendants).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Append tests to the two named files only, reusing each file's existing helpers and setup style.
- Run-directory name in fixtures: e.g. `mockups-impeccable-audit-2026-09-18-1`.

## 5. Do-not

- Do not edit `validate-spec-path.ts`, `declared-output-window.ts`, `hook-state*`, or any non-test file — the design locks the lanes unchanged; tests must pass against current code. If a criterion fails against current code, return a mismatch with evidence instead of changing source.
- Do not edit skill files — briefs 1–2 own them.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Add the spec-path test (criterion 1); run the file — expect green against current code since the lane already accepts descendants.
2. Add the declared-output-window test (criterion 2); run the file.
3. Run the commands in section 7.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-run-dir
bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/declared-output-window.test.ts
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria green with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

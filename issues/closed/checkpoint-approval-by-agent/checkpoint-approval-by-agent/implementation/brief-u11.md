# Sub-brief U11: strict blueprint validator fixtures pin the current schema (F11)

## 1. Goal

Repair review finding F11 (a red-merge fixture correction): this leaf bumped `.claude/schemas/blueprint.schema.yaml` to version 1.0.5. Nine strict-validation negative assertions in `.claude/hooks/tests/phase-decomposition-rules.test.ts` and `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` still pin `_schema_version: "1.0.4"` — the validator treats 1.0.4 as legacy/compatibility and returns early, so strict negative fixtures now report `allowed: true`. Exercise strict validation on the current version (1.0.5) and preserve fixtures that explicitly exercise legacy handling.

## 2. Numbered acceptance criteria

1. Strict-validation fixture documents (the negative cases that expect `allowed: false`, and positive strict cases) pin `_schema_version: "1.0.5"` so the strict path actually runs. Known failing cases: phase-decomposition-rules tests 10/11/12/13/16 and `extension_points`/`project_binding` rejections; validate-yaml-frontmatter's strict approval_skill cases.
2. Fixtures whose stated purpose is legacy handling keep a legacy pin: `['legacy pin', '_schema_version: "1.0.0"']` and the `['current pin', ...]` row semantics — update `'current pin'` to `"1.0.5"` only if the test's meaning is "current version"; leave genuinely-legacy probes (unpinned, 1.0.0) as they are. Judgment by the test's name/intent, not a blind sed.
3. Both test files pass.

## 3. Read-first list

- `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` — every `_schema_version` use (lines ~36, 54, 72, 95, 117, 140, 162, 341, 351); the pinned-version loop at ~341
- `.claude/hooks/tests/phase-decomposition-rules.test.ts` — fixture blueprints at ~266, ~295 and all embedded `type: blueprint` documents
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` ~440–465 — legacy/compatibility short-circuit (`isLegacy`)
- `.claude/schemas/blueprint.schema.yaml` line 7 — `version: "1.0.5"`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, `.claude/hooks/tests/phase-decomposition-rules.test.ts`.
- Approach: for each fixture document carrying `"1.0.4"`, decide strict-vs-legacy from the surrounding test's intent; strict fixtures → `"1.0.5"`. Verify against the validator's compatibility rule (which versions count as legacy).
- Worktree created at commit `e57c0c0182`.

## 5. Do-not, reasons and exceptions

- Fixture correction only: no assertion weakening, no case deletion, no new cases.
- Do not touch product/schema files; the 1.0.5 schema bump stays.
- Never `git stash` in a worker worktree; set work aside as a WIP commit, then `git reset --soft e57c0c0182` and make one returned commit.
- One commit ending with a `Test-Change:` trailer per changed test file: `Test-Change: <path> strict fixtures re-pinned to schema 1.0.5 so the strict validator runs, under merge-round F11 repair; legacy probes unchanged`.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Check the validator's legacy threshold; enumerate every `"1.0.4"` fixture and classify strict vs legacy. (AC2)
2. Re-pin strict fixtures to `"1.0.5"`. (AC1)
3. Run §7; iterate until green. (AC3)

Advisory size: 2 files, under 12 turns.

## 7. Commands

- `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/checkpoint-approval-by-agent/checkpoint-approval-by-agent --name u11-strict-pins -- bun test --timeout=30000 ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`

## 8. Done-when, evidence and report

Green §7 run; one commit on `e57c0c0182` with `Test-Change:` trailers; report below.

Changed files and reasons: `.claude/hooks/tests/phase-decomposition-rules.test.ts` — all 8 embedded blueprint fixtures (tests 9–16) re-pinned `_schema_version: "1.0.4"` → `"1.0.5"` so strict validation runs instead of the legacy short-circuit. `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` — 6 heredoc fixtures (extension_points, project_binding cases), the `'current pin'` loop row, and the string approval_skill call re-pinned to `"1.0.5"`; legacy probes left unchanged (`unpinned`, `legacy pin` 1.0.0, and the line-36 `1.0.4` non-current-pin probe in the typo test).
Tests run: `akrogon run-check --leaf .../checkpoint-approval-by-agent --name u11-strict-pins -- bun test --timeout=30000 ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` — 35 pass, 0 fail, `check u11-strict-pins: 0`
Known limitations: none known
Unverified criteria: none

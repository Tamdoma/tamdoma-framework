# Worker brief 1 — resolver-log-path U1: core product code

Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-log-path-u1` (detached at leaf HEAD 9314bf19b5). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 1. Goal

Land the leaf's core code so the canonical `outputs.log_path` is produced by one registry-owned builder, filled by the handoff resolver, and judged inside `validateOutputPaths` by the existing spec-path rule. Plan decisions D1, D2, D3, D4, D10, D12, D13 (from `/home/ivan/Work/infra/tamdoma/framework/issues/open/log-path-owner/resolver-log-path/plan.md`). Done-criteria 1, 2, 3 (schema half), 5 and 8.

## 2. Numbered acceptance criteria

1. `skillLogPath(skillName, workspace, handoffId)` is exported from `.claude/hooks/infrastructure/skill-registry.ts`; it returns `/.spec/workspaces/<workspace>/logs/<category>/<skill.name>/<basename>` when `workspace` is non-null and `/.spec/<category>/logs/<skill.name>/<basename>` otherwise; `null` when the skill has no registry entry, `category === 'uncategorized'`, or `outputType === null`. Directory uses the registry `skill.name`, never the caller string.
2. `logBasename(id)` is exported from `skill-registry.ts`, produces `<UTC YYYY-MM-DD>-<id lowercased, non-[a-z0-9] runs → one hyphen>.md` via `new Date().toISOString().slice(0, 10)`; `localToday` is deleted everywhere; `batch-size-fit.ts` re-exports it and `run-unit-outcome-proof.ts` imports it, deleting both verbatim copies.
3. `validateOutputPaths(h, errors, warnings)` is exported from `validate-handoff-schema.ts` and, for `key === 'log_path'` only after the existing security/policy checks pass, when `normalizePath(value)` is non-null and the value ends `.md`, runs `validateSpecPath(value)`; on `!allowed` pushes `outputs.log_path must satisfy the spec path rules: <judge message>` plus ` (expected outputs.log_path: <built path>)` when `skillLogPath(h.skill, judgeWorkspace, h.id)` serves, where `judgeWorkspace = activeWorkspace() ?? packageWorkspaceOf(normalized)` (`packageWorkspaceOf` becomes exported from `validate-spec-path.ts`). Non-`.md` and non-`.spec` values skip the judge entirely.
4. `handoff-resolver.ts draft()`: `outputOverlayError` (l.~204) is deleted; after `applyUnresolvedProjectReporting` and before `getRequiredOutputKeys`, `validateOutputPaths(draftHandoff, overlayErrors, [])` runs and throws `overlayErrors[0]` when non-empty; then `draftHandoff.outputs.log_path` is set to `skillLogPath(draftHandoff.skill as string, activeWorkspace(), draftHandoff.id as string)` only when `draftHandoff.outputs?.log_path === undefined` and the builder returns non-null (create `outputs` when absent).
5. The planned tests in your owned test files go green (commands §7) **including the pre-existing fixture updates** those files need under the new judge (every malformed-but-meant-valid `.spec…logs…*.md` fixture canonicalized or moved under `.temp/`).
6. All commits carrying test-file changes end with `Test-Change:` trailers, one line per file, in the final trailer block.

## 3. Read-first list

- `.claude/hooks/infrastructure/skill-registry.ts` (PREFIX_TO_CATEGORY l.85, SkillInfo, getSkillByName), `.claude/hooks/infrastructure/paths.ts` (`activeWorkspace` l.160, `rootSpecDir`), `.claude/hooks/validation/validate-spec-path.ts` (`normalizePath` l.374, `decideSpecPath` l.565, `packageWorkspaceOf` l.671 unexported, `validateSpecPath` tail), `.claude/hooks/validation/validate-handoff-schema.ts` (`validateOutputPaths` l.1359, imports l.13-68), `.claude/hooks/infrastructure/handoff-resolver.ts` (`outputOverlayError` l.204, `draft()` l.1113, `createDraftHandoff` l.746, required-keys loop l.1207), `.claude/skills/_shared/scripts/batch-size-fit.ts` (`localToday`/`logBasename` l.33-40), `.claude/workflow/scripts/run-unit-outcome-proof.ts` (copy l.97-104), `.claude/skills/_shared/scripts/batch-lane.ts` (`emitHandoffs`/`laneCheck` l.78-200), this skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Copy patterns: `activeWorkspace() ?? packageWorkspaceOf(normalized)` from `validateSpecPath`'s last lines; error-string style from `path-security.ts` (`Invalid output path for ${key}: …`).

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/skill-registry.ts` — add `logBasename` + `skillLogPath` exports (place near the bottom or by `getSkillByName`; import nothing new — date via `new Date()`).
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — delete `localToday`/`logBasename`; `export { logBasename } from '../../../hooks/infrastructure/skill-registry'` re-export so `batch-lane.ts` and test imports keep working.
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` — delete the verbatim copy; `import { logBasename } from '../../.claude/hooks/infrastructure/skill-registry'`.
- `.claude/hooks/validation/validate-spec-path.ts` — export `packageWorkspaceOf`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — export `validateOutputPaths`; add the judge per AC3; import `validateSpecPath`, `packageWorkspaceOf`, `activeWorkspace`, `skillLogPath`.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — per AC4; drop the `validateOutputPathPolicy` import if it becomes unused; keep `validatePathSecurity` (still used elsewhere in the file).
- `.claude/hooks/tests/batch-scripts.test.ts` — fixture updates only: `today` at l.249 replaced by derivations from `logBasename`; assertions at ~417-418, 513, 531 keep exact-match shape via `logBasename`. No new tests, no edits to A's committed cases.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — canonicalize every `.spec…logs…*.md` fixture the new judge refuses (undated, missing skill folder, wrong/unregistered category, wrong workspace namespace); keep intentionally-invalid fixtures and align their expected error text with the new judge string where the test asserts it.
- `.claude/hooks/tests/handoff-resolver.test.ts` — same class: `userOverlay.outputs.log_path` fixtures canonicalized or moved under `.temp/`; the default in `draftWithOutputPath` (`.spec/test/logs/path-policy.md`) moved to an allowed path; do not edit A's committed `resolver-owned outputs.log_path` describe.

Shared test resources: none. Lands first for wave-2 units U3/U4.

## 5. Do-not, reasons and exceptions

- Do not change `batch-lane.ts`, `gate-repairs.ts`, `advance-phase.ts`, `pretool-skill.ts` or any SKILL.md/doc — outside this unit (U2 owns docs; the lane already lane-checks emitted logs).
- Do not edit `.claude/hooks/tests/{pretool-skill,admission-*,analytics-*,mini-blueprint-entry}.test.ts` or any `.claude/skills/**/test/**` — U3/U4 own them.
- Do not write or edit test cases, beyond canonicalizing fixtures inside your owned files; a planned test that is wrong or stays red once your code is correct is a mismatch returned to A.
- Do not add fallbacks, broaden `validateOutputPaths` to `deliverable_dir`, or gate on `outputScope`/`aliases` — out of design.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Reason restated: the plan fixes the producer and one shared check; anything outside those surfaces is a different leaf.

## 6. Ordered steps

1. Install deps; run `bun test ./.claude/hooks/tests/handoff-resolver.test.ts -t 'log_path'` and `./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'resolver-owned'` to see the planted red (AC5).
2. `skill-registry.ts`: `logBasename` + `skillLogPath` (AC1, AC2).
3. `batch-size-fit.ts` + `run-unit-outcome-proof.ts` rewires (AC2).
4. `validate-spec-path.ts` export + `validate-handoff-schema.ts` judge (AC3).
5. `handoff-resolver.ts` fill + `validateOutputPaths` call (AC4).
6. Run the three targeted suites; fix the pre-existing fixture failures they surface inside your owned test files only (AC5).
7. Commit per §8 with `Test-Change:` trailers on the three test files.

Advisory size: about 9 files and under 45 turns.

## 7. Commands

Keep every result through `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u1-schema -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `akrogon run-check --name u1-resolver -- bun test ./.claude/hooks/tests/handoff-resolver.test.ts`
- `akrogon run-check --name u1-batch -- bun test ./.claude/hooks/tests/batch-scripts.test.ts`

(The last two are the big suites; run them to green. `batch-scripts` includes A's doc-scan case — it reads the leaf checkout's docs, which are unedited in your worktree, so it stays red in isolation: judge it only on its three fixture-update failures, i.e., confirm the failure list contains only the doc-scan case and nothing else.)

## 8. Done-when, evidence and report

Every AC green in your worktree; the three suites pass except the doc-scan case's known red; commits carry `Test-Change:` trailers; report cites each `check <label>:` line. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

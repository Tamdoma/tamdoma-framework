# Implementation brief: runner-paths

## 1. Goal

Implement plan.md D1–D6: one artifact-root resolver shared between the handoff validator and `repo-paths`, and a shared report emitter that never writes to `log_path`. Done-criteria: `validateWorkspaceArtifactRoot` delegates to `resolveRepoPathField`; `repo-paths/scripts/verify-fixtures.ts` gains a rooted `/website/dist/` case; the shared emitter takes `report_path` and refuses `log_path`; both runners updated; library and hook tests pass.

## 2. Acceptance criteria

1. `validateWorkspaceArtifactRoot` resolves via `resolveRepoPathField` + `repoRelativePath`; all existing artifact-root tests pass with byte-identical diagnostics, including `/website/future-project` accepted while `website/` does not exist on disk.
2. `repo-paths` verify-fixtures proves `/website/dist/` resolves to `<repoRoot>/website/dist` when `website/` exists under `CLAUDE_PROJECT_DIR`, and a rooted segment absent from the repo still resolves to the filesystem root.
3. `writeJsonReport(report, reportPath, logPath)` in `.claude/skills/_shared/libraries/report-emitter/index.ts` throws when the resolved paths are equal and otherwise writes `JSON.stringify(report, null, 2)` + newline, creating parent dirs.
4. Image-slot runner writes its report to `<log_path>.image-coverage.json`; mockup runner to `<log_path>.mockup-coverage.json`; neither creates `log_path`.
5. Both runner fixture suites pass and assert the report lands at the derived path with `log_path` absent.
6. `checksums.json` regenerated after the validator edit.

## 3. Read-first

- `issues/open/hook-ergonomics/runner-paths/plan.md` (registered checkout) — decisions and interfaces
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — resolver to share
- `.claude/skills/_shared/libraries/atomic-write/index.ts` — single-file library shape to copy
- `.claude/hooks/validation/validate-handoff-schema.ts:735-780`
- `.claude/hooks/tests/validate-handoff-schema.test.ts:3986-4022` — verdicts to preserve
- `ponytail.md` in this skill folder

## 4. Change list

- New `.claude/skills/_shared/libraries/report-emitter/index.ts`
- `image-slot-coverage/scripts/lib/{coverage-core,report-emitter}.ts`, `scripts/verify-fixtures.ts`, `INDEX.md`
- `mockup-paragraph-coverage/scripts/lib/{coverage-core,report-emitter}.ts`, `scripts/verify-fixtures.ts`, `INDEX.md`
- `validate-handoff-schema.ts` (D1), `repo-paths/scripts/verify-fixtures.ts` (D4), `checksums.json` (D6)

## 5. Do-not

- Do not edit `.claude/hooks/tests/` — owned by the closed consolidation leaf; D1 must preserve existing verdicts so no test edit is needed.
- Do not change `isActiveNamedWorkspaceArtifactPath` semantics or its other callers in `path-security.ts`.
- Do not add a `report_path` handoff field; the path is derived from `log_path`.
- Do not commit anything under `issues/` on the leaf branch; artifacts live in the registered checkout only.
- Mismatch → return evidence to B; exception is a revised brief.

## 6. Ordered steps

Sub-brief 1 (`brief-1.md`): report-emitter library + both runners + their fixtures + INDEX docs.
Sub-brief 2 (`brief-2.md`): validator delegation + repo-paths rooted fixture + checksums.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7634a42a8c45bf871eda062458c8e9d7a42a298e`

## 8. Done-when

All acceptance criteria verified with pasted command output; full suite green; code committed on the leaf branch with no `issues/` files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

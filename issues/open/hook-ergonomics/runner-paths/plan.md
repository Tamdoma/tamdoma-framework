# Plan: runner-paths

Direct synthesis (debate off). Two defect classes from intake A97/A99: the handoff validator keeps a second artifact-root resolver beside `resolveRepoPathField`, and both coverage runners write their JSON report to `outputs.log_path`, colliding with the skill run's own log.

## Decisions

- **D1 — Shared artifact-root resolution.** `validateWorkspaceArtifactRoot` (`validate-handoff-schema.ts:741-754`) resolves the value through `resolveRepoPathField`, converts back with `repoRelativePath`, then applies the existing exact-or-descendant check against `normalizeRepoRelativePath(workspace)`. The round trip preserves every current verdict and byte-identical diagnostic, including `/website/future-project` accepted while the workspace root does not yet exist on disk (the resolved-elsewhere path normalizes back to the same repo-relative string). `isActiveNamedWorkspaceArtifactPath` stays in `path-security.ts` for `validatePathSecurity`/`validateOutputPathPolicy` allowlisting; only the validator's import drops. No `.claude/hooks/tests/` edits — the closed `remaining-module-tests` leaf owns that folder and no verdict changes.
- **D2 — Shared report emitter.** New `.claude/skills/_shared/libraries/report-emitter/index.ts` (single-file library, same shape as `repo-paths`/`atomic-write`) exporting `writeJsonReport<T>(report: T, reportPath: string, logPath: string): void`. It refuses when `path.resolve(reportPath) === path.resolve(logPath)`, then `mkdirSync(dirname)` + `writeFileSync` of `JSON.stringify(report, null, 2)` plus trailing newline. The emitter takes the report path; the runner derives it. Per-runner `writeCoverageReport` functions are deleted and `coverage-core.ts` calls the shared emitter directly.
- **D3 — Report path derivation.** Image-slot runner writes to `${context.log_path}.image-coverage.json`; mockup runner resolves `outputs.log_path` once into `logPath` and writes to `${logPath}.mockup-coverage.json` (A99's `<log>.<check>.json` convention). `log_path` itself is never created by a runner — only the skill run owns it.
- **D4 — Rooted fixture.** `repo-paths/scripts/verify-fixtures.ts` gains a `resolveRepoPathField` block (the pure `resolveRepoPathWithOps` matrix cannot see the filesystem-aware branch): set `CLAUDE_PROJECT_DIR` to a `mkdtempSync` sandbox containing `website/`, assert `/website/dist/` resolves to `<sandbox>/website/dist`, assert a rooted first segment absent from the sandbox (`/other/dist/`) still resolves to the filesystem root as negative control, restore the env var in `finally`.
- **D5 — Runner fixture + doc updates.** Both `verify-fixtures.ts` scripts assert the report lands at the derived path and `log_path` does not exist after the run (image-slot: `runFixture` reads the report path for `runTwice` comparison; canonical fixture checks the derived report path under the sandbox; mockup: `!existsSync(logPath)` joins the existing `!existsSync(producerLogPath)`). Both library `INDEX.md` files stop claiming the report is written to `outputs.log_path`.
- **D6 — Checksums.** Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` after the validator edit (it pins `validation/validate-handoff-schema.ts`); after any rebase, not before.

## Read-first

- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `repoRelativePath`, `REPO_ROOT_MARKERS`
- `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` — fixture matrix to extend
- `.claude/hooks/validation/validate-handoff-schema.ts:735-780` — `validateWorkspaceArtifactRoot`, `validatePathInput`, `validateForwardPathInput`
- `.claude/hooks/infrastructure/path-security.ts` — `isActiveNamedWorkspaceArtifactPath`, `normalizeRepoRelativePath` (unchanged)
- `.claude/hooks/infrastructure/paths.ts` — re-export surface for `repoRelativePath`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/{coverage-core,report-emitter,handoff,types}.ts` and `scripts/verify-fixtures.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{coverage-core,report-emitter}.ts` and `scripts/verify-fixtures.ts`
- `.claude/skills/_shared/libraries/{image-slot-coverage,mockup-paragraph-coverage}/INDEX.md`
- `.claude/hooks/tests/validate-handoff-schema.test.ts:3986-4022` — verdicts and byte-identical diagnostics to preserve
- `issues/chart/website-run-defects/slots/map-A.md` (G12, P3), `issues/chart/skill-lane-rebuild/INTAKE.md` (A97, A99)

## Interfaces

- `writeJsonReport<T>(report: T, reportPath: string, logPath: string): void` — `.claude/skills/_shared/libraries/report-emitter/index.ts`; throws `Error` when the resolved paths are equal.
- Report destinations: `<log_path>.image-coverage.json`, `<log_path>.mockup-coverage.json` (absolute, derived from the resolved `log_path`).
- `validateWorkspaceArtifactRoot(value, input)` — signature and error strings unchanged; internals delegate resolution.

## Ordered checklist

1. Create `.claude/skills/_shared/libraries/report-emitter/index.ts`. — `bun run validators:verify-repo-paths-fixtures` unaffected; typecheck via importer chain.
2. `repo-paths/scripts/verify-fixtures.ts`: add the rooted `/website/dist/` `resolveRepoPathField` case plus negative control (D4). — `bun run validators:verify-repo-paths-fixtures`
3. `validate-handoff-schema.ts`: rewrite `validateWorkspaceArtifactRoot` per D1; swap the `isActiveNamedWorkspaceArtifactPath` import for `repoRelativePath`. — `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts`
4. Image-slot runner: `coverage-core.ts` derives the report path and calls `writeJsonReport`; `lib/report-emitter.ts` drops `writeCoverageReport`; `verify-fixtures.ts` asserts report-at-derived-path and no `log_path` write; `INDEX.md` report destination. — `bun run validators:verify-image-slot-coverage-fixtures`
5. Mockup runner: same shape (D3 suffix `.mockup-coverage.json`); `lib/report-emitter.ts` deleted; `verify-fixtures.ts` and `INDEX.md` updated. — `bun run validators:verify-mockup-coverage-fixtures`
6. Regenerate `checksums.json`. — `bun .claude/hooks/scripts/generate-checksums.ts`
7. Full gate: `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify && bun run skills:typecheck`.

## Verification

- `bun run validators:verify-repo-paths-fixtures` → prints `repo-path fixtures passed` with the rooted `/website/dist/` case exercised.
- `bun run validators:verify-image-slot-coverage-fixtures` and `bun run validators:verify-mockup-coverage-fixtures` → all fixtures PASS; each run leaves no file at `log_path`.
- `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` → artifact-root tests pass with byte-identical diagnostics.
- Manual guard check: call `writeJsonReport(report, logPath, logPath)` → throws; call with the derived path → file exists, `log_path` absent.
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify` → 0.

## Open limitations (recorded, not fixed here)

- `resolveRepoPathField` still resolves a rooted first segment to the filesystem root when that segment does not exist under the repo root, so a not-yet-created workspace root resolves differently between validator (accepts) and runner (would read `/`). Runners only read existing artifact roots today; making the rooted branch existence-independent is out of scope.
- `humanizer-validator`'s `emitReport` only serializes to stdout and never touches `log_path`, so it stays outside the shared emitter contract.

# Report: runner-paths

## Changed files and reasons

- `.claude/skills/_shared/libraries/report-emitter/index.ts` (new) — shared `writeJsonReport<T>(report, reportPath, logPath)`; throws naming both paths when resolved paths are equal, else mkdir + pretty JSON with trailing newline (D2).
- `image-slot-coverage/scripts/lib/coverage-core.ts` — both write sites (including `IMAGE_COVERAGE_NO_DIST` halt) write to `<log_path>.image-coverage.json` via the shared emitter (D3).
- `image-slot-coverage/scripts/lib/report-emitter.ts` — `writeCoverageReport` deleted; `buildReport`/`buildNoDistReport` kept.
- `image-slot-coverage/scripts/verify-fixtures.ts` — reads the derived report path for runTwice, asserts report exists and `log_path` absent; canonical fixture same (D5).
- `image-slot-coverage/INDEX.md` — report destination documented.
- `mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — resolves `log_path` once, writes `<log_path>.mockup-coverage.json` via the shared emitter (D3).
- `mockup-paragraph-coverage/scripts/lib/report-emitter.ts` — deleted.
- `mockup-paragraph-coverage/scripts/verify-fixtures.ts` — asserts report exists at derived path and `log_path` absent in normal and halt paths (D5).
- `mockup-paragraph-coverage/INDEX.md` — report destination documented.
- `validate-handoff-schema.ts` — `validateWorkspaceArtifactRoot` resolves via `repoRelativePath(resolveRepoPathField(value))` then exact-or-descendant check; signature and diagnostics unchanged (D1). Import swap: `repoRelativePath` in, `isActiveNamedWorkspaceArtifactPath` out.
- `repo-paths/scripts/verify-fixtures.ts` — rooted `/website/dist/` case under a `CLAUDE_PROJECT_DIR` sandbox plus `/other/dist/` negative control (D4).
- `.claude/hooks/checksums.json` — regenerated (D6); diff includes stale-baseline corrections for files left unhashed by `838a1a5a0`, not caused by this leaf.

## Tests run

- `bun run validators:verify-repo-paths-fixtures` → `repo-path fixtures passed`
- `bun run validators:verify-image-slot-coverage-fixtures` → 29 PASS, 0 fail (incl. canonical `/.spec` handoff)
- `bun run validators:verify-mockup-coverage-fixtures` → 20 PASS, 0 fail
- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 248 pass, 0 fail, file untouched
- Emitter refusal: `writeJsonReport({}, '/tmp/x.json', '/tmp/x.json')` → throws `report path /tmp/x.json must not equal log path /tmp/x.json`
- `bun run hooks:selftest` → 1489 pass, 0 fail
- `bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings on test-audit-backlink-portfolio fixtures)

## Known limitations

- `bun run hooks:typecheck` / `skills:typecheck` fail with `tsc: command not found` — identical on the clean base (typescript declared in devDependencies but node_modules absent in this worktree). Pre-existing environment gap; fixture file verified with `bun x tsc` equivalent flags instead.
- `resolveRepoPathField` still resolves a rooted first segment to the filesystem root when absent under repo root; validator accepts not-yet-created workspace roots while a runner would read `/`. Runners only read existing roots today.

## Unverified criteria

None.

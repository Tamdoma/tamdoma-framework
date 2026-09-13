# Review A: runner-paths

Base: 7634a42a8c45bf871eda062458c8e9d7a42a298e
Reviewed head: b64cfe299 feat(runner-paths): shared artifact-root resolver and report emitter
Debate: off (no positions/rebuttals expected)

## Findings

None.

## Verification evidence

- `bun run validators:verify-repo-paths-fixtures` → `repo-path fixtures passed`; rooted `/website/dist/` case and `/other/dist/` negative control present in `repo-paths/scripts/verify-fixtures.ts` with env restore in `finally` (AC2, D4).
- `bun run validators:verify-image-slot-coverage-fixtures` → 29 PASS, 0 FAIL, incl. canonical `/.spec` handoff (AC4, AC5).
- `bun run validators:verify-mockup-coverage-fixtures` → 20 PASS, 0 FAIL (AC4, AC5).
- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 248 pass, 0 fail; test file untouched per do-not (AC1).
- `AKROGON_BASE=7634a42a… bun run hooks:parity` → 36 pass, 0 fail.
- `AKROGON_BASE=7634a42a… bun run contracts:verify` → `contracts: ok`; only pre-existing `outputs_written` warnings on test-audit-backlink-portfolio fixtures.
- `bun run hooks:selftest` → 1489 pass, 0 fail.

## Contract checks

- D1: `validateWorkspaceArtifactRoot` resolves via `repoRelativePath(resolveRepoPathField(value))`, then exact-or-descendant against `normalizeRepoRelativePath(workspace)`. Signature and error strings unchanged; `validatePathSecurity` still rejects `..`/UNC/Windows-absolute before this runs, so the round trip cannot smuggle traversal. `isActiveNamedWorkspaceArtifactPath` remains in `path-security.ts` for its other callers; only the validator import dropped.
- D2: `report-emitter/index.ts` matches the `atomic-write` single-file shape (no INDEX.md there either); refuses equal resolved paths, mkdirs parent, writes pretty JSON + newline.
- D3: image-slot writes `${context.log_path}.image-coverage.json` at both sites (normal + `IMAGE_COVERAGE_NO_DIST`); `context.log_path` is already resolved in `handoff.ts:101`. Mockup resolves `outputs.log_path` once into `logPath`, writes `${logPath}.mockup-coverage.json`. Neither creates `log_path`; mockup halt paths still write nothing, matching prior behavior.
- D5: both fixture suites assert report-at-derived-path and `!existsSync(logPath)`; both INDEX.md files name the derived destination.
- D6: `checksums.json` regenerated; extra entries are stale-baseline corrections from the base leaf (`838a1a5a0`), the deterministic output of the prescribed generator.
- AREA.md: none in the diff; check vacuous.
- No `issues/` files on the leaf branch; worktree clean.

## Notes (non-blocking)

- Report's `tsc: command not found` limitation is a pre-existing worktree environment gap (node_modules absent), identical on clean base; not caused by this leaf.
- Image-slot `runFixture` lets a `runCoverage` throw crash the script rather than returning a fail result; pre-existing harness shape, still fails loudly.

## Verdict

ready

## Merge evidence

Rebased `b64cfe299` → `b23ddb3f4` onto `origin/main` `7e0db16e3` (clean, no conflicts). Post-rebase checks with `AKROGON_BASE=7e0db16e3d501d2f493365f4a9cc1902b9c21cc5`:

- `bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing outputs_written warnings only)
- `bun run hooks:selftest` → 1507 pass, 0 fail

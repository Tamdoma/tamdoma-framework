# Review B: runner-paths

Base: 7634a42a8c45bf871eda062458c8e9d7a42a298e
Reviewed head: b64cfe299 feat(runner-paths): shared artifact-root resolver and report emitter

## Scope checked

12 files: new `report-emitter` library, both coverage runners + their verify-fixtures + INDEX docs, `validateWorkspaceArtifactRoot` delegation, repo-paths rooted fixture, regenerated checksums. No `issues/` files on the branch. Debate artifacts absent as expected (`debate: no`).

## Findings

None.

## Verification evidence

- Done-criterion 1: `validateWorkspaceArtifactRoot` now resolves via `repoRelativePath(resolveRepoPathField(value))` with the same exact-or-descendant check and byte-identical diagnostics. Spot-checked 11 inputs against a sandboxed workspace (`website`): `website`, `/website/`, `website/future`, `/website/future` (workspace root absent on disk) all ACCEPT; `site/`, `websites/x`, `.`, `/etc/passwd`, `/.spec/x` all REJECT — identical to the old predicate's verdicts. `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 248 pass, 0 fail, test file untouched.
- Done-criterion 1 fixture: repo-paths verify-fixtures asserts `/website/dist/` → `<sandbox>/website/dist` under `CLAUDE_PROJECT_DIR` and `/other/dist/` → filesystem root as negative control. `bun run validators:verify-repo-paths-fixtures` → `repo-path fixtures passed`.
- Done-criterion 2: `writeJsonReport` throws `report path /tmp/rr-log.json must not equal log path /tmp/rr-log.json` on equal paths; writes `<log>.image-coverage.json` / `<log>.mockup-coverage.json` and leaves `log_path` absent — verified by direct invocation and by both fixture suites (image-slot 29 PASS, mockup 20 PASS), which now assert report-exists + log-absent including the halt path.
- Done-criterion 3: `bun run hooks:selftest` → 1489 pass / 0 fail; `bun run hooks:parity` → 36 pass / 0 fail; `bun run contracts:verify` → `contracts: ok` (pre-existing outputs_written warnings on test-audit-backlink-portfolio fixtures, unrelated).
- `checksums.json` diff includes baseline corrections for files left stale by `838a1a5a0`; regenerated output is the correct content for a generated file.
- `hooks:typecheck` fails `tsc: command not found` identically on the clean base — pre-existing environment gap, not introduced here.

## Verdict

ready

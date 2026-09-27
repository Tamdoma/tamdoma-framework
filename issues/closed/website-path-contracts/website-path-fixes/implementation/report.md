# Implementation report: website-path-fixes

Base: e1239972329b38c00aa8e99f4e6366e7cafcad5c
Head: 240e9b854 (website-path-fixes: workspace infrastructure lane and allocator .spec resolution)

## Changed files and reasons

- `.claude/hooks/validation/validate-spec-path.ts`: added `infrastructure` to `SpecPatternFamily` and one `infrastructure/deploy\.yaml` entry in `buildWorkspaceOutputPatterns` (D1, D2, C1).
- `.claude/hooks/tests/validate-spec-path.test.ts`: four cases driving the real `validateSpecPath` on a temp project root — valid deploy.yaml with no advisory, unknown-lane advisory, traversal rejection, shared-infrastructure protection (C1, C2).
- `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts`: `.spec`-form inputs (regex `/^\/?\.spec(?:\/|$)/`) resolve via shared `resolveRepoPathField`; all other paths keep `resolve()` (D3, D5, C3-C5).
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`: three new cases (`allocate-spec-leading-slash-repo-root`, `allocate-spec-slashless-equivalent`, `allocate-absolute-path-unchanged`) spawning the real script with temp-root env (C3-C5).

## Commands run with results

Worker 1 (brief-1):
- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts` before fix: 6 pass, 1 fail (criterion-1 case failed on advisory as required).
- Same after fix: 7 pass, 0 fail.
- Gate `bun run hooks:parity && bun run contracts:verify`: parity 17 pass / 0 fail; `contracts: ok`.

Worker 2 (brief-2):
- `bun run test:audit-design-impeccable` test-only: 2 new spec cases FAIL (fail-first), absolute-path case PASS.
- Same after fix: all 22 cases PASS. Neither `/.spec` nor worktree `.spec` leak exists afterward.
- Gate: parity 17/0; `contracts: ok`; `hooks:typecheck` clean; direct `tsc --strict` on both edited skill files exit 0.

B full suite after final worker:
- `bun run hooks:verify`: PASS (typecheck, state-fixtures typecheck, selftest, parity 17/0, library scan, mojibake scan, image-prop-wiring).
- `bun run contracts:verify`: `contracts: ok` (warnings only, pre-existing in untouched `test-audit-backlink-portfolio` subroutine docs).
- `bun run test:audit-design-impeccable`: all PASS including the 3 new cases and all pre-existing allocator cases unchanged.
- `ls /.spec`: absent, no filesystem-root leak.

## Known limitations

- The lane matches only `infrastructure/deploy.yaml` exactly; other files under `infrastructure/` still get an unmatched-lane advisory (per plan).
- The allocator has no containment check; the shared resolver does not provide one (design-excluded, preserved from plan).

## Unverified criteria

None. C1-C6 all verified.

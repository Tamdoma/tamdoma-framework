# Review B: website-path-fixes

Base: e1239972329b38c00aa8e99f4e6366e7cafcad5c
Reviewed head: 240e9b854
Scope: full initial diff (4 files). No AREA.md in diff; no peer review read (blind).

## Decisions vs diff

- D1: one `infrastructure/deploy\.yaml` entry in `buildWorkspaceOutputPatterns`, scope workspace. Present.
- D2: `infrastructure` added to `SpecPatternFamily`; `FRAMEWORK_OWNED_FAMILIES` and `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT` untouched (verified by grep). Writes stay allowed.
- D3: `allocateRunDir` branches `.spec`-form inputs (regex `/^\/?\.spec(?:\/|$)/` on backslash-normalized input) to `resolveRepoPathField` imported from `../../../hooks/infrastructure/paths`; all other paths keep `resolve()`. Present.
- D4: validator cases in `validate-spec-path.test.ts` via `createTempProjectRoot` + real `validateSpecPath`; allocator cases in `run-fixtures.ts` spawning the real script with temp-root env. Present.
- D5: no containment check; non-`.spec` path handling byte-identical. Present.
- D6: verification commands all pass (own runs below plus report evidence).

## Criteria vs tests

- C1: `workspace infrastructure deploy.yaml is a valid lane with no advisory` drives the real validator, asserts allowed + advisory undefined. Covered.
- C2: unknown-lane advisory, traversal rejection, shared-infrastructure protection (rogue blocked, malformed blocked, allowlisted allowed) cases. Covered.
- C3: `allocate-spec-leading-slash-repo-root` spawns with temp resolver root, asserts run dir under temp root and `resolve('/.spec/...')` absent. Covered; `ls /.spec` absent after my own run.
- C4: `allocate-spec-slashless-equivalent` asserts identical run dirs. Covered.
- C5: `allocate-absolute-path-unchanged` plus all pre-existing allocator cases pass unchanged. Covered.
- C6: report shows `hooks:verify`, `contracts:verify` (`contracts: ok`), and the audit runner green; my own targeted reruns confirm.

No mocks of the unit under test: validator cases call the real `validateSpecPath`; allocator cases spawn the real script. No wording assertions beyond literal paths/exit codes.

## Design exclusions

No producer doc edits (diff touches none; verified empty diff for dev-cf-workers-deploy and workspaces). No second resolver (shared import used). No containment check. No path move.

## Docs

No doc page enumerates the workspace lanes; the lane catalog is rendered at runtime from the pattern list. One line: no documented behavior changed.

## Findings

- N1 (Nit): `run-fixtures.ts` hardcodes the `'TAMDOMA_TEST_SPEC_ROOT'` string with a comment naming its source instead of importing `TEST_SPEC_ROOT_ENV`. Reason: a rename of the exported constant would silently desync the test env. Test-only, commented, no behavior impact.

## Verification evidence (own runs at reviewed head)

- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts`: 7 pass, 0 fail.
- `bun run test:audit-design-impeccable`: 33 PASS, 0 FAIL; the 3 new allocator cases PASS.
- `ls /.spec`: absent.

## Verdict

nits

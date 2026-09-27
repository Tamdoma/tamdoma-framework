# Review A: website-path-fixes

Base: e1239972329b38c00aa8e99f4e6366e7cafcad5c
Reviewed head: 240e9b854 (website-path-fixes: workspace infrastructure lane and allocator .spec resolution)
Debate: no — no positions/rebuttal artifacts, expected.

## Findings

None.

## Criterion check

- C1: New `infrastructure/deploy\.yaml` entry in `buildWorkspaceOutputPatterns` (validate-spec-path.ts:186-189) with `SpecPatternFamily` member `infrastructure`, not in `FRAMEWORK_OWNED_FAMILIES` or `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`. Test case `workspace infrastructure deploy.yaml is a valid lane with no advisory` drives real `validateSpecPath` on a temp root; passes.
- C2: Three negative cases present and pass: `unknown-lane` still returns `allowed: true` + `Unmatched .spec/ path` advisory; traversal `../orchestrator/state.md` blocked on the `..` segment; shared-infrastructure protection intact (rogue + trailing-slash blocked as `control-plane` framework-owned, `deploy-accounts.yaml` allowlisted pass).
- C3: `allocateRunDir` routes `/^\/?\.spec(?:\/|$)/` inputs through `resolveRepoPathField` (allocate-run-dir.ts:46-49); the resolver joins onto `specBaseDir()`, which honors `TAMDOMA_TEST_SPEC_ROOT`/`CLAUDE_PROJECT_DIR` in the spawned child. `allocate-spec-leading-slash-repo-root` asserts run dir under temp root and `!existsSync(resolve('/.spec/...'))`; passes.
- C4: `allocate-spec-slashless-equivalent` asserts identical stdout for `/.spec/...` and `.spec/...`; `resolveRepoPathField` strips `^\/+` before segmenting, so both land in `specBaseDir()`. Passes.
- C5: Non-`.spec` absolute path keeps `resolve(deliverableDir)`; `allocate-absolute-path-unchanged` passes and all 9 pre-existing allocator cases pass unchanged. D5 holds: `resolve()` branch is byte-identical.
- C6: All gates green (below). Detection regex copied verbatim from handoff.ts:40 per D3; import path `../../../hooks/infrastructure/paths` correct (paths.ts re-exports `resolveRepoPathField`).

## Verification evidence (rerun in worktree)

- `bun run hooks:typecheck`: clean, exit 0.
- `bun run hooks:verify`: PASS (typecheck, selftest, parity 17/0, context-loading scan, mojibake scan, image-prop-wiring).
- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts`: 7 pass, 0 fail.
- `bun run test:audit-design-impeccable`: 33 PASS including `allocate-spec-leading-slash-repo-root`, `allocate-spec-slashless-equivalent`, `allocate-absolute-path-unchanged`; 0 fail.
- `ls -d /.spec`: absent — no filesystem-root leak.
- `validate-handoff-schema.ts:299` uses `specPathFamily` only to test `!== 'context'`; the new `infrastructure` family cannot alter its outcome.
- No AREA.md files in diff. Producer docs unchanged per design exclusion; documented path `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` (dev-cf-workers-deploy SKILL.md:31,170) now matches a real lane. test-audit-design-impeccable SKILL.md:74 still accurate — `<deliverable_dir>` arg behavior extended, not contradicted.

## Verdict

ready

## Merge evidence (slot A)

- Worktree clean; `git fetch origin` → `origin/main` at e12399723, rebase no-op (branch already based on remote head).
- AKROGON_BASE post-rebase refresh: e1239972329b38c00aa8e99f4e6366e7cafcad5c (unchanged).
- Checks rerun at 240e9b854: `hooks:parity` 17/0; `contracts:verify` ok (pre-existing warnings in untouched test-audit-backlink-portfolio subroutines); `hooks:selftest` 1734/0. Earlier in this session: `hooks:typecheck` clean, `test:audit-design-impeccable` 33/0, `validate-spec-path.test.ts` 7/0.
- Push: `git push origin HEAD:main` → e12399723..240e9b854 fast-forward; verified `merge-base --is-ancestor 240e9b854 origin/main`.
- Rebase head A recorded for later re-check: 240e9b854.

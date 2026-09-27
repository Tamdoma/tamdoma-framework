# Brief: website-path-fixes

## What
Two path contract fixes.
1. `.claude/hooks/validation/validate-spec-path.ts` recognizes `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` as a valid workspace path, so writing it raises no unmatched-lane advisory.
2. `.claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts` resolves a `.spec/...` or `/.spec/...` deliverable path onto the repo root with the shared `resolveRepoPathField` from `.claude/hooks/infrastructure/paths.ts`, the rule handoff.ts:34-35 applies, instead of treating `/.spec/...` as a filesystem-root path.

## Why
Five producers document `infrastructure/deploy.yaml` (local-business-website.md:930, national-brand-website.md:1035, ecommerce-website.md:1017, advertising-landing-page.md:803, dev-cf-workers-deploy/SKILL.md:31,170), but the workspace pattern list has no entry for it (validate-spec-path.ts:156-226). allocate-run-dir.ts:45 calls `resolve(deliverableDir)`, which treats `/.spec/...` as OS-absolute, while the handoff resolver joins it onto the repo root.

## Done-criteria
1. (B) Writing `.spec/workspaces/<ws>/infrastructure/deploy.yaml` produces no advisory. A test drives the real validator.
2. (B) A path under an unknown workspace lane still produces the unmatched-lane advisory, a traversal path is still rejected, and protected shared infrastructure paths are still protected. Tests cover each.
3. `allocateRunDir('/.spec/workspaces/<ws>/<deliverable>', phase)` creates the run dir under the repo root. A test runs it with a temp repo as the resolver root and asserts nothing is created at the filesystem root.
4. `.spec/...` without a leading slash resolves to the same directory as its leading-slash form.
5. (B) A real absolute path that is not a `.spec` path keeps today's behavior. The existing allocator tests (test-audit-design-impeccable/test/run-fixtures.ts:311-325) pass unchanged.
6. `bun run hooks:typecheck` and `bun run hooks:verify` pass, and the test-audit-design-impeccable tests pass.

## Needs
None.

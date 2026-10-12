# Worker report — root-influence U2

Commit: 13a660b772e18a134370e9032c3d17b12b69ee88

Changed files and reasons:
- .claude/skills/_shared/libraries/repo-paths/index.ts — added gitToplevel() helper (git rev-parse --show-toplevel + realpath, null on non-zero exit or ENOENT) and the refusal inside the CLAUDE_PROJECT_DIR branch of detectRepoRoot: throws naming the env value and the cwd toplevel only when both resolve to different real checkouts; both-null, either-null, or equal keep the previous env-wins fallback chain. Signature, cache fields and walkUpFind order untouched.
- .claude/hooks/tests/repo-paths.test.ts — NEW, 6 child-process cases over the env/cwd matrix (foreign git root refused naming both paths; two-foreign-roots refused; equal env; unset env; non-git env dir; env = subdirectory of cwd checkout). Every temp dir removed in finally.
- .claude/hooks/tests/git-ops.test.ts — process.chdir(tmpDir) after the CLAUDE_PROJECT_DIR pin (orig cwd restored in afterAll) so in-process repoRoot() calls satisfy the new both-git rule; no expectation changed.
- .claude/hooks/tests/step-commit.test.ts — same process.chdir adaptation; no expectation changed.

Tests run:
- bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts — RED against unmodified source: "env naming a different git checkout is refused" and "two foreign git roots: env root vs cwd root is refused" failed (exit 0, env dir returned verbatim); the other 4 cases passed. After the source change: 6 pass / 0 fail.
- bun test --isolate ./.claude/hooks/tests/git-ops.test.ts — 11 pass / 0 fail.
- bun test --isolate ./.claude/hooks/tests/step-commit.test.ts — 14 pass / 0 fail.
- bun run hooks:typecheck — exit 0.
- Section-7 gate: AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf ... bun install --frozen-lockfile (under flock) && bun run hooks:parity (23 pass / 0 fail) && bun run contracts:verify (contracts: ok; pre-existing warnings on unrelated fixture files).

Known limitations:
- gitToplevel spawns git only on the first detectRepoRoot call per process (result is cached), so per-process cost is at most two rev-parse spawns.
- The refusal compares realpaths of the two toplevels; on case-insensitive filesystems a case-only path difference would still be treated as different checkouts (upstream behavior, not introduced here).

Unverified criteria: none

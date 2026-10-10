# Fork notes: outside inputs, slot A, 2026-10-10

## Inputs reaching a leaf check from outside its worktree
1. Environment: seats inherit the herdr server's env plus four akrogon vars (next.ts:405-414: AKROGON_BASE, GIT_EDITOR, TMPDIR, NODE_DISABLE_COMPILE_CACHE). Merge-turn checks inherit the env of whoever ran `akrogon next`. So PATH, NODE_PATH, BUN_OPTIONS, XDG_CACHE_HOME, CLAUDE_PROJECT_DIR, CI, NODE_ENV, CHROME_PATH and token vars differ by caller. Framework code reads 40+ env names (grep process.env, 2026-10-10: CLAUDE_PROJECT_DIR 145 sites, TAMDOMA_TEST_SPEC_ROOT 112, PATH 92, NODE_ENV 28, BUN_OPTIONS 4, CI 10).
2. `.env`: symlink to root .env (next.ts:311-333). A root edit changes every leaf at once.
3. Fixture links: tests link `.claude` and `node_modules` from `repoRoot = resolve(import.meta.dir, '../../..')` (website-rewrite.test.ts:24,192-193; client-voice-spine.test.ts:105,921). That is the worktree's own tree, so inside the boundary. Not an outside input.
4. Cache identity: XDG_CACHE_HOME vs BUN_INSTALL_CACHE_DIR picks the Bun cache (install-sharing).
5. Host tools: chrome, ffmpeg (now refused outside package), git, bun version.

## Pick: one akrogon-built env for every check, from a declared list
akrogon runs `setup`, `checks` and `merge_checks` with an env it builds, not the caller's: a fixed base (HOME, PATH from config, TMPDIR, cache pins, LANG) plus names listed in issues/config.yaml `env:`. Everything else is absent. Seats get the same base in their tab. Reason: the caller's env is the inflow for the whole class, so building the env removes it for every variable at once, including ones nobody has found yet. A missing needed variable fails loudly with its name. Cost: one env builder used by the existing check runner and seat placement, and a one-time list of needed names.
- .env: keep the link as a declared input. Record its content hash in check evidence so a changed .env is visible. Copying at creation goes stale for credentials.

## Rejected
- F6b narrow the guarantee in writing: leaves the inflow.
- Per-variable scrubbing (unset NODE_PATH, FFMPEG_BIN...): one case at a time.
- Container or namespace: rejected in boundary.

## Pitfalls
- Hooks and tests that need a token: listed in `env:`, values from the declared holder.
- PATH must still find bun and git: config sets it explicitly.

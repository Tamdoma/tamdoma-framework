# Outside inputs

## Question
Q1. Root .env symlink, inherited PATH/NODE_PATH and fixture links back to the checkout: capture declared inputs per run and allow named outside tools only (F6a), or keep them live and narrow the guarantee in writing (F6b)?

### Carries
- install-sharing Taken 2a: cache identity is pinned explicitly at every installing entry point (XDG_CACHE_HOME vs BUN_INSTALL_CACHE_DIR; orphan ~/.bun/install/cache 1.3 GB). Taken boundary 1a/2a, binary-boundary 1a (FFMPEG_BIN, NODE_PATH refused at binaryPath), migration 1a (.env link recreated by dispatch).
- akrogon next.ts:311-330, slots/map-B.md E8, M6. Depends on boundary Q1.

## Findings
Sources: slots/inputs-{A,B,C}.md, inputs-merged.md, inputs-rebuttal-{B,C}.md (2026-10-10).
- Inputs from outside a leaf: root `.env` via absolute symlink (next.ts:309-333), read by Bun auto-load, dotenv in profiles.ts (env_file resolved against repoRoot, profiles.ts:24-28, so inside the leaf once the link is a file), and direct process.env reads. Inherited env: herdr daemon env plus four akrogon vars (next.ts:405-416), `herdr tab create --env` adds and never clears, shell.ts:23-28 spawns with no env. Resolver vars honoured when set: NODE_PATH, BUN_OPTIONS, BUN_INSTALL_CACHE_DIR, FFMPEG_BIN, CHROME_PATH, CDP_BROWSER_BINARY. CLAUDE_PROJECT_DIR 145 reads, preferred over cwd by detectRepoRoot. Home files: ~/.npmrc, global bunfig (absent today), git global config, dead `core.hookspath`. PATH tools: bun /usr/bin 1.4.2 (pacman), node mise latest, blepsis, chromium, ffmpeg, git (A,B,C).
- Fixture links are inside the boundary: all 20 symlinkSync sites target repoRoot from import.meta.dir (A,B,C).
- withSetup (config.ts:256-267) emits `flock ... sh -c <setup> && sh -c <cmd>` and returns early with no setup, so an env prefix covers only the first half; the whole compound must run inside the constructed env, also when setup is absent (B F2, C R1).
- Needed base names: HOME (without it bun puts a cache inside the worktree, C probe), XDG_CACHE_HOME, TMPDIR, AKROGON_BASE (test_changed requires it), NODE_DISABLE_COMPILE_CACHE, declared PATH (C R2). With HOME back, home config files stay readable, so `env -i` closes the inherited-env channel only (B F7, C R2).
- `bun run` prepends node_modules/.bin itself under a minimal PATH (C probe), so project bins need not be on PATH (C R4).
- Seats can run checks without the wrapper (check-issue:33, :63), so the boundary guard still asserts resolver vars unset (C R3).
- Per-leaf `.env` written at dispatch is reused while a tab is live (next.ts:356-367), so one generation per dispatch (C R6). B F3 holds that a per-run holder is stricter.
- No secret-value hashes in evidence; record names and the capture generation (B F5, C R5).
- The secret-env validator has no per-check name table; the `env:` list comes from actual consumers (B F6).

## Taken
- 1a: akrogon runs the whole check command (lock, setup and check, also with no setup, plus advisory) inside a constructed env: base names HOME, declared PATH, TMPDIR, AKROGON_BASE, XDG_CACHE_HOME, NODE_DISABLE_COMPILE_CACHE, plus names declared in issues/config.yaml `env:`. The boundary guard also refuses when NODE_PATH, BUN_OPTIONS, BUN_INSTALL_CACHE_DIR, FFMPEG_BIN, CHROME_PATH or CDP_BROWSER_BINARY is set, or a global bunfig exists, catching hand runs. Seats keep the operator's PATH. detectRepoRoot refuses when CLAUDE_PROJECT_DIR differs from cwd's git toplevel. The `env:` list comes from actual check consumers. Operator, 2026-10-10.
- 2a: dispatch writes a real leaf `.env` (mode 0600) with the declared names copied from the root `.env`, replacing the symlink; rewritten at each new dispatch, reused while a tab is live, removed with the worktree. Evidence records names and the dispatch generation, never values or value-derived hashes. Env values that are file paths are declared as named outside inputs. Operator, 2026-10-10.
- 3a: declared tools resolved at dispatch; path and version recorded in each merge attempt record. Tools stay an allowed named input (boundary 1a). Operator, 2026-10-10.
- Foreclosed: 1b, 2b per-run capture, 2c link, 3b version pin.

## Leaf-writing note 2026-10-10
- leaf-env-file refuses dispatch when a declared `env:` name is missing from the root `.env`, naming it. This is the failure branch of 2a ("declared names copied from the root .env") and matches the linkEnv refusals (next.ts:309-333) (C). B disagrees: an optional key would stop unrelated checks. Resolution: a name is declared only when checks need it.

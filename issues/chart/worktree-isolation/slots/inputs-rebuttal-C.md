# Inputs rebuttal, slot C, 2026-10-10

Disagreements only. T2 probes run today in session scratch, deleted after.

## A's merge note: `env -i` prefix on the printed check command

R1 The prefix as described covers half the command. withSetup emits `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c <setup> && sh -c <cmd>` (T3 akrogon config.ts:259-260). A prefix `env -i ... flock ...` binds to the first simple command only. The `&& sh -c <cmd>` half runs in the seat's inherited env, which is exactly the half that matters. The constructed env has to wrap the whole compound (`env -i ... sh -c 'flock ... && sh -c ...'`), so this is a change to wrap(), not a prefix on the printed string.

R2 "Declared non-secret names" must include HOME, PATH, TMPDIR, AKROGON_BASE, XDG_CACHE_HOME, NODE_DISABLE_COMPILE_CACHE, or the check breaks or escapes the leaf:
- No HOME: `bun pm cache` resolves to `<project>/node_modules/.bun-cache` (T2 probe, env -i PATH only). Setup's install then builds a private cache inside the worktree, defeating install-sharing 2a. With HOME and XDG_CACHE_HOME set it resolves to `~/.cache/.bun/install/cache` (same probe). ~/.npmrc auth is not the reason: bun.lock resolves every entry at registry.npmjs.org (T2 grep, no other host).
- No TMPDIR: spec-sandbox-preload.ts:6 mkdtemp under os.tmpdir() lands in /tmp, against check-issue:18 (T3).
- No AKROGON_BASE: test_changed is `: "${AKROGON_BASE:?...}" && bun test` (T3 init-akrogon:55), red before it runs.
Once HOME is back, the home channel (I4: ~/.npmrc, ~/.bunfig.toml, git global config, ~/.claude) is back too. `env -i` closes the process-env channel only, and only for the inherited part of it. Accept the prefix with that allowlist, not as the thing that closes I4.

R3 The guard stays. akrogon prints the command (config.ts:296 effectiveConfig), the seat runs it; check-issue:33 and :63 already have seats composing the flock prefix by hand for proofs and base reruns. A run that drops the wrapper inherits the seat env and still counts as the seat's reported result. The 2a guard asserting NODE_PATH, BUN_OPTIONS, BUN_INSTALL_CACHE_DIR, FFMPEG_BIN, CHROME_PATH, CDP_BROWSER_BINARY unset is the only thing that fails such a run. It costs one line per check and no spawn code.

## Where slots differ

R4 Point 3, B "keep project-local bins". Not a requirement on the constructed PATH. `bun run <script>` prepends node_modules/.bin itself: under `env -i PATH=/usr/bin`, a script calling a bin that exists only in node_modules/.bin ran (T2 probe). Declared tools resolved to absolute paths (C) is sufficient; adding the project bin dir to PATH would re-admit any leaf-installed binary as an undeclared input.

R5 Point 4. Concede B O7: drop the value hash. The per-leaf .env is written at dispatch, so the attempt record already carries a capture generation for free (the dispatch that wrote it, plus the names written). No new field.

R6 Pitfall "concurrent runs sharing one leaf .env" (B R2). Does not arise under the C placement: the file is rewritten only at dispatch, and dispatch for a leaf with a live tab reuses it instead of rewriting (next.ts:356-367, T3). Two seats on one leaf read the same file within one generation. Drop or mark resolved.

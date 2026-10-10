# Outside inputs merged notes, 2026-10-10

Sources: slots/inputs-{A,B,C}.md.

## Inventory (A,B,C)
- I1 root `.env` via absolute symlink (next.ts:309-333). 24-25 names: credentials, routing, config, and paths to files (EMDASH_FLEET_FILE, SEO_SPIDER_SSH_KEY_PATH) (B E4, C). Bun auto-loads `.env` from cwd (B E6), plus dotenv in profiles.ts and direct process.env reads (C).
- I2 inherited process env: seats get the herdr daemon env plus four akrogon vars (next.ts:405-416). `herdr tab create --env` adds, never clears (C). shell.ts:23-28 spawns with no env, so children inherit (B E3). Resolver vars honoured when set: NODE_PATH, BUN_OPTIONS, BUN_INSTALL_CACHE_DIR, FFMPEG_BIN, CHROME_PATH, CDP_BROWSER_BINARY (A,B,C).
- I3 CLAUDE_PROJECT_DIR, 145 reads; detectRepoRoot prefers it over cwd, so a hand run from a root session reads root state (C, A).
- I4 home and system files: ~/.npmrc registry auth, global bunfig, git global config, dead local `core.hookspath` (C), Claude settings.
- I5 PATH tools: bun /usr/bin 1.4.2, node mise latest, blepsis, chromium, ffmpeg, git (C).
- Fixture links are not outside inputs: all 20 symlinkSync sites link to repoRoot from import.meta.dir, the running worktree (A,B,C). Writers through those links are a separate audit (B R6).
- Out of scope of a filesystem guarantee: network services, time, ports (B I10, C I6).

## Pick (A,B,C): F6a, akrogon builds what a check receives instead of inheriting it
Where slots differ:
1. **Where the env is built.** A: one env for setup, checks and seats. B: at the check launch boundary, never `...process.env`, setup and children included. C: inside the check wrapper (withSetup, config.ts:256-268) so the seat keeps the operator's PATH for hand tools; plus the 2a guard asserts resolver vars absent at every check (C part 3).
   - A, merge note: withSetup prints a shell command the seat runs. Prefixing it with `env -i` plus declared non-secret names gives a constructed env for setup, check and every child with no new spawn code; secrets reach Bun processes from the leaf `.env` file, not argv. The guard list in C part 3 then becomes unnecessary for the env channel, since nothing undeclared survives `env -i`.
2. **.env.** C: per-leaf file written at dispatch with declared names only (`env:` in issues/config.yaml), copied from root, mode 0600, no symlink; rewritten each dispatch. B: private per-run capture holder, root edits reach only a new run. A: keep the link, record a content hash (A withdraws: B O7 no secret-derived digests, and the link keeps the live inflow).
3. **PATH.** C: declared tools resolved to absolute paths at dispatch, path and version recorded in the attempt record. B: declared search path, keep project-local bins. A: PATH from config.
4. **Evidence of inputs.** C: name plus value hash in the attempt. B: names and a capture generation only, no hashes of secrets.

## Rejected (A,B,C)
F6b narrowing in writing; copying the whole env or whole .env; `env -i` for the seat itself (breaks herdr and Claude auth) (B O4, C); containers (boundary 2b); per-variable scrubbing alone (A).

## Pitfalls
- Paths inside env values point at mutable root files (B R3): declared as named external inputs, or captured.
- `.env` copy goes stale on key rotation (C P2): rewritten each dispatch.
- Constructed PATH breaks hand tools (C P3): applied in the check wrapper only.
- CLAUDE_PROJECT_DIR from a root session (C P4): detectRepoRoot refuses when it differs from cwd's git toplevel.
- Tool drift (C P5, Q-e): record versions, or pin in repo.
- Dead core.hookspath becomes live (C P6).
- Concurrent runs sharing one leaf .env (B R2).
- Live-service checks cannot be pinned (C Q-b).

## Open questions
- Which root names each check reads; derive the `env:` list from the validator table (B Q3, C Q-a).
- Pin toolchain or record drift (C Q-e).

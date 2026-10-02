# Install contract

## Question
Q1: What does blepsis install and expose: the command agents and the framework call, the links into skills folders, what happens to stale `browser-core` copies, and where its runtime state (dedicated profile) lives after the rename?

### Carries
- standalone Taken (chart/browser-core-path/forks/standalone.md).
- Link precedent: akrogon install links into `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.pi/agent/skills`, stops on conflicts and prints removal commands.
- L4 dedicated profile (issues/closed/browser-core-runtime/dedicated-profile/design.md:6,9-10). Runtime dir today `~/.tamdoma/browser-core/runtime`.
- Consumer: chart/browser-core-path/forks/framework-link.md.

## Findings
Round 1 (2026-10-01), full text in slots/install-contract-merged.md, B rebuttal folded in.
- practitioner · vercel-labs/agent-browser (github.com/vercel-labs/agent-browser), badlogic/pi-skills README, vercel-labs/skills installer.ts:388-431, read 2026-10-01 · one CLI on PATH with state in its own home dir. pi-skills shows checkout symlinks for Claude and clones for Pi and Codex. vercel-labs/skills copies into a canonical dir · direct checkout links kept, copied installs rejected (A,B).
- better-than-training · akrogon/src/install.ts:11-49, Claude, Codex and Pi skill docs, Pi loader skills.ts:235-259,421-448, read 2026-10-01 · links work on all four roots on paper, akrogon's rm lines are not an ownership check · install checks all five targets before writing, fresh-session proof stays in Fog (A,B).
- better-than-training · .claude/browser-core/scripts/browser-core.mjs:437-439 · the direct-run guard fails through a `blepsis` link with no suffix · entry must be symlink-safe (B).
- better-than-training · cdp-core.mjs:67,247, runtime inventory 2026-10-01 · runtime holds the live profile, a pin pointing at a worktree adapter, 119 render dirs, overrides BROWSER_CORE_RUNTIME_DIR and CDP_PROFILE_DIR · a move needs Chrome stopped and fresh pin files (A,B).
- operator · issues/closed/browser-core-runtime/dedicated-profile/design.md · no empty-profile fallback · a failed move must error, not start blank (B).
- Disagreement settled in merge: render dirs move unchanged (B) rather than being dropped (A). Old-copy removal split into 2a operator runs printed lines (A) and 2b cutover deletes after checks (B).

## Operator answers
Round 1, 2026-10-01 (verbatim): "1a <- but it needs to be wrapped in a shortcut: "blepsis install". | 2a | 3a | 4a |"

## Taken
Operator 2026-10-01: 1a as `blepsis install`, 2a, 3a, 4a. Shape checked by B (slots/install-shape-check-B.md), both fixes applied.
- S1. The clone root holds an executable `blepsis` file (node shebang, works through a symlink). Install is a subcommand of the one CLI.
- S2. First run from a fresh clone is `./blepsis install`. Later runs are `blepsis install`, which does nothing when the links are already correct.
- S3. `blepsis install` checks all five targets before writing anything. It links `~/.local/bin/blepsis` to `<clone>/blepsis` and the four skill roots to the clone root. It stops on any conflict (a real dir, a broken link, or a link to another clone) and reports when `~/.local/bin` is missing from PATH.
- S4. After a check that the new CLI runs, it compares the old `browser-core` copies in the four skill roots to a known framework commit, names any local additions, and prints `rm -r --` lines. It never deletes anything (2a). (B fix: the copies are only listed for removal once blepsis is shown to work.)
- S5. A separate one-time `blepsis migrate` moves the runtime to `~/.blepsis/runtime`. It runs only when the old Chrome, daemons and renders are stopped. It moves the profile and render dirs unchanged, regenerates the pin, page and port files, refuses an occupied destination, and errors instead of opening an empty profile (3a, B).
- S6. No runtime writes at import time and none from install or migrate checks. Today the engine creates its runtime dir on import (`cdp-core.mjs:67-71`, `browser-core.mjs:33-38`) (B fix).
- S7. `Tamdoma/blepsis` was created private and empty on 2026-10-01 and is cloned at `/home/ivan/Work/infra/blepsis`. It goes public once v1 tests pass (4a).
- S8. package.json declares `"bin": {"blepsis": "./blepsis"}`, so `npm i -g blepsis` gives open-source users the command. `blepsis install` alone creates the skill links. A command link npm already made to this same source counts as correct, not a conflict. `blepsis install` refuses to run from the npx cache, since links into it break when the cache is cleared. No postinstall script. Publishing to npm is not part of v1 (O1, B check: npx cache, npm prefix `~/.local`).

Follow-up 2026-10-01. Operator asked (verbatim): "what do you mean ./blepsis install? why not just make it a default script immediately as a part of the package.?" Options: O1 package.json `bin` plus `blepsis install` putting the command in `~/.local/bin`, O2 npm link only (npm global prefix here is mise's node/26.8.1, lost on Node upgrade).
Operator (verbatim): "o1 do both."
Operator (verbatim): "also, put blepsis into the /infra/ folder, not into /infra/tamdoma/". Clone moved to /home/ivan/Work/infra/blepsis.

## Probe: old-copy fingerprint (2026-10-01)
- Command: for each file under `~/.claude/skills/browser-core` (7 files, no node_modules), `git hash-object <file>` then `git log --all --find-object=<blob> -- .claude/browser-core/<f> .claude/skills/browser-core/<f>` in the framework repo at 946c697ca. Identity: operator's local user, read-only.
- Result: 7 of 7 blobs found in framework history. `~/.codex/skills/browser-core` holds the same 7 paths.
- Proves: matching old copies against framework git blob IDs works for this machine's copies. Does not prove: copies on other machines, or copies made from commits not in this clone's history.
- Cleanup: none needed (no writes).

## Probe: Chrome profile move (2026-10-01)
- Command: a Node script on Google Chrome 153.0.8010.47 (`/usr/bin/google-chrome-stable`, the binary `render.mjs` resolves). It launches headless Chrome with `--user-data-dir=<throwaway>/legacy/browser-profile --remote-debugging-port=0` and sets cookie `probe=kept` on example.com via CDP `Storage.setCookies`. It then runs `Browser.close`, waits for exit, does a `fs.renameSync` to `<throwaway>/new/browser-profile`, relaunches and reads the cookie via `Storage.getCookies`. Identity: the operator's local user. Throwaway dir in the session scratchpad.
- Result:
  - `SingletonLock` links to `omarchy-<chrome pid>` while running and is gone after a clean exit.
  - `DevToolsActivePort` inside the profile moves along and is stale. The first relaunch read the old port and got ECONNREFUSED. It works once that file is removed.
  - The cookie reads `kept` after the move.
  - A crashed probe run left 14 Chrome helper processes holding the dir, so a dead main pid does not mean the profile is free.
- Proves: rename-in-place keeps cookie storage on this Chrome version, the lock link format is `<host>-<pid>`, and the profile's own `DevToolsActivePort` must be dropped on move. Does not prove: the operator's real authenticated sessions survive (encrypted cookies bound to the keyring, server-side session checks).
- Cleanup: throwaway dir removed, `pgrep -f user-data-dir=<throwaway>` empty.

## Probe: harness skill discovery through symlinks (2026-10-01)
- Command: a throwaway skill dir `zzprobe-blepsis` (SKILL.md only) in the scratchpad, symlinked into `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills` and `~/.pi/agent/skills`. Then one fresh non-interactive session each: `claude -p` (2.1.286, haiku), `codex exec --skip-git-repo-check` (0.159.2), `pi -p` (0.99.1), each asked to list skills starting with `zzprobe` and their count. Identity: the operator's logged-in harness accounts.
- Result: Claude "zzprobe-blepsis appears 1 time." Codex "zzprobe-blepsis: 1 occurrence." Pi "zzprobe-blepsis: 1".
- Proves: all three harnesses discover a symlinked skill dir from these roots in a fresh session and show it once, even with Codex linked from both `~/.agents` and `~/.codex`. Does not prove: discovery after the old `browser-core` copies are removed (operator cutover), or other harness versions.
- Cleanup: all four links and the probe dir removed. A count of 0 confirmed.

## Handoff review answers
Operator 2026-10-01 (verbatim): "1a | 2 - if needed | 3 - you do the setup steps. I think I did most of them"
- 1a: env renames to `BLEPSIS_RUNTIME_DIR` and `BLEPSIS_QUIET`.
- 2: debate not needed, so `debate: 'no'`.
- 3: A ran init-akrogon to set checks `test: npm ci && npm test` and `typecheck: npm run typecheck`, then committed `81f5a97 akrogon setup` on blepsis `main` and pushed. `akrogon preflight` exit 0. Neither check can run until core-port adds package.json.

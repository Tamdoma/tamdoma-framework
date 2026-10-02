# install-contract, merged (2026-10-01)

Taken already: command and skill are named `blepsis` (standalone.md:48), so a `blepsis` command on PATH is settled (A Q1 folds into Q1 below) (A,B).

## Facts
- M1. akrogon install links each skill into `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.pi/agent/skills` (`akrogon/src/install.ts:11`), refuses conflicts and prints `rm -r --` lines (`:35-44`). Its printed lines are advice, not an ownership check (`:43`) (A,B).
- M2. Practitioners: vercel-labs/agent-browser keeps one CLI on PATH and state in `~/.agent-browser/` (A). badlogic/pi-skills ships one skill set for Pi, Claude and Codex, with checkout symlinks shown for Claude and separate clones for Pi and Codex. vercel-labs/skills copies into a canonical dir instead, which breaks the live-checkout link the operator wants (B).
- M3. Claude and Codex document symlinked skill dirs. Codex's user root is `~/.agents/skills`. Pi's loader follows dir symlinks and dedupes real paths. None of this is proven on the installed harnesses (B).
- M4. The direct-run guard `.claude/browser-core/scripts/browser-core.mjs:437-439` compares `import.meta.url` with `argv[1]` and falls back to an `.mjs` suffix match. Node resolves symlinks, so a `blepsis` link with no suffix fails that guard. The entry needs a symlink-safe check (B).
- M5. Old copies `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` are real dirs, not links, plus `~/.claude/skills/browser-core-global-skill.zip` (A,B).
- M6. Runtime `~/.tamdoma/browser-core/runtime` (mode 0700): `browser-profile/` with `SingletonLock/Cookie/Socket`, `browser-pin.json`, `pages.json`, `DevToolsActivePort`, 119 `render-*` dirs. The pin's `adapter_path` points at a worktree copy (`issues/worktrees/emdash-content-fixes/...`). Overrides: `BROWSER_CORE_RUNTIME_DIR` (`cdp-core.mjs:67`) and `CDP_PROFILE_DIR` (`:247`). Importing the engine creates the runtime dir (A,B).
- M7. Operator binding: dedicated profile, error on locked or unusable profile, no empty-profile fallback (`issues/closed/browser-core-runtime/dedicated-profile/design.md`) (B).

## Questions
### 1. How does install run?
- 1a (recommended): `node <checkout>/scripts/install.mjs`, no dependencies. Links `~/.local/bin/blepsis` to `scripts/blepsis.mjs` and the four skill roots to the checkout root (one `SKILL.md` with `name: blepsis` at the root). Re-running is a no-op. Moving the checkout means removing or retargeting the old links first, since install refuses links to another checkout (B).
- 1b: an npm script using `npm link` for the command plus the four links. Adds npm's global prefix and bin placement to the contract (B).
- Pitfalls: symlink-safe entry (M4). Check `~/.local/bin` is on PATH and report if not, without editing shell files (A,B). Check all five targets before writing any (B).

### 2. Who removes the old browser-core copies?
- 2a (recommended): install only creates missing links and stops on any conflict, including a broken link or a link to another checkout. It reports the old entries (A,B). A one-time cutover checks blepsis works, compares each old copy against a known framework commit, names any local additions, and prints the `rm -r --` lines for the operator to run (A).
- 2b: same install, but the cutover step deletes the listed old paths itself after the same checks, and stops if it finds local additions (B).
- 2c: install itself deletes the old copies after a content check (A,B).
- Pitfalls: 2b and 2c delete home-folder files without the operator seeing each line (A). Akrogon's printed `rm` lines are not an ownership check, so the content compare must come first (B). Never touch `browser-profile` during copy removal (B).

### 3. Where does runtime state live?
- 3a (recommended): `~/.blepsis/runtime` with `browser-profile/` beneath. On this machine, a one-time move after the old Chrome, daemons and renders are stopped. Move the profile unchanged, regenerate pin, page and port files, refuse an occupied destination. Keep the env overrides (A,B).
- 3b: keep `~/.tamdoma/browser-core/runtime`. No move, but the open-source tool keeps a Tamdoma path and old and new code can fight over one profile (A,B).
- Pitfalls: never move a live profile or copy an old `browser-pin.json`. A missing socket does not prove Chrome stopped. Logins surviving the move need a same-machine check, not an assumption (B). Old `render-*` dirs: A said drop them, B said keep them. Merged: move them unchanged. Deleting them is a separate operator choice (A,B).

## Fog
- G1. Fresh Claude, Codex and Pi sessions each find exactly one `blepsis` skill and stop listing `browser-core` (A,B).
- G2. Other machines with old global copies belong to the consumer side, not this installer (B).
- G3. Profile move proven first on a throwaway profile, then on the real one (B).
- G4. Install proof: link invocation, repeat run, refusal before any write on a conflict (B).

# install-contract, slot A (2026-10-01)

## Facts
- I1. akrogon install (`/home/ivan/Work/infra/akrogon/src/install.ts`, 53 lines) links each `skills/<name>` dir into `.claude/skills`, `.agents/skills`, `.codex/skills`, `.pi/agent/skills` (`:11`), refuses conflicts and prints `rm -r --` lines (`:35-44`). The command is a symlink `~/.local/bin/akrogon -> src/akrogon.ts`.
- I2. Runtime dir `~/.tamdoma/browser-core/runtime` is live (630 MB, used today): `browser-profile/` (dedicated profile with site logins), `browser-pin.json`, `DevToolsActivePort`, `pages.json`, stale `render-*` dirs from 2026-09-13. Override env `BROWSER_CORE_RUNTIME_DIR` (`.claude/browser-core/SKILL.md:115-120`).
- I3. Stale copies `~/.claude/skills/browser-core`, `~/.codex/skills/browser-core` (2026-07-22/09-09) and `~/.claude/skills/browser-core-global-skill.zip`.
- I4. Practitioner: vercel-labs/agent-browser (github.com/vercel-labs/agent-browser, read 2026-10-01) ships one CLI on PATH, keeps state in `~/.agent-browser/`, and serves skill text matching the installed version.

## Questions
### 1. What do agents and the framework run?
- 1a (recommended): a `blepsis` command on PATH (`~/.local/bin/blepsis` linked to the checkout entry), e.g. `blepsis list_tabs`. One spelling everywhere. The framework hook can allow the command word instead of matching file paths, which also shrinks the indirection fork.
- 1b: `node <checkout>/scripts/blepsis.mjs ...` through the skills-folder path. No PATH change, but every caller spells a long path and the hook keeps path matching.
- Pitfalls: 1a needs `~/.local/bin` on PATH in agent shells (akrogon already relies on it).

### 2. Where does runtime state live?
- 2a (recommended): `~/.blepsis/`, and install moves the existing `~/.tamdoma/browser-core/runtime` there once, so the dedicated profile keeps its logins. Matches agent-browser's `~/.agent-browser/`.
- 2b: keep `~/.tamdoma/browser-core/runtime`. No move, but the open-source tool carries a Tamdoma path.
- Pitfalls: move only while no blepsis or browser-core Chrome is running (the pin and port files point at a live browser). Drop the stale `render-*` dirs.

### 3. What happens to the old browser-core copies?
- 3a (recommended): install lists them and prints the `rm -r --` lines, like akrogon conflicts. You run them once.
- 3b: install deletes them itself.
- Pitfalls: 3b deletes home-folder files without you seeing them.

## Fog
- Pi and Codex following symlinked skill dirs (fresh-session check).

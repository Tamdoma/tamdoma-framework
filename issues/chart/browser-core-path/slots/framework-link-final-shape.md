# framework-link: proposed final shape after operator answer (2026-10-03)

## Operator answer, verbatim
"1a | 2a - look up the entire framework for "browser-core" leftovers and for any claude in chrome calls or any "dev-browser" calls. They all need to be removed. | 3 - In case Blepsis isn't installed, allow it to use native claude in chrome browser, but prompt the operator (stopping prompt) to install Blepsis, or say that he will continue using the native claude in chrome | 4a | 5a |"

## Proposed record
- 1a: `blepsis <op>` on PATH everywhere.
- 2a: allow only the `blepsis` command word and skill. Block everything else. Message names `blepsis <op>` and `blepsis install`.
- 2 addition: a sweep removes every framework `browser-core` leftover, claude-in-chrome use and dev-browser use. Inventory at 14cd7b667: claude-in-chrome in 10 files (`.claude/docs/browser-default.md`, `.claude/settings.json:132` matcher to `pretool-web-surface.ts`, `browser-policy.ts:106-107`, `enforcement/rules/variant-builder-no-browser.ts:5,26`, and 6 tests/fixtures). dev-browser has 0 framework references. It is a user skill at `~/.agents/skills/dev-browser` that the skill classifier already blocks (`browser-policy.ts:105`, `:684`). chrome-cdp is in 7 files and allowed as a user browser tool (`browser-policy.ts:106`).
- 3: operator free text above. It replaces A's 3a and B's 3b.
- 4a: the updater removes the deleted folder in consumers.
- 5a: one release switches all references, the replay specs move into the framework and negative fixtures stay.

## Open material questions A proposes for a new fork `fallback-gate` (next round)
- Q2 says remove all claude-in-chrome calls. Q3 keeps claude-in-chrome as the no-blepsis fallback. A's reading: no framework instruction routes to claude-in-chrome. The `mcp__claude-in-chrome__*` hook becomes the gate. With blepsis on PATH it blocks and names blepsis. Without blepsis it stops for the operator.
- Stopping prompt mechanism: PreToolUse `permissionDecision: "ask"` exists (code.claude.com/docs/en/hooks, read 2026-10-03). The docs do not say whether it prompts under bypassPermissions, which akrogon seats use (`akrogon config` harnesses: claude `--dangerously-skip-permissions`). The alternative is deny with a message telling the agent to stop and ask the operator.
- How a "continue with claude-in-chrome" answer lasts: per call, or per session (PostToolUse marker keyed by `session_id`).
- Codex and Pi have no claude-in-chrome, so without blepsis they have no browser and stop.
- Whether chrome-cdp (same class as claude-in-chrome) is removed too.
- profile-rules reshape: L3 (personal profile on explicit request) runs through claude-in-chrome today. Removing it moves L3 to blepsis or drops it.
- Live surface: blepsis is now installed (`~/.local/bin/blepsis`, skill links 18:03). The old `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` are still present.

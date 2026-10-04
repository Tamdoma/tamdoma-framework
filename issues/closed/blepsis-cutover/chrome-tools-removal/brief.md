# Brief: chrome-tools-removal

## What
The framework drops all of its claude-in-chrome and chrome-cdp handling:
- the `mcp__claude-in-chrome__.*` PreToolUse matcher (`.claude/settings.json:132-137`) and `pretool-web-surface.ts`;
- `PERSONAL_BROWSER_MCP_TOOL_PATTERN`, `classifyBrowserToolName` and `USER_BROWSER_SKILLS` in `browser-policy.ts`, and the call in `browser-path-policy.ts`;
- the claude-in-chrome branch of `variant-builder-no-browser`;
- the personal-profile (L3) and user-browser-skill text in `browser-default.md`;
- their tests, fixtures, checksums and syntax-test entries.

After this, the skill name `claude-in-chrome` classifies as unrelated, and `chrome-cdp` is blocked like any other browser-shaped skill. Without blepsis, an interactive agent uses whatever browser tool its harness provides by default. The framework adds no stop, prompt, gate or marker.

## Why
Operator 2026-10-04: "Just ignore the claude in chrome completely then. The default mode should be blepsis, and encourage the installation of it. https://github.com/Tamdoma/blepsis. Otherwise, let it use whatever else is the default." A live probe showed a hook-forced prompt cannot show its reason text, so a gate would not steer the operator anyway.

## Done-criteria
1. (A,B) No framework hook registration, hook, policy rule, enforcement rule or doc outside `issues/`, `learnings/` and `.claude/browser-core/` (deleted by blepsis-link) routes, allows, warns on or instructs claude-in-chrome or chrome-cdp. The only remaining mention is the classifier case that makes the `claude-in-chrome` skill name unrelated, with its fixture.
2. A `mcp__claude-in-chrome__*` tool call triggers no framework hook, and the skill classifier returns unrelated for `claude-in-chrome` and blocked for `chrome-cdp`. Proven by `bun run hooks:selftest`.
3. `variant-builder-no-browser` still blocks Bash for bound and claimed-window variant workers and has no claude-in-chrome branch. Proven by `bun run hooks:selftest`.
4. `browser-default.md` has no personal-profile route and no user-browser-skill allowance. Without blepsis, it says interactive agents use their harness's default browser tool.

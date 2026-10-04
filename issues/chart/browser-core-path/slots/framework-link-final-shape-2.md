# framework-link: revised final shape (2026-10-03)

## Operator answers, verbatim, in order
1. "1a | 2a - look up the entire framework for "browser-core" leftovers and for any claude in chrome calls or any "dev-browser" calls. They all need to be removed. | 3 - In case Blepsis isn't installed, allow it to use native claude in chrome browser, but prompt the operator (stopping prompt) to install Blepsis, or say that he will continue using the native claude in chrome | 4a | 5a |"
2. Correction: "no, don't remove claude in crome, but blepsis should be strongly prefered."
3. "consult with slot B about this as well"

## Proposed record (B final check F1-F3 applied)
- 1a: `blepsis <op>` on PATH is the framework's browser call everywhere.
- 2a: the hook allows the `blepsis` command word and skill and names `blepsis <op>` and `blepsis install` in block messages. Direct script runs of browser-core or blepsis stay blocked. Existing non-browser-core allowances (Playwright install and framework E2E scripts, `browser-policy.ts:82-85`) are unchanged. claude-in-chrome stays available (correction 2). How strongly the hook prefers blepsis over it goes to fork fallback-gate.
- 2 sweep: remove every framework `browser-core` leftover and every dev-browser use. dev-browser has 0 framework references, and the skill classifier already blocks it (`browser-policy.ts:105,684`). claude-in-chrome references stay. Whether rejection fixtures and history records with old names count as leftovers goes to fallback-gate (B F3).
- 3: when blepsis is not installed, claude-in-chrome may be used after a stopping prompt to the operator: install blepsis, or continue with claude-in-chrome. The mechanism goes to fallback-gate.
- 4a: delete upstream, and the updater removes installed-owned tracked paths absent from the incoming release (`run-factory-update.ts:266-283,342-349`). It has no deletion baseline in markerless mode (`:306-310`) and stops on local edits unless overwrite is chosen (`:840-842`). Consumer-only and untracked remnants are reported, not covered (B F2).
- 5a: one release switches every reference, and the replay specs move into the framework.

## New fork fallback-gate: material questions
- Q-a How strong is "strongly preferred" when blepsis IS installed: the claude-in-chrome hook keeps today's WARN with blepsis named, or asks the operator, or allows it only on explicit operator request (today's L3, `browser-default.md:67`).
- Q-b Trigger and absence definition (B F4): framework instructions call blepsis, so an absent command first shows up as a failed Bash call (`command not found`, exit 127). What turns that into the stopping prompt: the connector's instruction, the Bash hook checking PATH, or the claude-in-chrome hook checking PATH. A broken or failing blepsis must not count as "not installed".
- Q-c Stopping prompt and its record (B F5): PreToolUse `permissionDecision: "ask"` (docs do not say it prompts under bypassPermissions, which akrogon claude seats use) vs deny plus the agent asking (AskUserQuestion), and what records the operator's "continue" so it is not self-granted: per call, per session, subagents included or not.
- Q-d Codex and Pi have no claude-in-chrome. Without blepsis they stop and name `blepsis install`.
- Q-e Sweep boundary: keep obsolete-path rejection fixtures and `issues/` history, or remove the old names entirely.
- Q-f chrome-cdp user skill (allowed today, `browser-policy.ts:106`): keep, same as claude-in-chrome, or remove.
- Live: blepsis installed at 18:03 (`~/.local/bin/blepsis`). The old `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` are still present.

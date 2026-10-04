# fallback-gate: slot A (framework 14cd7b667, 2026-10-03)

## Evidence
- claude-in-chrome has one live matcher, `.claude/settings.json:132-137`, which runs `pretool-web-surface.ts`. That hook runs enforcement and today only warns (`pretool-web-surface.ts:38-44`, `browser-policy.ts:688-692`). It does not check for blepsis.
- `browser-default.md:67-70` limits the user-level `chrome-cdp` and `claude-in-chrome` skills to explicit operator requests on the personal tab. That is instruction only.
- Claude Code docs, read 2026-10-03: PreToolUse can return `allow`, `deny`, `ask` or `defer` (code.claude.com/docs/en/hooks). "auto mode still shows you those prompts" forced by a hook (code.claude.com/docs/en/permission-modes, line 150 of the fetched page). `dontAsk` auto-denies anything that would prompt. bypassPermissions "skips permission prompts" except a fixed list. Whether a hook-forced `ask` prompts under bypassPermissions is not stated. PostToolUse fires only after a tool call succeeds. Hook input carries `session_id`.
- akrogon claude seats run with `--dangerously-skip-permissions` (`akrogon config` harnesses). Codex and Pi seats have no claude-in-chrome.
- blepsis is on PATH now (`~/.local/bin/blepsis`). A missing command shows up first as a Bash failure, exit 127.

## Round

This round settles how "blepsis strongly preferred, claude-in-chrome kept" works at runtime. It follows from your framework-link answers.

### 1 · Should one gate handle both cases: blepsis installed, and blepsis missing?

Every framework instruction calls `blepsis`. The only way an agent reaches claude-in-chrome is by choosing it, so the claude-in-chrome hook is the one place to steer.

Research: better-than-training · `settings.json:132-137`, `pretool-web-surface.ts:38-44`, code.claude.com/docs/en/hooks and permission-modes read 2026-10-03 · a hook can force a real operator prompt, and auto mode keeps it · made a single prompt-based gate the default.

- **1a (recommended)** One gate. On a claude-in-chrome call the hook forces an operator prompt (`ask`). The reason text depends on the case. Installed: "blepsis is installed and preferred, allow claude-in-chrome?" Missing: "blepsis is not installed. Install it (`blepsis install`) or allow claude-in-chrome." The connector also tells agents to stop and ask when `blepsis` is not found.
- **1b** Prompt only when blepsis is missing. When it is installed, keep today's warning. Lighter, but "strongly preferred" is then only a message.
- **1c** When blepsis is installed, block claude-in-chrome unless you asked for it in the task. That is close to removal, which you declined.

Pitfalls: a prompt on every click makes claude-in-chrome unusable, so 2 decides how long a yes lasts.

### 2 · How long does your "yes, use claude-in-chrome" last?

- **2a (recommended)** One session. After you approve a call, a PostToolUse hook writes a marker keyed by `session_id`, and later calls in that session pass without asking. Subagents share the session.
- **2b** Every call prompts. Safest, unusable for real browsing.

Pitfalls: in auto and Manual mode, a call that ran means you approved it. That inference is unproven under bypassPermissions, because the docs do not say the prompt appears there.

### 3 · What happens in unattended seats without blepsis?

akrogon claude seats run with `--dangerously-skip-permissions`, and nobody is there to answer. Codex and Pi have no claude-in-chrome at all.

- **3a (recommended)** No fallback in seats. The browser step fails, and the seat reports a blocker naming `blepsis install`. The gate's prompt is for attended sessions only. The hook can tell from `permission_mode` in its input, and it denies under bypassPermissions instead of asking.
- **3b** Seats may fall back to claude-in-chrome on their own. Unattended browsing on your personal Chrome profile.

### 4 · Do "browser-core leftovers" include rejection tests and issue history?

`classifier-cases.json` uses the old names to prove they stay blocked. `issues/` and `learnings/` record past work.

- **4a (recommended)** Keep both. Tests that prove old paths are blocked must name them, and history stays as written.
- **4b** Remove every mention. The policy loses its tests for old paths.

### 5 · Keep chrome-cdp?

chrome-cdp is a user skill like claude-in-chrome, allowed today for operator requests (`browser-policy.ts:106`). You said keep claude-in-chrome. You did not say keep chrome-cdp.

- **5a (recommended)** Block chrome-cdp like dev-browser. One fallback, not two.
- **5b** Keep it under the same gate. The Skill hook then needs the same prompt logic.

Reply `1a 2a 3a 4a 5a`, or a numbered free-text answer.

Optional measurement: does a hook-forced `ask` prompt under `--dangerously-skip-permissions`? About 5 minutes in a scratch folder with a hook that returns `ask`. It matters only if you run attended sessions in bypass mode.

Challenge check
A practitioner could say a session marker written by PostToolUse is weaker than an explicit approval record. In Manual and auto mode the call ran only because you approved it, so the inference holds there.

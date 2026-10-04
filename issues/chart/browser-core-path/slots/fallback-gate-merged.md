# fallback-gate: merged (A: fallback-gate-A.md, B: fallback-gate-B.md), 2026-10-03

### 1 · blepsis installed: what happens on a claude-in-chrome call?
- **1a (A)** Force an operator prompt (hook `ask`) once per session, with the reason "blepsis is installed and preferred".
- **1b (B)** A strong warning naming blepsis. claude-in-chrome stays allowed for explicit operator requests (L3, `browser-default.md:67-70`). No new checkpoint.
- Agreed (A,B): instructions everywhere name blepsis first. 1b is guidance, not enforcement (B). 1a adds a prompt even when you asked for claude-in-chrome yourself (B).

### 2 · blepsis missing: where is the stop triggered?
- **2a (A)** No PATH check in the Bash hook. A `blepsis` call fails (exit 127), and the connector says stop and ask. A claude-in-chrome call goes through the gate. Scripts that spawn blepsis fail loudly and never switch engines.
- **2b (B)** The hook resolves `blepsis` on PATH before classified blepsis calls and before native calls.
- Agreed (A,B): a blepsis that resolves but fails is not "not installed". Exit 127 from an operation is not proof of absence (B).

### 3 · What is the stopping prompt?
- **3a (A)** Hook `ask` (a real Claude Code prompt in Manual and auto mode, code.claude.com/docs/en/permission-modes). Under bypassPermissions, where prompting is undocumented, the hook denies instead.
- **3b (B)** Hook denies, records a pending choice, the agent stops and asks, and only your typed reply through the UserPromptSubmit hook (existing pattern `userprompt-controls.ts:102-132`) unlocks claude-in-chrome.
- Agreed (A,B): either needs a real probe on the actual harness before handoff. The hook has an 8 s budget and cannot wait for a human (`settings.json:137`).

### 4 · How long does "continue with claude-in-chrome" last?
- **4a (A)** The session. A PostToolUse marker after an approved call, keyed by `session_id`. Subagents share it.
- **4b (B)** The current workflow only, for the named agents. B notes this needs a workflow identity and completion signal, and that per-session is more implementable if that is missing.
- B objects that PostToolUse success is not proof of an operator answer. A: under 3a it is, because the call runs only after you approve the prompt.

### 5 · Unattended seats and Codex/Pi without blepsis (A,B agree)
- **5a** No fallback. Stop the browser step and report a blocker naming `blepsis install`.

### 6 · Sweep boundary (A,B agree)
- **6a** Remove browser-core from runtime, instructions, docs, schemas, filenames and scripts. Keep rejection fixtures and `issues/`/`learnings/` history.

### 7 · chrome-cdp (A,B agree)
- **7a** Remove the framework allowance and its instructions. The user's own skill is left untouched. claude-in-chrome is the only fallback.

### 8 · What may the native fallback do? (B, A agrees)
- **8a** Only interactive agent browsing that claude-in-chrome can actually do. Scripted workflows that spawn blepsis (`page-measure.mjs`, `teardown-core.ts`, render ops) stay blocked until blepsis is installed. Acceptance criteria are not lowered.

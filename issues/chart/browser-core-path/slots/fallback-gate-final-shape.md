# fallback-gate: proposed reshape after the 2026-10-04 proof

## Proof result (forks/fallback-gate.md, "Proof 2026-10-04")
- PreToolUse `ask` on `mcp__claude-in-chrome__*` forces a real prompt in auto (v2.1.287) and manual (v2.1.289). Control without the hook: no prompt in auto.
- The prompt shows only the generic dialog "Claude in Chrome wants to read your browser tabs / Allow / Deny". Neither `permissionDecisionReason` nor `systemMessage` is shown.
- Approved call runs and fires PostToolUse (same session_id). Denied with Esc: "Interrupted", no PostToolUse.
- bypassPermissions: hook `deny` blocks, and the agent receives the reason text as "PreToolUse:<tool> hook error: <reason>".

## Problem
Taken 1a/3a assume the operator reads the reason ("blepsis preferred" / "run `blepsis install`"). They do not. The click still gates, but without context.

## Options A proposes for the operator
- **O1 (A recommends) deny once, then ask.** First claude-in-chrome call in a session: hook denies with a reason the agent receives: "Stop. Tell the operator: blepsis is installed and preferred / blepsis is not installed, run `blepsis install`. Retry only if the operator says to continue with claude-in-chrome." The hook records the deny keyed by session_id. Later calls get `ask` (generic dialog) until one is approved, then the 4a PostToolUse session marker lets later calls pass. The message reaches the operator through the agent. The click still requires the operator.
- **O2 keep 1a/3a as taken.** Generic dialog only. Connector tells agents to explain before calling. Message delivery is unenforced.
- **O3 B's earlier 3b.** Hook denies and records a pending choice. Only the operator's typed reply, read by a UserPromptSubmit hook (`userprompt-controls.ts:102-132`), unlocks the session. Strongest proof of intent, but depends on matching the operator's words.

Unchanged: 2a, 4a (session marker from PostToolUse after an approved call), 5a, 6a, 7a, 8a, bypass deny.

# Fallback gate: blepsis preferred, claude-in-chrome kept

## Question
How strongly the framework steers away from claude-in-chrome when blepsis is installed, and how the no-blepsis stopping prompt works: trigger, prompt mechanism, how long a "continue" lasts, unattended seats, sweep boundary, chrome-cdp, and what native fallback may do.

### Carries
- framework-link Taken 2026-10-03, including the operator correction "no, don't remove claude in crome, but blepsis should be strongly prefered."
- L3 personal profile on explicit request (`browser-default.md:67-70`). profile-rules is reshaped by this fork.
- variant-builder-no-browser still takes priority (`enforcement/rules/variant-builder-no-browser.ts:55-81`).

## Findings
See slots/fallback-gate-A.md, slots/fallback-gate-B.md, slots/fallback-gate-merged.md.
- Rebuttal: slots/fallback-gate-rebuttal-B.md. B accepts A 2a when absence comes from command resolution, not from any exit 127.

## Operator answers 2026-10-04 (round 1)
Verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7a | 8a |"

## Taken
- 1a: blepsis installed and claude-in-chrome called → the hook forces a Claude Code approval prompt (`ask`) once per session, with the reason that blepsis is installed and preferred. Foreclosed: B's warning-only 1b.
- 2a: no PATH check in the Bash hook. The connector says stop and ask the operator when `blepsis` does not resolve as a command (not on any exit 127). A claude-in-chrome call goes through the gate. Scripts that spawn blepsis fail loudly and never switch engines. A blepsis that resolves but fails is not "not installed".
- 3a: the stopping prompt is the hook `ask` with the reason "blepsis not installed: deny and run `blepsis install`, or allow claude-in-chrome". Under bypassPermissions the hook denies (no claude-in-chrome there), read from `permission_mode` in hook input. Foreclosed: B's chat-reply gate 3b.
- 4a: approval lasts for the session, subagents included. The marker is written only after a call the gate itself prompted for (PostToolUse, keyed by `session_id`), kept separate from any other state. variant-builder-no-browser still wins.
- 5a: unattended seats, Codex and Pi without blepsis stop and report `blepsis install`.
- 6a: remove browser-core from runtime, instructions, docs, schemas, filenames and scripts. Keep obsolete-path rejection fixtures and `issues/`/`learnings/` history.
- 7a: drop the framework's chrome-cdp allowance and instructions. The user's skill stays installed.
- 8a: the native fallback covers interactive browsing only. Scripted blepsis consumers stay blocked until blepsis is installed, and acceptance criteria are not lowered.
- Required proof before handoff (3a, 1a): a real call in Manual or auto mode showing that a PreToolUse hook `ask` on `mcp__claude-in-chrome__*` prompts the operator and that the approved call then runs, plus a bypassPermissions run showing the deny. Recorded with harness version, date and limits.

## Proof 2026-10-04: hook `ask` on claude-in-chrome
- Setup: throwaway git folder in the session scratchpad. Project `.claude/settings.json` with PreToolUse and PostToolUse hooks on matcher `mcp__claude-in-chrome__.*`, timeout 8. PreToolUse script logs stdin and returns `permissionDecision: "ask"` with a `permissionDecisionReason`, or `deny` when `permission_mode` is `bypassPermissions`. PostToolUse script logs stdin.
- Identity: operator's own Claude Code login (Claude Max), herdr pane split from A's pane. No keys.
- Runs, each calling `mcp__claude-in-chrome__tabs_context_mcp`:
  1. `claude --chrome --permission-mode auto`, v2.1.287. Hook input had `permission_mode: "auto"`. A prompt appeared: "Claude in Chrome wants to read your browser tabs / 1. Allow / 2. Deny (esc)". Allowed. The tool ran (it returned "Browser extension is not connected"). PostToolUse fired with `hook_event_name: PostToolUse` and the same `session_id`.
  2. Control, same session, hook returning nothing: no prompt, the tool ran directly. So the prompt in run 1 came from the hook.
  3. Same session, hook returning `ask` plus top-level `systemMessage`: same generic prompt. Denied with Esc. Result "Interrupted · What should Claude do instead?". PostToolUse did not fire.
  4. `--permission-mode default` (manual), v2.1.289 after auto-update: same generic prompt.
  5. `--dangerously-skip-permissions`: hook input had `permission_mode: "bypassPermissions"`. The hook's deny blocked the call, and the agent received "PreToolUse:mcp__claude-in-chrome__tabs_context_mcp hook error: GATE_PROBE deny in bypass".
- Result: `ask` forces a real prompt in auto and manual mode, an approved call runs and fires PostToolUse, a denied call does not, and the bypass deny works and its reason reaches the agent.
- Finding: the prompt does not show the hook's reason text or `systemMessage` in either mode. The operator sees only the generic Claude in Chrome dialog. The reason appears only in the session transcript log. So 1a/3a as worded ("reason offers deny and run `blepsis install`, or allow") does not reach the operator.
- Cleanup: probe sessions exited, pane closed, scratch folder and its `~/.claude/projects` logs deleted (checked absent).
- Limits: the Chrome extension was not connected, so the runs prove the gate, not a real browsing call. Not tested: `ask` under bypassPermissions (3a denies there), dontAsk, subagent calls, or whether later releases show the reason.

## Round 2 (reopened 2026-10-04)
1a and 3a assumed the operator reads the hook reason. The proof shows they do not. Options and B's check: slots/fallback-gate-final-shape.md, slots/fallback-gate-final-check-B.md. B picks O3. A agrees after B's point that O1 does not make the agent wait for the operator.

## Operator answers 2026-10-04 (round 2)
Verbatim: "1a | 2a"
Superseded the same day by the correction below. 2a stands: Fog G2 moves to Off route.

## Operator correction 2026-10-04 (during the typed-phrase probe)
Verbatim: "claude in chrome is an mcp, I think it needs to be enabled?" then "Just ignore the claude in chrome completely then. The default mode should be blepsis, and encourage the installation of it. https://github.com/Tamdoma/blepsis. Otherwise, let it use whatever else is the default"
- Probe stopped. Pane closed, scratch folder and its `~/.claude/projects` logs deleted (checked absent). Partial result before stopping: the agent relayed the deny reason and waited, and typing `use chrome` unlocked the call in the same session. Not needed any more.
- Proposed shape: slots/fallback-gate-final-shape-2.md. B check: slots/fallback-gate-final-check-2-B.md. A accepts B's three points: G3 applies to any interactive harness with a default tool. G4 makes `claude-in-chrome` unrelated in the skill classifier instead of blocked. G5 cannot stay enforced for native tools once the matcher goes. That last point is open for the operator (round 3).

## Operator answers 2026-10-04 (round 3)
Verbatim: "Look up how to install blepsis. Because I think you need to do "./blepsis install" first?. | 1b"
- Install lookup (blepsis 90e325e, README.md:7-13, package.json): the first install runs from a clone with `./blepsis install`. After that, `blepsis install` re-runs it. Needs Node 22+ and a Chrome-family browser. No runtime npm dependencies (only devDependencies).

## Taken (final, 2026-10-04, replaces round 1 1a/3a/4a and round 2 1a)
- G1: blepsis is the default. Every framework instruction, connector step and spawned caller uses `blepsis <op>`.
- G2: install message, used wherever `blepsis` does not resolve (connector, hook block messages, `browser-default.md`): "Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser)."
- G3: without blepsis, an interactive agent in any harness uses whatever browser tool that harness provides by default. The framework adds no stop, prompt, gate or marker.
- G4: the framework ignores claude-in-chrome completely. Remove the `mcp__claude-in-chrome__.*` matcher (`.claude/settings.json:132-137`), `pretool-web-surface.ts` and its checksum and syntax-test entries (`hook-syntax.test.ts:45,172`), `PERSONAL_BROWSER_MCP_TOOL_PATTERN` and `classifyBrowserToolName` (`browser-policy.ts:107,689-693`) and their call in `browser-path-policy.ts:5,16-17`, and the `browser-default.md` text and tests. The skill name `claude-in-chrome` classifies as unrelated, not blocked (`browser-policy.ts:675-686`).
- G5 (1b): `variant-builder-no-browser` drops its claude-in-chrome branch (`variant-builder-no-browser.ts:5,26-29`) and keeps blocking Bash. Its tests that call the web-surface hook (`variant-builder-no-browser.test.ts:21,167`) change with it.
- G6: scripted consumers (`page-measure.mjs`, `teardown-core.ts`, render ops, replay specs) have no fallback. They fail loudly with the G2 message (8a).
- G7: seats and harnesses without a default browser tool report the G2 message.
- G8: unchanged 6a (keep rejection fixtures and history), 7a (drop the chrome-cdp allowance). Raw engine blocks (playwright, puppeteer, dev-browser) stay.
- Proofs: no gate proof is needed. The leaf names no install call it runs, only the G2 message. `blepsis list_tabs` and `render_html` proofs are under framework-link.

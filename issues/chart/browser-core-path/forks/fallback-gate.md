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

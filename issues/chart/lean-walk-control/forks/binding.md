# Dispatch binding and hook failure policy

## Question

1. How do the protections (P3 write scope, P4 business reads, P7 read scope, P8 worker bounds) learn a worker's declared scope once the shared hook state goes?
2. Which hooks fail closed, and how, given older hosts and lock waits?

### Carries

N3 P1-P11 (operator ok 2026-12-05); each P-row keeps one refused input and one allowed neighbour at the real entry. S1a. Weak spot: Read and Bash hooks have no `onFailure` (semi signposts N3 proposal).

## Findings

map-merged.md W6, W11; map-rebuttal-C.md 6, 9; map-rebuttal-B.md B7; map-rebuttal-D.md W6; picks-final-check-B.md N5, N8; -C.md 4; -D.md P4.1. Charting proofs below.

## Charting proofs

- hook-ancestry and ticket probe, 2026-12-05, `akrogon run-check --name owner-ticket-probe --holder <chart>/direct -- env -C <scratch> timeout 240 claude -p --model claude-haiku-5-5 --allowedTools 'Bash(echo:*)' Agent -- <prompt>`; identity: operator's logged-in Claude Code account (standing grant 2026-11-23, 3b; budget 1 session, 240 s, reason: smallest headless run reaching a main and a subagent tool event); host Claude Code 2.1.334, Linux. Result: a PreToolUse hook's parent process is the `claude` process for the main session and for a subagent's tool event (subagent events carry `agent_id`); `updatedInput` rewriting the Bash command reached the command in both. Cleanup: probe session folder under `~/.claude/projects` removed, absence checked. Limits: not interactive TUI, not macOS, not a sandboxed Bash call, not a forked skill (`context: fork`) event; does not show `agent_type` naming the skill. Log: direct/check-owner-ticket-probe-1796492117178-296001.log.
- project-level version floor probe, 2026-12-05, same identity and form, `requiredMinimumVersion: "9.0.0"` in the probe project's `.claude/settings.json`, prompt "Reply with the single word ok." Result: the session started and answered; a project setting does not enforce the floor on 2.1.334 (release notes place the key in managed settings). Cleanup as above. Log: direct/check-min-version-probe-1796492633620-678988.log.
- hook environment probe, 2026-12-05, same identity and form, one Bash call. Result: the hook's environment carries `CLAUDE_PID` equal to its parent `claude` pid and `AI_AGENT=claude-code_2-1-334_harness` (the Bash tool sees `claude-code_2-1-334_agent`). Cleanup as above. Limits: one host version, Linux, headless only; a model can set these variables in its own Bash command, so only hooks may trust them. Log: direct/check-hook-env-probe-1796492658955-680065.log.

## Taken

A's pick under semi-autopilot, 2026-12-05.

1. One small binding file per dispatch, written by the Skill admission hook before launch (it already fails closed): skill, handoff path, declared scope, declared outputs (raw handoff fields), visit key. `agent_id` is bound from the Skill call's own forked receipt keyed by handoff path, as today (`posttool-skill.ts` `asForkedReceipt`); before the receipt lands, an unbound `agent_id` resolves read-only to the open unbound bindings of the same session, nothing claimed (today's `runningDispatches` rule); inline skills bind to the main session (B N5, C4, D). Write authority ends at the worker's terminal stop with no background task, or at the visit close, whichever is first; closed bindings stay as history but grant nothing (D). Protections P3, P4, P7, P8 read only binding files: no shared lock on their path. Open for the plan: whether `agent_type` on a forked skill's events names the skill, which would make the pre-receipt match exact (B probe). Standing dissent (D): the read-only union can grant a worker a sibling's scope before the receipt, and today's `pretool-agent.ts` refuses multiple candidates; the leaf proves two simultaneous same-session forks with disjoint scopes bind correctly. Rejected: per-agent file written at SubagentStart (that event carries no skill or handoff, C6); claim at first tool event (misbinds siblings, B, C).
2. Kept PreToolUse protection, approval and order hooks fail closed by code (top-level catch exits 2, as `pretool-agent.ts` does) and carry `onFailure: block`; their path takes no lock, so no wait exceeds the hook timeout (C9). Host floor: these hooks read the host version from `AI_AGENT` in their own environment and refuse below 2.1.295 or when it is absent, with one message naming the floor; the per-dispatch transcript scan goes (probes above; B N8). Record hooks run after the call and fail open. Order: binding before the fail-closed Read and Bash hooks, because today's Read path can wait 5 s on the hook-state lock under a 3 s timeout (B7). Rejected: every hook fails open (leaves P7 and parts of P6, P8 open, B); today's mix (walk-state code in the fail-closed write path, 111 `pretool-write-error` stops).

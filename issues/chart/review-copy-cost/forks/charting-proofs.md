# Charting proofs

## Question

Q1. Which pre-existing parts do the deterministic leaves' done-criteria rest on, and what did a real observation on main show?

## Findings

All on main 7556d9d9b, bun 1.4.4, identity: the operator's local checkout (no credential), 2026-11-19, free, no cleanup needed (read-only runs).

- P1 `bun run contracts:verify` exit 0, last line `contracts: ok` (one unrelated fixture warning). Proves the oracle passes on main today. Limits: does not show it catches a mismatch; the leaves' own deliberate break does that.
- P2 `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/agent-ledger.test.ts ./.claude/hooks/tests/website-rewrite.test.ts ./.claude/hooks/tests/check-writing-pages.test.ts ./.claude/hooks/tests/skill-effort-pins.test.ts`: 128 pass, 1 fail. The fail is agent-ledger.test.ts:211 "criterion 2: recording while the state lock is held > all five recorders save under a held lock", /tmp is tmpfs on this host (`df -T /tmp`). Proves: the oracle's own cases, website-rewrite c2 and the check-writing-pages cases pass today; ledger-fact-order's failure reproduces here (its red-first case). Limits: other hosts' readdir order not observed.
- P3 .claude/settings.json PreToolUse matchers: Write, Edit, Skill, Read, Bash, mcp chrome; PostToolUse has an Agent matcher to lifecycle-posttool.ts (:190). Proves no pre-call hook sees Agent today. Limits: does not show which state identifies a running foreground fork (Open for the plan in agent-launches).
- P4 probes PR1-PR3 (Explore, 2026-11-19), recorded in writer-outcomes, agent-launches and review-process Findings.
- P5 shipped hooks on main read the caller `agent_id` from PreToolUse events and treat its absence as the main session (pretool-bash-lease.ts:27, pretool-skill.ts agent id read). Proves a forked caller is told apart from the main thread. Limits: code relying on the field, not a captured event.
- External operations named by the handed leaves: none. Paid model launches: only the waiting review-cost-runs leaves (need N1).

## Taken

A's record under full autopilot, 2026-11-19: P1-P5 are the observations each handed leaf's pre-existing key parts rest on.

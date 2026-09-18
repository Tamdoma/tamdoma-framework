# Design: policy-segments

## Binding decisions, verbatim

### browser-core-runtime/forks/policy-identity.md · Taken (Q3)
Operator 2026-09-18: "6a".
- Q3 A: per-segment classification by command word plus resolved adapter path; raw-browser-core Bash violation dropped; static skill-text scan stays. Reason: allow and block matched the same script. Foreclosed: text policy with heredoc exclusion.

### browser-core-runtime/forks/policy-identity.md · Taken (Q4 personal exception)
Operator 2026-09-18, verbatim: "5b - only For explicit requests, sometimes it needs to be my personal profile, but it's very rare." Exception kept for explicit operator requests only; `mcp__claude-in-chrome__*` stays WARN; routine framework browsing uses the dedicated profile. Foreclosed: removing the exception, BLOCK on MCP browser tools.

Excluded here: adapter relocation (in-repo-adapter), profile launch (dedicated-profile).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: classifier fixtures plus the spawned-process parity fixture are the evidence; negative cases mandatory (foreign path, chained raw launch). Agent-owned; no human prerequisite.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/browser-policy.ts` (:50-60 approved commands, :130-193 segments and classifier, :234-237 unchanged), `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json`, related tests, `.claude/docs/browser-default.md:66-69,119-128`, checksums as the repo requires.

Interfaces: `classifyBrowserCommand(command, checkoutRoot)` decision per segment; adapter path resolved with the same root the hooks already use.

Exclusions: no change to Write/Edit inspection, no proof of arbitrary shell programs, no new tool matchers.

Dependencies: blocked-by in-repo-adapter (the single adapter path to resolve against).

Credentials: none.

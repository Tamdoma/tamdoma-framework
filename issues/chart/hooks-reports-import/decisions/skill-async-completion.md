# Does the Skill lane keep an async launch branch, or is every Skill return terminal?

## Question
`posttool-skill.ts:492-503` treats a `tool_response` with `isAsync: true` or `status: async_launched` as a launch receipt: it records a pending log, keeps the declared-output window open and skips gates, progression and halt handling. Nothing later runs that skipped work or closes the window; `posttool-read.ts:80-90` only clears the pending entry, and `.claude/settings.json` registers no completion hook. The window then dies by its 60-minute TTL (`hook-state-tracking.ts:19`). Remove the branch and treat every Skill return as terminal, or build a completion path that owns window close and the deferred processing.

### Carries
- Agent lane deleted in bc1542c9c; H04, H05, H06 are moot or record only on the Agent surface.
- Import boundary resolved 2026-09-12.

## Findings
- (both) The branch was carried from the Agent adapter in 838a1a5a0. The test fixture at `declared-output-window.test.ts:710` posts `{ isAsync: true, status: 'async_launched', agentId: 'fixture' }`, the Agent tool's background receipt shape.
- (A) The Skill tool has no background option; a forked skill (`context: fork`, 71 skills) runs its subagent to completion before the tool returns, so PostToolUse:Skill fires once with the final result. No async Skill receipt has ever been logged in this repo.
- (B, held in rebuttal) Source checks show an implemented branch, not what the platform emits; settle the runtime contract before removing it. The 60-minute TTL also needs a stated relationship to permitted run length.
- (A) With terminal returns the window is opened in PreToolUse and closed in PostToolUse of the same call; the TTL only matters for a single Skill call longer than 60 minutes.

- (A, docs check 2026-09-13) Claude Code docs: the Skill tool has no background option; only the Agent tool with `run_in_background` returns an `async_launched` receipt. `context: fork` runs the skill in an isolated subagent but the docs do not describe an async return for it. Repo-wide search found no async Skill receipt ever logged.

## Resolution
Operator 2026-09-13: "2a". Remove the async receipt branch from posttool-skill.ts and its fixture; every Skill return is terminal: window closes, gates, progression and halt handling run. The 60-minute TTL stays as backstop. Docs check recorded above supports it. Foreclosed: building a completion path for an async Skill receipt.

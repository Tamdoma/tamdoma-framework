# What is deleted with the Agent lane, and how does the test suite survive it?

## Question
Seed A1/A9: delete pretool-agent.ts, posttool-agent.ts, library-injection.ts, spawn-gate.ts and the ledger, subagentstart-libraries.ts, `.libraries.md` sidecar publication, parallel_phase_tracker, `skill-invocation-non-canonical`, `SPAWN_LANE_UNAVAILABLE`, the Harness Probe Protocol, and rewrite the F4 orchestrator docs. About 22 of 120 hook test files reference that machinery. hooks:selftest is a `&&` chain and is about to become a blocking check.

### Carries
- hooks-selftest-green makes hooks:selftest blocking. Every leaf here must leave it green.

## Findings
- (B, DB5/P8) A half-deleted lane fails mid-suite with no signal about later files.
- (B, P1) invoke-contract.md:14 cites upstream #17283 (closed 2026-01-10) as why fork is unusable.
- (A) The Agent-lane tests also cover the parallel-execution mandate, whose exemption hooks-selftest-green adds. Both go together with batch/*.
- (A) Counted: 22 of 120 files under .claude/hooks/tests reference spawn-gate, library-injection, subagentstart, .libraries.md or pretool-agent.
- (A) settings.json:58-63 registers the SubagentStart hook.

## Resolution
Operator 2026-09-12: "36a | 37a | 38a". Delete the full list (both Agent hooks, library-injection, spawn-gate and ledger, subagentstart hook and settings entry, sidecar publication, parallel_phase_tracker, skill-invocation-non-canonical, SPAWN_LANE_UNAVAILABLE, probe protocol) and rewrite the F4 docs; the 22 affected test files are rewritten or deleted in the same leaves. The `$(...)` Bash crash fix stays with hooks-reports-import. Every leaf leaves selftest, parity and contracts green.

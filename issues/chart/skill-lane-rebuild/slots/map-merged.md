# Merged territory map: skill-lane-rebuild

## Live state (checked 2026-09-12)
- (both) 69 skills, 61 `context: fork`, 8 admin skills without it. No `_shared/scripts/`, no injector, no `!` lines, no `*-batch` skills, no make-batch-handoffs.sh (write-content has only sync-manifest.sh).
- (A, correcting B) All 69 SKILL.md still carry `disable-model-invocation: true` (grep on main). B's map says A13 is applied; it is not. Every Skill-tool call is refused by the harness today, before any hook.
- (B) Partially landed: pretool-skill.ts:55-58 opens the declared-output window on the Skill lane, pending-log-read.ts:16-22 skips parallelizable dispatch, posttool-core.ts:368-377 never auto-advances a parallelizable phase, write-content carries parallel_max 2 / units_per_agent_per_round 8, validate-handoff-schema.ts:343 lets deliverable_dir satisfy file candidates.
- (B) Still Agent-lane: `skill-invocation-non-canonical` at priority 19 blocks every Skill call unconditionally (engine.ts:33); spawn-gate.ts:360 and library-injection.ts:323 are `tools: ['Agent']`; pretool-agent.ts, subagentstart-libraries.ts, parallel_phase_tracker (hook-state-tracking.ts:179-216) all live. invoke-contract.md:14 cites upstream #17283 (closed 2026-01-10) as why fork is unusable.
- (B) parallel_max 5 still on six parallelizable skills (arch-create-wireframe:134, design-create-components:80, design-create-compositions:24, design-create-mockup:150, dev-build-astro:314, test-audit-technical-seo:269).
- (B) Seed drift: A3 deletes context_loading, A15 keeps it as injector data. 21 skills carry context_loading.
- (A) Seed size: F1-F40, A1-A107, D1-D12. F22-F40 are per-phase findings from one client run, mostly skill-content defects.

## Material forks
- (both) D1 lane per skill, script vs fork. `lane` frontmatter field does not exist yet.
- (both) D4/D7/D8/D11 collapse to one: route source. F19 operator rule already says the phase record decides. Residue: port `phase-route-undeclared`, drop handoff.subroutines, decide what else the orchestrator authors.
- (both) D2/D3 repair lane shape and `repairs_with`.
- (both) D10 deliverable fields vs outputs_written.
- (both) D12 is peripheral, not lane work.
- (A DA1 / B Q7) Epic boundary: lane swap + dispatch contract in, per-phase skill defects (F13, F21, F23, F29, F40 and the rest of F22-F40) out or separate.
- (A DA2 / B DB2, Q1) Sequencing. B's evidence: flipping before injection exists gives forked workers no libraries (sidecar is Agent-only). Inject first.
- (A DA3) Default model/effort. F22 records opus-5 medium as decided.
- (A DA4 / B import-set) Seven candidate reports. A: import as record, keep dispatch-lane-mismatch separate. B: all seven join, dispatch-lane-mismatch is the sharpest fit (composed command mandates a lane that cannot validate). Disagreement stands for the operator.
- (B DB1) Re-baseline the seed: leaf briefs must say which A-steps are done.
- (B DB3) Spawn authority on the Skill lane: spawn-gate is Agent-only, so a Skill call that passes the non-canonical rule skips admission. Port or drop.
- (B DB4) Non-skill Agent uses survive or not (ad hoc orchestrator work, issue-lifecycle workers).
- (B DB5) About 22 of 120 hook test files reference Agent-lane machinery.
- (B DB6) parallel_max 2 everywhere doubles wall-clock per round for six skills.
- (both) DB7 batch-route conflict: hooks-selftest-green adds the test exemption, this epic deletes it with batch/*.
- (B DB8) Port the consumer inject-context.ts or write fresh. Port keeps F11 and F19 fixes.

## Practitioner questions
- (A) selftest must stay green after each leaf (chain is `&&`).
- (both) Fork concurrency 2, undocumented. Who re-probes, where recorded.
- (A) Which skills keep disable-model-invocation as user-only.
- (both) Frontmatter snapshot at session start: a leaf cannot verify its own skill edits in-session.
- (B) Do the 8 non-forked admin skills fork, stay inline, or go script lane.
- (B) Drop `subroutines`/`libraries` from handoff now (A4) or after D11.

## Pitfalls
- (both) `$(...)` crash and heredoc rule (A12) already imported in hooks-reports-import. One owner.
- (B P7) Forked skills have no PostToolUse completion event. Phase advance, pending-log clear, window close need another source (A44).
- (B P9) batch-writer.md:55 says batch ids are identity only, hook requires them (validate-parallel-execution.ts:377). Declaration is needed for live dispatch until batch/* goes.
- (B P1) invoke-contract.md stale premise.
- (B P5) injected scripts resolve from import.meta.dir only.
- (A) F18/F34/F35 partly fixed by 9df4cffb8. Check before charting.

## Proposed split (converged)
Epic `skill-lane-rebuild`, issues in dependency order:
1. skill-injection (A: skill-lane-runnable): flags off (A13), injector (A15, A21), `_template` frontmatter (A16), replay script (A41), validate-handoff.ts preflight (A32), admin-skill lane decision. No hook changes.
2. lane-flip: delete `skill-invocation-non-canonical`, spawn authority decision (DB3), DB4, invoke-contract and F4 docs. Depends on 1.
3. batch-model: `*-batch` skills, prep/execution/finalize splits (A8), generators (A10, A20), repair lane (D2), parallel_max (DB6), delete batch/* and mirror rules (DB7). Depends on 2.
4. handoff-schema-slim (A: dispatch-contract): D7/D10/D11, validator messages (A29, A33), parity by type (A30, A38), output dirs (A31). Parallel with 3 after D11 is answered.
5. agent-lane-teardown: delete pretool-agent, posttool-agent, library-injection, spawn-gate, subagentstart, parallel_phase_tracker, sidecar, ~22 test files. Depends on 2, 3, 4.
Out: F13, F21, F23, F29, F40 and other per-phase defects.

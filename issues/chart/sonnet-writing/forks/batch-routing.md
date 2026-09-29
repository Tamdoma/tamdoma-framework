# Batch routing

## Question
Q1. How do the 3 moved batch workers (write-batch, write-satellite-batch, test-meta-tag-batch) run on Sonnet 5.5 high while the other 9 workers stay on the Opus/medium slot pool?

### Carries
- X1-A foreclosed tiered pools and asked for an explicit pool decision for any worker on another tier.
- evidence-gate G1-C: switch now. sonnet-effort E1: Sonnet 5.5 high, nothing lower.
- writing-scope S1-A: 9 skills move, including the 3 workers above. The other 9 workers keep Opus/medium. All-slots-Sonnet and batches-stay-Opus are foreclosed by S1-A.

## Findings
Full merged round: slots/batch-routing-merged.md (A, B, rebuttal B1-B4 applied).
- Slots exist because the host will not background two live forks with the same skill name. Slot frontmatter sets model and effort, and there is no per-call model argument. (A,B)
- Runtime admission already requires slot pin = worker pin (`effort-guard.ts:99`). Static verifier requires every worker = every slot (`contracts-verify.ts:431-436`). Dispatch picks lowest free slot of any kind (`orchestrator/parallel.md:103`). (A,B)
- Numeric slots 6-10 keep existing slot-name matching (`hook-state-tracking.ts:165`). (B)
- One `batch-slot-pool.json` size drives generator, parallel_max, create and repair, and validation. (A,B)
- The SEO batch plan mixes metadata (Sonnet) and schema (Opus) batches (`compute-audit-batches.md:54-74,102`). Overlap frequency unknown. (B)
- Size 5 was an operator example with a proved 5-way overlap, no ceiling measured. (A)
- A 5-total cap is one condition in the existing claim mutation (`hook-state-tracking.ts:181-199`). (B)

## Taken
Operator 2026-09-29: "ok perfect, let's do that then." (answer to round 3, option 1a, after asking what slots mean and confirming slot numbers set no order)

- X2-A: `meta-batch-slot-1..5` stay `claude-opus-5-5` / `medium`. New `meta-batch-slot-6..10` pin `claude-sonnet-5-5` / `high`. Both groups come from one generator and one pool definition. Dispatch picks the lowest free slot whose pin equals the handoff worker's pin, for create and repair. At most 5 slot claims are active per session across both groups, checked inside the existing claim mutation. The static verifier checks each worker against its own group, and runtime slot = worker pin equality stays. Each group's capacity and create/repair handoff `parallel_max` stay 5. Ten slot names do not raise either value. Handoff validation checks the worker's own group capacity. Wrong-group dispatch is blocked. A full compatible group or 5 active claims across both groups means wait, and a refused claim leaves no record, never borrow the other group or lower effort.
- Supersedes: X1-A's ban on tiered pools (closed/opus-effort-tiers slot-execution, 2026-09-23). X1-A's per-dispatch pin equality stays.
- Final check B (slots/batch-routing-final-check-B.md): F1-F3 applied.
- Reason: keeps five-way batch concurrency, writing batches on Sonnet, no untested 10-way overlap.
- Foreclosed: 10 active at once (1b), splitting 5 slots 3/2 (1c), Sonnet batches without slots (1d), per-dispatch pin rewrite, Agent-tool dispatch, all batches on Sonnet.

## Operation proof
Host fork launch with Sonnet 5.5 high frontmatter, 2026-09-29, Claude Code 2.1.284, operator's Claude Code login (no API key).
- Command (cwd scratch consumer with two probe skills): `claude -p "<invoke probe-sonnet-fork, then probe-sonnet-slot>" --output-format json --model claude-opus-5-5 --effort medium --allowedTools Skill < /dev/null`.
- Inputs: `probe-sonnet-fork` frontmatter `model: claude-sonnet-5-5`, `effort: high`, `context: fork` (direct writer shape). `probe-sonnet-slot` adds `agent: general-purpose`, `background: true`, `allowed-tools: [Read]` (slot shape).
- Observed: session 3b4d145c-604c-4fa3-8331-2cdfe9f79c24. Parent 4 assistant messages `claude-opus-5-5` / `medium`. Subagent FORKOK: 1 message `claude-sonnet-5-5` / `high`, isSidechain true, version 2.1.284. Subagent SLOTOK: same. The transcript fields read are the ones `effort-evidence.ts:173-186` collects.
- Cleanup: scratch consumer removed. Transcripts under `~/.claude/projects/` for that scratch path are kept as evidence.
- Limits: no framework hooks ran in the scratch consumer. Does not prove the rendered-worker slot path (`inject-context --render`), pretool admission, the 5-claim cap, repair routing or completion evidence with Sonnet. Those are leaf done-criteria. One message per fork, no long run.

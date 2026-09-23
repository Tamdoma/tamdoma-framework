# Slot execution, slot A

## Findings
- The slot's own frontmatter is what Claude Code reads at fork time. The rendered worker body arrives after, so the worker's pin can never reach the fork through rendering.
- All 10 batch workers are medium after effort-table, so one tier covers every slot today.

## X1
- A (recommended): the generator writes `model: claude-opus-5-5` and `effort: medium` into every slot. A check fails prep (or verify) when any `batch:` worker's pin differs from the slot pin. If a worker ever needs another tier, a tier pool is added then. One tier, no new concept.
- B: tiered pools now (for example `meta-batch-slot-high-N`), chosen by the worker's pin. Handles future tiers, adds 10 unused skills and dispatch logic.
- C: dispatch batch workers directly as their own forks. Blocked by the same-name concurrency limit that created the pool.

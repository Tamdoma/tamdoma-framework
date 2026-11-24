# Final-shape check: walk-stop-truth / step-outcome (Slot C)

## Q1 & Q4 — Contradictory stop predicate and incomplete host probe

1. **Contradiction between Q1.2 and Q4:** Q1.2 states the refusal runs *"never on a suspended stop"*, while Q4 runs *"through the same refusal point and once-rule as Q1.2"* for a worker carrying its handback while an own shell runs. At HEAD (`hook-state-tracking.ts:1918-1924`, `subagentstop-skill.ts:84,129`), a stop with a running own shell **is** `recorded.outcome === 'suspended'` (`shell-running`), even when `entry.handback !== undefined`. One `outcome !== 'suspended'` guard makes Q4 dead code.
   - **Smallest fix:** Split the two predicates at the shared refusal point: refuse once for missing `outputs.log_path` only when `recorded.outcome === 'terminal'`; refuse once for `shell-running` only when `recorded.outcome === 'suspended'` with `entry.handback !== undefined` and `conditions` containing `shell-running`.
2. **Charting probe misses Q4's buildability conditions:** Q1.2 probes only that a refused worker *"continues and can write a file."* It does not test (a) whether Claude Code honors a `SubagentStop` block *after* a successful `SubagentHandback`, or (b) whether a forked worker with `allowed-tools: [Read, Write, Glob, Grep, Bash]` (`dev-render-satellite/SKILL.md:13`, no `TaskStop`) can stop its background shell when woken.
   - **Smallest fix:** Extend the single charting probe to refuse `SubagentStop` after a successful `SubagentHandback` with an active background Bash shell under `allowed-tools: [Read, Write, Glob, Grep, Bash]`. If either (a) or (b) fails, fall back for Q4 to the queued `shell-running` notice plus `posttool-taskstop-skill.ts` clearing a `TaskStop`ped shell.

## Q2

No problem.

## Q3

- **Admission refusal assumes a recheckable dispatch exists:** *"The admission refusal names the open phase and its recheck command."* `validate-phase-sequence.ts` currently imports no `hook-state`, and an open phase can have zero dispatches (caller skipped ahead) or multiple parallel dispatches.
  - **Smallest fix:** Always name the open phase; consult `skill_dispatches` and append `recheck-completion.ts --step <open-phase>` (or `replayCommand` if exactly one open record exists) only when an open/unfinished record exists for that phase.

## Q5

1. **Unbuildable fallback ("the blueprint binding's root"):** Clause 1 falls back to *"the blueprint binding's root when a phase's handoffs carry none."* At HEAD, blueprints declare `artifact_root: seo/` and `bindings: [network_id]` (`satellite-network-v2.md:8-10`, `blueprint-resolution.ts:16,164`) with no generic binding-to-path resolver (`seo/satellite-network/<network_id>` lives only in workspace TS `lib/network-paths.ts`). Falling back to `artifact_root` (`seo/`) would sweep unrelated networks.
   - **Smallest fix:** Drop the binding-root fallback; derive closing-slot roots from each closing dispatch's `outputs.deliverable_dir` (already emitted by `batchHandoffJson` at `batch-size-fit.ts:80` and `design-prep.ts:306,367,424`), plus `advance-phase --manifest`'s `output_dir` when `--manifest` is passed (covering drained resumes with zero dispatches).
2. **Slot-close timing and final phase (`to === 'completed'`):** `skill-completion.ts:460-473` commits *before* `processProgression` decides whether the slot closes, and `posttool-core.ts:496` / `advance-phase.ts:1197` / `hook-state-checkpoint.ts:617` skip cleanup when `advancement.to === 'completed'`.
   - **Smallest fix:** Capture closing-slot roots inside `withProgression` whenever `advancement.status === 'advanced'` (including `to === 'completed'`), before `deleteBlueprintPhaseRecords`, and run the root-based slot-close commit after `withProgression` returns `'advanced'`.

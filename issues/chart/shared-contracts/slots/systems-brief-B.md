# Systems pass brief, slot B (consultant)

You are slot B, a charting consultant. Work blind: do not read systems-A/B/C files or any merged file. Read-only: no repo edits, no state-changing akrogon commands. Web research allowed.

## Intake
11 charts just created under /home/ivan/Work/infra/tamdoma/framework/issues/chart/, each with INTAKE.md holding the verbatim GitHub reports:
workers-deploy-run (#176 #177 #178 #183), analytics-apply-declined (#179 #180 #181), satellite-deploy-truth (#184 #185 #193), satellite-maintenance (#188 #194), emdash-convert-fit (#186), emdash-fleet-hosts (#196 #197 #198 #200), test-paths-with-spaces (#190), script-lane-effort (#192), storefront-build-quality (#201 #202 #203 #204), product-facts-intake (#205), merge-gate (#207 #208 #209 #211 #212; #210 is an owed operator config step).
Opening map with seed verification: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/map-merged.md (also map-A/B/C.md, map-rebuttal-B.md).

## Operator correction, verbatim, 2026-10-10 (binding)
"My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system."

## Locks to respect or explicitly challenge
- verify-speed (/home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/forks/verify-shape.md): round 3 "no selector, no dependency map"; round 4 "recorded time, no ceiling"; merge_covers config step approved.
- inline-effort-block (/home/ivan/Work/infra/tamdoma/framework/issues/chart/inline-effort-block): non-fork skills drop effort and run at orchestrator effort.
- satellite-network-simplify / satellite-network-operations: 0.3.0 networks frozen to shutdown only.
A systemic fix may need to reopen a lock; say so explicitly with the reason, never silently.

## Task
For each chart:
1. Stocks: what accumulates (e.g. unverified assumptions, consumer local patches, queue length, stale evidence, fixture/reality gap, hand workarounds).
2. Flows: what fills and drains each stock, and what currently controls the rate.
3. Loops: each reinforcing loop (R) that amplifies bad behaviour if nothing changes, and each balancing loop (B) whose goal is wrong (balancing toward the wrong target, e.g. "tests green" instead of "works on a real host"). Name the system archetype when one fits (Fixes that Fail, Shifting the Burden, Eroding Goals, etc.).
4. Root mechanism: the structure that produces these reports, and whether other charts share it. Name cross-chart mechanisms explicitly (one mechanism, many charts).
5. Leverage: where a change removes the whole problem class (Meadows leverage points: goals, rules, information flows, feedback delays, parameters), with what each option could break or invite later.
6. Should the grouping change because a shared mechanism deserves its own chart or a systemic leaf?
Ground every claim in inspected code (path:line) or a named source with tier (operator, practitioner, better-than-training, model-knowledge) and date. Practitioner sources first for systems method (e.g. Meadows, Senge, Sterman); name who and why they count.

Compact notes, not prose.

## Return
Write to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/slots/systems-B.md

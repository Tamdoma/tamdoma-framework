# Intake: verify-fixture-builds

## Scope

Framework: each Astro/EmDash test site (fixture) a verify run needs is built once per run instead of once per test file, so a full `framework:verify` spends less CPU with the same tests passing. V2 of the akrogon merge-speed chart (/home/ivan/Work/infra/akrogon/issues/chart/merge-speed/CHART.md `## Verify load`). V3 (skip unchanged lanes) is its own chart, issues/chart/verify-input-cache.

## Provenance

- Operator: akrogon door t57w, 2026-12-05, messages below

## Source: operator 2026-12-05 (akrogon door t57w), verify load

Okay, check one more thing with the consultants. My CPU is burning again because of the framework verify test that is running, probably in parallel. I was never able to find a solution for that, but we need to find a solution for this because this computer can take on multiple leaves at the same time, except for when we are running the framework. How can we make this resolved once and for all? Consult with all the consultants. Every time I consult, I always get the same answer that Framework Verify needs to stay because it's the only way to protect something from breaking the entire framework. But there has to be some kind of other way. Do deep research.

## Source: operator 2026-12-05 (akrogon door t57w), decisions

V1 yes, V2 yes, V3 yes, V4 later (ignore it for now). You chart it out directly to framework, and make sure to do tests similarly to how we did it today for akrogon for removing the subagents. Full autopilot mode, work all night without me. Tell the w-framework watcher to watch it as well.

## Agent findings

- The operator chose from this list, printed by the akrogon door (A's words, not the operator's): "V2: build each test site once per run, not 57 times. Same tests, same safety, much less work. It's a framework job, so it takes a leaf or two." and "Ruled out: testing only part of the code before merging. Real breaks would reach main about once every 20–50 merges."
- Research returns: /home/ivan/Work/infra/akrogon/issues/chart/merge-speed/slots/verify-load-B.md, verify-load-C.md, verify-load-D.md. One full verify 2.5–2.7 CPU-hours, 11–12 min, 32–35 GiB peak, 14–16 a day; 57 astro builds in one log (B,C,D).
- "Tests like today" (akrogon issues/chart/solo-leaf-implement/forks/trial.md): a pass line fixed before any run; runs through the real process, not a side harness; repeated runs, not one ("We can't rely on 1 test only", operator 2026-12-05); judged quality first, then price, then speed.
- V1 applied 2026-12-05 by the akrogon door as a machine setting: `~/.config/systemd/user/akrogon-land.slice.d/cpu-half.conf` `CPUQuota=1600%` (land runs get at most 16 of 32 threads). The CCD pin (`AllowedCPUs=8-15,24-31`) needs the cpuset controller delegated to the user manager, a root change; not delegated today (`user@1000.service` DelegateControllers=cpu memory pids).
- Overlap: lean-tests fork merge-gate (door t4vv), operator "go" 2026-12-05T22:08:59Z to final shape 1d (slots/merge-gate-final-shape.md in lean-tests): merge runs a smaller selected set, full suite nightly on main, CPU cap leaf L1. Full runs stay at merge for shared-wiring changes and nightly, so V2 still cuts their cost.
- Correction 2026-12-05 (A): the overlap above is settled. The operator answered in the framework door, relayed by t4vv: "q1 o2 | q2 - drop the plan, go with the plan that's coming from the akrogon charting agent.", then "ok, yeah, let's go with v3" and "scrap your plan and clean it up". lean-tests merge-gate 1d is dropped (framework 01ab5d3a17, 30ff235c7d): no selected set at merge, no nightly, no L1-L4, no framework process-cap leaf, and the lean-tests shadow selector trial step is replaced by V3's shadow trial. The full `framework:verify` stays at every merge.

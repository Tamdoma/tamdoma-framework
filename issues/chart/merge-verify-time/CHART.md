# Chart: framework

## Destination

framework: `bun run framework:verify` on this host replays real lighthouse and blepsis recordings bound to the build inputs instead of running those tools live in its chain renders (7 live audited passes per verify go to 0), runs every check it runs today, and finishes below 4.01 min, the best pre-cutover green merge run.

Route: lifecycle (autopilot)

## Forks taken

- [chain-evidence](forks/chain-evidence.md): replay real recordings via `audit_evidence_dir`, fail-closed, bound to every rendered input and the tree-pinned renderer and lighthouse versions; font load proven at capture; truthful `tool_checks`.
- [build-count](forks/build-count.md): no change; with replay the 7 builds cost about 8 s (measured: 136 of 148 s per build is lighthouse).
- [lanes-and-loop](forks/lanes-and-loop.md): rebalance the hand-kept rest lists to beat 4.01 min; balancing loop = fail-closed replay plus time limits on the chain tests and the fixture-network script.

## Open forks

none

## Fog

none

## Off route

- `--isolate` (bun-test-isolation, 022d40cf1): merge time unchanged across its landing (INTAKE F2); removing it reopens cross-file stub leaks. No change.
- Fewer chain builds, run-2 chain skip, dev-source pass removal: seconds after replay (build-count).
- Per-script duration history and a regression trigger across verify runs: the run record (`issues/verify-runs.jsonl`) is akrogon's; destination Tamdoma/akrogon, not filed under autopilot.
- Review guidance that weighs a proof's merge-lane cost (the R1 ratchet's source in check-issue review): akrogon skill, not this repo.
- Fail-fast rest lanes: changes how much failure evidence one red run returns; not needed once a red costs under 4 min.
- A duration-ordered pool runner: machinery; only if the hand lists drift again (merge-speed lanes fork, 2026-10-20).

## Pending steps

none

## Mode record

- mode 2026-10-28T07:05Z wA:pMT 47617a36-6510-434f-b514-956442509acb: on handed: Tamdoma/tamdoma-framework#456 (this chart); consultants B codex wA:p1PH (default model and effort), C pi wA:p1PJ (meta/muse-wonder-full-1.0-contributor)

- mode 2026-10-28T07:38Z wA:pMT 47617a36-6510-434f-b514-956442509acb: off: the handed chart is handed off

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-10-28T07:05Z`
- consultant: B codex wA:p1PH; C pi wA:p1PJ
- route: lifecycle (direct not offered under autopilot)
- handed off: framework issues/open/merge-verify-time/chain-evidence-capture, chain-recorded-audit (blocked-by chain-evidence-capture), verify-lane-balance (blocked-by chain-recorded-audit); akrogon status validated 2026-10-28.
- main step: lesson learnings/LESSONS.md + learnings/history/2026-10-28-live-tool-repair-in-merge-gate.md.
- pick against recommendation: none; build-count reversed A's own map pick on the 2026-10-28 measurement.
- recorded only: seeds #427 (same chain area, different defect) not handed; flaky list entries (verify no-name, image evidence, scroll-0, root-state-guard SIGTERM) outside the handed list.
- friction: fork notes came from the blind opening maps plus one rebuttal and one final-shape check, not a separate blind exchange per fork; the corrections adopted after the final check were checked again in the leaf review exchange.
- usage: chart merge-verify-time - operator wait 33.3 min, operator turns 1; A=85531, B=8491, C=44775 output (USAGE.md, outcome partial)

Handed off 2026-10-28

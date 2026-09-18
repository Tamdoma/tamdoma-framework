# Intake: skill-fork-lifecycle

## Scope
Destination: a forked skill dispatched through the Skill lane writes its declared outputs and its completion runs gates and progression, on the installed host where forked skills return a launch receipt. One completion owner: #15.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#15
- Operator: 2026-09-18 session, /chart-issues "New issues pulled. We need to consolidate, find the best and most elegant solutions and fix everything if it's really systemic. Use slot B as well."

## Source: Tamdoma/tamdoma-framework#15
# Forked skills cannot write declared outputs: declared-output window closes when Skill tool returns, before context:fork worker runs

Source: Tamdoma/tamdoma-framework#15
URL: https://github.com/Tamdoma/tamdoma-framework/issues/15

Unverified intake.

## Observation
A `context: fork` skill dispatched through the canonical Skill lane cannot write its declared deliverables. The Skill tool returns immediately on fork launch ("running in the background"), `posttool-skill` closes the declared-output window at that return, and the forked worker then runs for several minutes with no window open. Every write to the deliverable directory is refused by `orchestrator-write` with `declared_output_window=none-matched`. Bash `cp` is refused by `spec-bash-write-blocked` on the same path.

Observed on `arch-create-ia` in the `clinique-la-roya` consumer project on 2026-09-17: three consecutive dispatches, three identical HALTs. The worker completed the full revision each time and staged it outside `.spec/`, but could not land it.

Evidence gathered by the reporter:
- `.claude/hooks/pretool/pretool-skill.ts:117` opens the window on Skill dispatch via `openDeclaredOutputAuthority`.
- `.claude/hooks/posttool/posttool-skill.ts:420` `closeSkillDeclaredOutputWindow` closes it when the Skill tool returns.
- `.claude/skills/arch-create-ia/SKILL.md` declares `context: fork`.
- `.spec/workspaces/website/orchestrator/.hook-state.json` read while the fork was live: no `active_declared_output_windows` key present, only `notices` and `checkpoint_gate`.
- `.claude/hooks/validation/validate-orchestrator-work.ts:218` comment: "hook input carries no caller identity", so no subagent bypass exists.
- Windows carry a 60-minute TTL (`hook-state-tracking.ts:19`, `DECLARED_OUTPUT_WINDOW_TTL_MS`) and prune on read.

A prior `arch-create-ia` run on 2026-09-16 succeeded and wrote both deliverables, so this appears tied to Skill dispatch becoming asynchronous for fork-context skills.

## Location
Project: `clinique-la-roya` (consumer of tamdoma-framework), blueprint `local-business-website`, phase `information-architecture`, workspace `website`.
Surface: canonical Skill lane, `pretool-skill.ts` / `posttool-skill.ts` declared-output window lifecycle, `orchestrator-write` and `spec-bash-write-blocked` hooks.
Harness: Claude Code, model claude-fable-5-1 (also reproduced on claude-opus-5).

Worker logs:
- `/.spec/workspaces/website/logs/architecture/arch-create-ia/2026-09-17-clinique-la-roya-revision.md`
- `/.spec/workspaces/website/logs/architecture/arch-create-ia/2026-09-17-clinique-la-roya-revision-apply.md`

## Reproduction
1. In a blueprint-mode project with an active workspace, write a valid handoff for any `context: fork` skill with `outputs.deliverable_dir` set.
2. Invoke `Skill(<skill>, <handoff path>)`. The tool returns immediately with "running in the background".
3. While the fork is running, read `.spec/workspaces/<ws>/orchestrator/.hook-state.json`: no `active_declared_output_windows`.
4. The worker's Write/Edit/Bash writes to `deliverable_dir` are refused. Worker HALTs.

Frequency: 3 of 3 dispatches on 2026-09-17.

## Expected behavior
The declared-output window stays open for the lifetime of the forked worker, or until its TTL expires, so the worker can write to its declared `deliverable_dir` and `log_path`.

## Urgency
Blocks every remaining blueprint phase that dispatches a fork-context skill (`arch-create-wireframe`, `write-batch`, `design-create-mockup`, `dev-build-astro`, and others). The consumer build cannot advance past `information-architecture`.

Known workaround: none inside the hook-gated tool lanes. The worker's finished output can be staged outside `.spec/` but there is no sanctioned lane to copy it into the deliverable directory.

## Agent findings
See slots/map-merged.md (#15 section) and forks/. Root: posttool-skill.ts:489 closes the declared-output window on every PostToolUse:Skill; since Claude Code v2.1.218 a `context: fork` skill returns a launch receipt unless `background: false`, so the window closes before the worker writes. Regression from closed leaf terminal-skill-return (1865e8bd3, 2026-09-13), whose premise "the Skill tool has no background mode" the docs contradict. 71 fork skills; ten batch workers set `background: true` (parallel.md:82). Territory maps for all three charts of this session live in this chart's slots/.

# Intake: mini-blueprint-path

## Scope

K6: a mini-blueprint phase runs through the blueprint machinery (repairs route, inputs resolved), and no handoff dispatches with an unresolved placeholder.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#816
- GitHub: Tamdoma/tamdoma-framework#820
- Operator: 2026-11-22 /chart-issues message in door t1xr

## Source: Tamdoma/tamdoma-framework#816

# A verify-render browser review run inside a mini-blueprint wrote no repairs for 347 findings, because gate-repairs refuses any handoff whose mode is not "blueprint"

Source: Tamdoma/tamdoma-framework#816
URL: https://github.com/Tamdoma/tamdoma-framework/issues/816

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-21.

- The verify-render browser review failed with 347 findings on 65 of 134 routes.
- It wrote no `findings.json` or `repairs.json`. Its log says: "`gate-repairs run-dir` refused (mode \"direct\", not \"blueprint\"), so no findings.json or repairs.json was written. Report only." (test-verify log `2026-11-21-3758b46d-6eef-43b1-a1e6-4d0acd615cda.md:128`).
- Mini-blueprint phase handoffs carry `mode: direct`. The orchestrator turned the findings into hand-written objectives for review-copy, compositions and dev-build-astro. Across two review rounds some finding classes were missed between rounds and came back in the next review.

## Location

- `.claude/hooks/infrastructure/handoff-route.ts:50`: returns `unavailable` with "handoff mode ... is not \"blueprint\"".
- `.claude/skills/_shared/scripts/gate-repairs.ts:334-351`: `run-dir` fails when the phase does not resolve.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`: the walk whose phase handoffs are direct mode.

## Reproduction

1. Run a mini-blueprint that includes a verify-render phase.
2. Let the browser review fail.
3. `gate-repairs run-dir` refuses. No repairs are written. The findings exist only in the report.

Frequency: every mini-blueprint walk with a failing verify-render.

## Expected behavior

A failing verify-render inside a mini-blueprint produces the same routed repair units as in a full blueprint run.

## Urgency

Medium. The review still reports. Each repair round depends on a person turning hundreds of findings into objectives by hand, and classes get lost.

## Suspected cause

Supported hypothesis: the repair pipeline resolves its phase only from blueprint-mode handoffs (`handoff-route.ts:50`). Mini-blueprint handoffs are direct mode, so the pipeline is unavailable there.

Whose view: agent and Claude Fable (bv25 F198).

Files read: test-verify log `3758b46d` line 128, `gate-repairs.ts:1-20,330-351`, `handoff-route.ts:45-55`, the verify-render handoff of this walk (`mode: direct`).

Not inspected: whether a direct handoff carries enough phase data for `repairs_with` to resolve.

Related reports:
- Tamdoma/tamdoma-framework#779 (closed): render-verify repairs refused by the phase guard. Blueprint mode, different refusal.
- Searched "gate-repairs direct mode", "mini-blueprint repairs", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#820

# A mini-blueprint phase handoff was dispatched with `inputs.unit_ids` set to the literal plan placeholder `<filled-by-orchestrator: ...>`, and the skill accepted it

Source: Tamdoma/tamdoma-framework#820
URL: https://github.com/Tamdoma/tamdoma-framework/issues/820

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-22.

- The approved mini-blueprint plan holds 11 `<filled-by-orchestrator...>` placeholders in phase inputs (planner log `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md`, for example line 47).
- The write-review-copy round 2 handoff was dispatched with `"unit_ids": "<filled-by-orchestrator: units copy-fixes changed>"` (`.spec/workspaces/website/orchestrator/handoffs/a4534fc4-4fe3-4419-b8c2-bf829078a600.json:8`).
- The skill started. The orchestrator noticed mid-run and told the worker to scope by defect class. The structure check then ran without `--units`.
- Both consultants flagged it (Claude Fable bv25 F191, AGY Neon bv26 F236).

## Location

- `.claude/skills/admin-design-mini-blueprint/SKILL.md:113,121` and `kit/quickref.md:34-35,60`: the planner writes `<filled-by-orchestrator>` placeholders by design.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`: does not say how or when placeholders are filled. A search finds no `filled-by-orchestrator` text in it, in `.claude/workflow/` or in `.claude/hooks/`.
- `.claude/skills/write-review-copy/SKILL.md:100-104`: Step 0 checks that inputs exist, not that they are resolved.

## Reproduction

1. Approve a mini-blueprint plan with a `<filled-by-orchestrator...>` input.
2. Draft and dispatch that phase without replacing it.
3. The skill runs with the placeholder string as its input.

Frequency: any mini-blueprint phase whose input needs a value known only at run time.

## Expected behavior

A phase handoff that still holds a `<filled-by-orchestrator...>` placeholder is refused before dispatch, naming the input.

## Urgency

Medium. The skill silently works on the wrong scope or no scope. Here it widened a review to every page.

## Suspected cause

Supported hypothesis: placeholders are a planner convention with no matching fill step or guard. Nothing between the approved plan and dispatch checks for them.

Whose view: agent and both consultants.

Files read: the planner log, handoff `a4534fc4` lines 6-11, `admin-design-mini-blueprint/SKILL.md:105-122`, `kit/quickref.md:30-60`, `write-review-copy/SKILL.md:100-104`, `handoff-drafting.md` placeholder lines.

Not inspected: `handoff-resolver.ts draft` code, to see whether it could reject the token.

Related reports:
- Tamdoma/tamdoma-framework#451 (closed): unresolved `[workspace]` placeholders in subroutine outputs. Different placeholder and stage.
- Searched "filled-by-orchestrator", "mini-blueprint placeholder", "unresolved placeholder handoff", all states, limit 6.

## Source: operator 2026-11-22 /chart-issues

I just pulled a bunch of issues. Right now, we're only going to focus on the ones that are coming from the Buffalo Exterminators repository. These are the systemic framework issues. You need to get all of them, consolidate them, and categorize them, find the actual systemic problems, and then chart them out. You will use two consultants. Slot B will be Claude Code Fable 5.2 High Effort, and Slot C will be AGY Neon High Effort. Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible. Full autopilot mode, even the signposts. After every chart, nudge the w-framework watcher agent to start the process.

## Agent findings

See CHART.md and the opening map under the page-data-by-script chart, slots/map-A.md, map-B.md, map-C.md (2026-11-22).
- 2026-11-22, from chart review-by-template (forks/findings-and-exit.md Correction 3): the repair round bound (leaf repair-round-bound) is counted in `gate-repairs.ts emit`. Direct-mode verify runs never reach `emit`: the `test-verify/SKILL.md` epilogue runs `gate-repairs.ts run-dir` first, and `resolveHandoffPhaseDetailed` (`.claude/hooks/infrastructure/handoff-route.ts`) refuses `mode: direct`, so no `findings.json` or `repairs.json` is written (Buffalo review 53d91305). Mini-blueprint walks get the bound only when this chart makes their verify handoffs reach `emit`.

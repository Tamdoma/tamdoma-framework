# Intake: one-mini-blueprint-skill

## Scope

Destination: the framework source ships one mini-blueprint skill, `admin-mini-blueprint`, with the planner's work folded into it; `admin-design-mini-blueprint` no longer exists. One standalone issue in the framework repo, grouping decided at the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#937
- Operator: 2026-11-27 /chart-issues in door t1xr

## Source: Tamdoma/tamdoma-framework#937

# Mini-blueprint runs as two skills: typing /admin-mini-blueprint dispatches a separate admin-design-mini-blueprint planner, which the operator reads as a pre-update leftover

Source: Tamdoma/tamdoma-framework#937
URL: https://github.com/Tamdoma/tamdoma-framework/issues/937

Origin repo: Tamdoma/yale-pest-control

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-27)

- The mini-blueprint skill is `admin-mini-blueprint`. It is the one skill.
- `admin-design-mini-blueprint` is removed. Its planning folds into `admin-mini-blueprint`.

Operator's words: "the skill is admin-mini-blueprint. This other one (admin-design-mini-blueprint) is a leftover from before the update a week ago. We need to get rid of it."

## Observation

The operator typed `/admin-mini-blueprint` for a service-area page redesign walk. As its procedure says, the entry drafted a handoff for and dispatched `admin-design-mini-blueprint` as the planner, and the planner log landed at `.spec/administration/logs/admin-design-mini-blueprint/2026-11-27-geo-pages-redesign-plan.md`. The operator saw the second skill name and took it for a leftover from before the framework update a week ago.

The consumer copies of both skill folders match `tamdomasource/release` at f928c7e88 (`git diff` is empty), so release f928c7e88 itself ships both:
- `.claude/skills/admin-mini-blueprint/SKILL.md`: the thin typeable entry.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` and `kit/quickref.md`: the planner, still `user-invocable: true` and `context: fork`.

## Location

Mini-blueprint entry and planner: `.claude/skills/admin-mini-blueprint/SKILL.md`, `.claude/skills/admin-design-mini-blueprint/`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`

## Reproduction

1. Type `/admin-mini-blueprint <request>` in a consumer on release f928c7e88.
2. The entry drafts `admin-design-mini-blueprint` through `handoff-resolver.ts draft` and dispatches it, and the log is written under `admin-design-mini-blueprint/`.

Every run reproduces this.

## Expected behavior

Per the operator decision, there is one skill, `admin-mini-blueprint`, and no separate `admin-design-mini-blueprint`.

## Urgency

There is no functional failure. The walk plans correctly. The two names confuse the operator, who reads the planner as stale. It also keeps around a second user-invocable skill that the typed-entry hook has to refuse. Workaround: ignore the second name.

## Suspected cause

The thin entry was added (see closed #585 and the release's response to #932) to make the planner typeable without renaming it. The planner was kept as a separate dispatched skill rather than folded in. View: agent, consistent with the operator's report.

The planner name is still wired in:
- `.claude/workflow/orchestrator/mini-blueprint-plan.md:45,111,113`. These cover the Design Request Walk rules that live in the planner's SKILL.md and the planner log path.
- `.claude/workflow/scripts/contracts-verify.ts:436,470`, which hold the model and effort contracts.
- Tests: `.claude/hooks/tests/mini-blueprint-entry.test.ts` (resolver draft and log paths), `typed-entry.test.ts`, `batch-scripts.test.ts`, `handoff-inputs-checked.test.ts` and `variant-handoff-examples.test.ts`.
- `.claude/hooks/tests/context-loading-coverage.md`.
- `.claude/workflow/orchestrator/resume-round-trip-example.md`.

Files read: `.claude/skills/admin-mini-blueprint/SKILL.md`, `.claude/skills/admin-design-mini-blueprint/SKILL.md` (frontmatter), and the grep hits above. These are consumer copies identical to the release snapshot, not the framework source repository.

Not inspected: the framework source history for why the planner was kept separate, and `typed-entry.ts` refusal logic.

Related reports:
- Tamdoma/tamdoma-framework#585 (closed): the planner could not be typed, which is the origin of the split.
- Tamdoma/tamdoma-framework#932 (closed): the consumer-path clash when the release added `admin-mini-blueprint`.

Searched: repo Tamdoma/tamdoma-framework, query "admin-design-mini-blueprint", all states, limit 10, plus the filing account's reports since 2026-11-25.

## Source: operator 2026-11-27 /chart-issues

I just pulled a new issue, 937. We need to get rid of the double skill, it's a leftover. Slot b consultant: agy neon high. Slot c: codex sol 6.2 high (will also be your reviewer). Manual route. Full autopilot mode.

## Agent findings

- The seed carries `## Operator decision (Ivan Juras, 2026-11-27)`. Author `ivanjuras` reads `admin` on Tamdoma/tamdoma-framework, `lastEditedAt` null, 0 body edits, pull at 2026-11-27T15:08:04Z. The section counts and is taken at import (forks/seed-937.md).
- "Manual route" is the retired name of the direct route (akrogon tests/docs-em-dash.test.ts:17 bans the phrase; akrogon issues record the reading "manual route reads as the direct route"). Under Full autopilot every chart takes the lifecycle route and the direct route is not offered (chart-issues SKILL.md `## Direct route`, assets/autopilot.md). A's reading: route lifecycle; "C will also be your reviewer" maps to the leaf's review seat B, whose configured recipe (codex gpt-6.2-sol high, `akrogon config` slots.b) is the same recipe as consultant C.
- "agy neon high" reads as harness agy, model gemini-4-neon-high, effort high, the recipe recorded for agy neon in issues/chart/mini-blueprint-path/CHART.md. "codex sol 6.2 high" reads as harness codex, model gpt-6.2-sol, effort high.
- Prior charts touching the planner, all handed off: dispatch-contract (2026-11-12), mini-blueprint-path (2026-11-22), update-consumer-path (2026-11-26). update-consumer-path Off route already names a consumer cleanup after "the seed decision" for admin-mini-blueprint.
- `rg -l admin-design-mini-blueprint` outside issues/: the two skill folders, `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/workflow/orchestrator/resume-round-trip-example.md`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/{batch-scripts,handoff-inputs-checked,mini-blueprint-entry,typed-entry,variant-handoff-examples}.test.ts`, `.claude/hooks/tests/context-loading-coverage.md`, plus about 200 recorded transcripts (`*.jsonl`) under test fixtures that name the skill in recorded skill listings.
- `akrogon status`: no open leaves, no failed leaves. `akrogon flaky` lists 15 test names, all outside this chart (recorded only under autopilot).

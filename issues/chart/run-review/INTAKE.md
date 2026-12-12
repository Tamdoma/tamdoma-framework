# Intake: run-review

## Scope

What happens, when a blueprint run ends, to framework problems met during that run. The destination is written after the signposts round and the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1051
- Operator: door t4vv, 2026-12-11

## Source: Tamdoma/tamdoma-framework#1051

# Feature request: at blueprint completion, review the run's issues against upstream filing criteria and draft intake for operator approval

Source: Tamdoma/tamdoma-framework#1051
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1051

Origin repo: MDConsultingNY/first-step-foot-care

Unverified intake.

## Observation

Completing satellite-network-v2 on network `first-step-foot-care-arlington-heights-il-2026-12` (framework release 2621e58ce) hit several framework-level problems:

- a rendered-review miss on a desktop side-rail menu, now Tamdoma/tamdoma-framework#1050
- an `advance-phase.ts` gate-close refusal ("not the latest-opened record") after a nested copy-review dispatch, cleared only by rerunning the gate with no changes
- the www/http edge gap already reported in #855

Nothing in the completion path collects them. When the blueprint reaches `completed`, no step lists the issues met during the run or checks them for upstream filing. They reach this repository only when the operator asks an agent to review the session and file.

## Location

Blueprint completion: `.claude/workflow/scripts/advance-phase.ts` moving the walk to `completed`; seed-issue intake.

## Reproduction

Run any blueprint to completion. No step reviews the run's problems for upstream filing.

## Expected behavior

When a blueprint completes, the framework lists the issues met during the run and checks each against fixed criteria:

1. Systemic to framework code, skills, hooks or blueprints, not the project's own files.
2. Not caused by the operator (wrong input, skipped step, local edit to framework files).
3. Not Windows-specific.
4. Not already filed: open and closed issues searched with several keyword sets.
5. Worth fixing: the framework team can fix it and the fix stops recurrence.

It shows pass or fail per criterion with evidence (paths, commands, output), drafts a seed-issue for each item that passes all five, and posts only after the operator says yes.

## Urgency

Low to medium. Framework defects found during client runs go unfiled unless the operator remembers to ask. Workaround: the operator asks for the review by hand after each run.

## Suspected cause

No supported hypothesis; this is a missing step, not a defect.

Whose view: reporter.

Files read: `.claude/workflow/scripts/advance-phase.ts` (phase close and completion records).

Not inspected: whether any extension point already runs after the last phase.

Related reports: none found. Searched Tamdoma/tamdoma-framework, state all: "retrospective blueprint complete", "post-completion retrospective", "file upstream automatically", "session issues upstream filing", "lessons learned blueprint", "end of blueprint issues", "blueprint completion".

## Source: operator door message 2026-12-11 (switch-on)

"Before we continue, why is #1051 not here? is it planned for another chart?"

A answered that A, B and C had left it out on 2026-12-10, that about half of the 48 pulled reports were already fixed, outdated or duplicates and #1051's checks don't test whether the bug still exists on current main, and recommended charting it as "a short checklist with a 'still broken on main?' check and no new script". The operator then said:

"Let's do #1051 on semi-autopilot first with all the consultants. Then we'll get back to this and I'll give you what you need."

## Agent findings

- #1051 holds no operator decision section. Its author is CastrumS.
- 2026-12-10, A, B and C left #1051 out (issues/chart/verify-signal/CHART.md `## Autopilot`, "recorded only"). The operator's words above reopen it.
- Correction 2026-12-11: the "half of 48" reason in A's answer above was wrong as an argument against #1051 (forks/signposts.md `## Findings`).

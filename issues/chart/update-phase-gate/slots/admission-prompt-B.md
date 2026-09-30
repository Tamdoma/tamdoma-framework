Slot B, independent fork round for chart update-phase-gate, fork admission. Do not edit repository files except the output file. Do not read issues/chart/update-phase-gate/forks/admission.md Findings or any other slots file in this chart. Keep it tight: answer only the points below, cite file:line, no repo-wide audit beyond what they need. Aim for under 10 minutes.

Write a full operator round (questions, options, recommendation with evidence file:line, pitfalls, research line) to exactly:
/home/ivan/Work/infra/tamdoma/framework/issues/chart/update-phase-gate/slots/admission-B.md

## Intake
issues/chart/update-phase-gate/INTAKE.md (report #106 verbatim, Scope, Agent findings).
Related seed, not yet imported: issues/seeds/109-operator-authorized-business-data-writes.md (same park-and-restore need for operator-authorized writes under /.spec/shared/business/, rule user-phase-write).

## Question
Q1: When the active workspace sits at a user-actor phase, does a framework update park and restore the root workspace selection, or is the update skill exempt from user-phase-gate, or is no change needed because the current snapshot updater never crosses the gate?

## Carries
- Report's preference: park the active workspace for the update, then restore the same sentinel value and phase (INTAKE.md, Expected behavior).
- Lock: the snapshot runner never reads or writes the spec tree (issues/closed/framework-update-snapshot/snapshot-updater/design.md, Spec boundary Q5; issues/closed/update-ownership/file-ownership/design.md:17,20).
- Chart split (operator 2026-09-30, "1a"): this chart owns #106 only. Off route: changing blueprint actor semantics or the gate for other skills; reopening the spec boundary.

## Settle in your round
1. Which paths reach user-phase-gate for the current `admin-factory-update` (lane: script): typed slash command, model-initiated Skill tool call, the admin-fetchmerge shim. Cite the hook registration in .claude/settings.json and any UserPromptSubmit or other hook that also checks phase actor. Also check whether any Bash-tool rule blocks `bun run framework:update` at a user phase.
2. The cheapest real probe that proves or disproves a typed `/admin-factory-update --check` being blocked at a user-actor phase (e.g. a throwaway copy of /home/ivan/Work/personal/Stopsol). Propose it, do not run it.
3. Whether #109 should join this chart as one shared operator-grant or park/restore mechanism, or stay separate. Say what each choice costs.
4. Done-criteria you would require, and the cheapest test proving each.

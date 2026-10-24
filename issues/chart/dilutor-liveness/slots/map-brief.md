# Opening map brief: dilutor-liveness (#313)

You are a consultant slot (B or C, named in the prompt) for the chart door, A. Work blind: do not read any other slot's map file. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (here: the code files below). Name sections, never line ranges, when citing process text.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-liveness/INTAKE.md` (full GitHub report #313).

Destination: the satellite-network audit's dilutor liveness check agrees with the sourcing probe for the same URLs, so live government sources behind 403 or bot challenges are not failed as dead.

## Live surface

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: the dilutor-liveness block (`DILUTOR_USER_AGENT`, `fetchDilutorOnce`, `dilutorOutcome`, `probeDilutorUrl`, `checkDilutorLiveness`) and its fixtures under the same skill.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/scripts/probe-source.ts` (the sourcing probe) and `build-pools.ts` `citationRejection` (bot-check and error-page title rejection, from #310).
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workflow/orchestrator.md` section `## Browser Access` (honest client identity, no UA spoofing, escalate blocked plain HTTP to the browser connector).
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-network-link-plan/subroutines/connectors/blepsis-verify.md`.
- How dev-render-satellite `run-sites.ts` reaches the audit during network-build, and where `citations.json` / `dilutors.json` record the sourcing probe result.

You may run read-only HTTP probes against the URLs named in the intake and other public hosts.

## Existing locks

None. The route is lifecycle (autopilot). No fork is taken.

## Task

Write an independent territory map, proportional to the work: the material forks that change the outcome, questions a practitioner would ask, pitfalls over the work's lifetime, and what each option could break or invite later, not only now. Ground each claim in an inspected file, a probe you ran (command, date, result), or a named outside source with URL and date; mark model-knowledge claims as such with the searches that found nothing stronger. For each fork give your pick with reason and cost, and rejected options with reasons.

## Return

Write your map to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-liveness/slots/map-<your slot letter>.md` (map-B.md or map-C.md). The file is your answer; end your turn after writing it.

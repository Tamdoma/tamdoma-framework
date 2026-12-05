# Intake: worker-stop-truth

## Scope

Split from parked-needs at its shared opening map, 2026-12-03 (A, Full autopilot). Reports: Tamdoma/tamdoma-framework#848, Tamdoma/tamdoma-framework#858. Destination repo: framework. Base: walk-stop-truth/forks/step-outcome.md (Q1.2 and Q4 refusal design, :41,51; probe denied 2026-11-23, N8 now supplied).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#848, Tamdoma/tamdoma-framework#858
- Operator: 2026-12-03 door messages (needs answers and switch-on), copied from parked-needs/INTAKE.md

## Source: operator 2026-12-03 door messages

Needs answers: "n5 - they're already there. I approve the buffalo-live-readback | n6 - they seem to be good, but you can always check if they need to be improved | n7 no test deploys, do your best | n8 yes, allowed | n9 - agents can read other people's folders for this particular task."

N8 follow-up: "try doing it without me, pleas"

Switch-on, answering A's question "Should I start the chart pass for #795, #809 to #811, #848, #855, #856 and #858 now, on Full autopilot with B and C?": "yes, go full autopilot"

## Source: Tamdoma/tamdoma-framework#848

# A forked test-audit-deliverable run finished its review but wrote no log and no QA report, so the completion hook recorded a killed run

Source: Tamdoma/tamdoma-framework#848
URL: https://github.com/Tamdoma/tamdoma-framework/issues/848

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

Buffalo Exterminators, 2026-11-23, mini-blueprint 86f6ed0f. Two `test-audit-deliverable` runs were dispatched in parallel on Sonnet, each through its own handoff and log path:

- `239a9716-9751-419e-a4ff-041ce6936300` (audit-missed) wrote its log (`result: DONE`) and its QA report `qa-reports/2026-11-23-write-content-audit-missed.md`.
- `dbdc902c-9f7e-4a9a-8b86-c0eab55a5aea` (audit-quality) forked, read about 940 changed values, and returned 10 findings (5 High) in its reply. It never created `outputs.log_path` or a QA report. Nothing under `.spec` names `dbdc902c` except the handoff JSON.

The completion hook reported:

```
Skill test-audit-deliverable blocked: NO_LOG — file: /.spec/workspaces/website/logs/testing/test-audit-deliverable/2026-11-23-dbdc902c-9f7e-4a9a-8b86-c0eab55a5aea.md, field: outputs.log_path — killed run: no log on disk
```

The audit's findings survive only in the calling agent's chat output. The phase has no durable record, and the walk would need a paid rerun to get one.

## Location

- `.claude/skills/test-audit-deliverable/SKILL.md:179` (Step 0 names `handoff.outputs.log_path` as required)
- `.claude/hooks/posttool/skill-completion.ts:285-304` (the killed-run branch that fired)

## Reproduction

1. Dispatch two `test-audit-deliverable` handoffs at the same time, each with its own `outputs.log_path`, with objectives that end "Repair nothing" and do not say "write the log before replying".
2. One of the two forked runs returned findings with no log.

Frequency: 1 of 2 runs here. Not provided whether it repeats without the parallel run.

## Expected behavior

Every forked audit run writes `outputs.log_path` and its QA report before it returns, whether it runs alone or beside another run of the same skill.

## Urgency

Medium. A full audit's cost is spent and its record is lost, so a checkpoint decision rests on chat text. Workaround: put "You must write the log at outputs.log_path before replying" in the objective (the #731 workaround) and avoid two parallel runs of one skill.

## Suspected cause

- No supported hypothesis. The hook keys completion by the Skill call's own `args` path (`posttool-skill.ts:84`, `:105-108`), so it read the right handoff and correctly saw no log. The defect is in the forked worker skipping its log, as in #731. Whether the parallel run plays a part is not shown.
- Whose view: agent.
- Files read: `skill-completion.ts`, `posttool-skill.ts`, `test-audit-deliverable/SKILL.md`, the two handoffs, the one written log.
- Not inspected: the forked worker transcript for `dbdc902c`; it would show whether the worker tried to write the log and was refused.
- Related reports: Tamdoma/tamdoma-framework#731 (closed; write-content forked apply-change runs skipped their log in 3 of 6 runs, the same symptom in another skill, so its fix did not reach this skill). Searched Tamdoma/tamdoma-framework, all states, queries "NO_LOG killed run", "parallel same skill log" and "completion wrong handoff", limit 5.

## Source: Tamdoma/tamdoma-framework#858

# network-build worker waits with a background pgrep loop that matches its own command line, so the shell never ends and the finished build cannot close

Source: Tamdoma/tamdoma-framework#858
URL: https://github.com/Tamdoma/tamdoma-framework/issues/858

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11` (release 9c8aae0f4, 2026-11-18), the `dev-render-satellite` network-build r2 worker ran `run-sites.ts`. About 3 minutes in, it started this as a background shell:

`until ! pgrep -f "run-sites.ts --network everis-milpitas" >/dev/null; do sleep 5; done; cat <output file>`

The build finished and the worker handed back DONE at 00:46:52Z. The loop kept running because the pattern matches the loop's own command line. The phase stayed at `network-build`, and `recheck-completion.ts --step network-build` printed `unresolved: background shell bhdvg797j still running`. After TaskStop on that shell at 00:49:01Z, the completion closed and the phase advanced.

## Location

- `.claude/skills/dev-render-satellite/subroutines/phases/run.md`
- `.claude/hooks/scripts/recheck-completion.ts`

## Reproduction

From another worker wait on a build with `pgrep -f` on a string that is part of the wait command. Seen once. Later build handoffs carried a hand-written warning.

## Expected behavior

A network build that finished and handed back DONE closes its phase without the operator finding and stopping a leftover wait shell.

## Urgency

Medium. The blueprint stalls with no visible cause until someone reads the recheck output. Workaround: TaskStop the named shell, then rerun recheck-completion.

## Suspected cause

The build runs for minutes, and a search of dev-render-satellite's SKILL.md, subroutines and kit at upstream main 093980a491 for background, timeout, foreground and pgrep finds no guidance on waiting for `run-sites.ts`, so the worker invents its own wait. Completion waits for open background shells, so one that can never end holds the phase.
Whose view: agent.
Files read: run.md and search hits from upstream ref 093980a491; the header of the installed recheck-completion.ts (installed copy, not verified against upstream); the worker transcript.
Not inspected or would disprove: the open-shell logic in the completion hooks.
Related reports: Tamdoma/tamdoma-framework#514 (closed, record kept ended background shells as running), #534 (closed, dispatch killed mid-run by a session restart), #567 (closed, harness-ended child left a Bash open), #803 (open, build hang from missing node_modules). In this case the shell really was still running. Searched Tamdoma/tamdoma-framework for "run-sites wait", "pgrep", "background wait", "build hung", "stuck phase background shell", "still running shell", all states, limit 5-6.

## Agent findings

- Shared opening map: parked-needs/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md (2026-12-03, main 7277b65be1).

# Chart: worker-stop-truth

## Destination

A forked skill worker cannot end its run without its declared log, and a handed-back worker cannot stop with only its own shell still running: SubagentStop refuses once before the stop is recorded, naming every unmet item, and the refusal is capped so a worker that cannot comply ends as today.

Seeds: #848 #858

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): copy; original in parked-needs
- [Refusal cap](forks/refusal-cap.md): A's pick under full autopilot, 2026-12-03

## Open forks

none

## Fog

## Off route

- Map M5, the fallback if a refused fork does not continue: its premise is false. Probe ec6c3928 shows a fork refused at SubagentStop continues, writes its log and stops its shell (forks/refusal-cap.md).
- A `run.md` line telling dev-render-satellite workers to run `run-sites.ts` in the foreground (map M4b, conceded by C): per-skill prose; `run-sites.ts` already blocks, and the handback gate removes the leftover shell.
- Refusing a not-offered worker's plain-reply stop while its own shell runs, and a stall notice for that case: such a stop is indistinguishable from a normal mid-run wait (forks/refusal-cap.md Taken item 9). Recorded only.

## Pending steps

none

## Mode record

- mode 2026-12-03T19:20:25Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl: on full autopilot, split from parked-needs at its shared opening map; handed #795 #809 #810 #811 #848 #855 #856 #858; consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high)
- mode 2026-12-03T19:21:09Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl: handover 2026-12-03T19:21:09Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/door-reset.log: handed build-gate-port (#809 #810 #811), research-isolation (#856), worker-stop-truth (#848 #858), analytics-live-readback (#795), satellite-edge-check (#855), all opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T19:21:35Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066.jsonl: continue full autopilot (handover 2026-12-03T19:21:09Z)
- mode 2026-12-03T19:45:05Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066.jsonl: handover 2026-12-03T19:45:05Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/research-isolation/door-reset.log: handed research-isolation (#856), worker-stop-truth (#848 #858), analytics-live-readback (#795), satellite-edge-check (#855), all opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); build-gate-port (handed off 2026-12-03: parity-mockup-scope, csp-embed-notes, tailwind-v4-guide, no waits); consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T20:17:54Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/70c0cb8f-37de-4701-bb70-55fb5a5e05ec.jsonl: handover 2026-12-03T20:17:54Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/worker-stop-truth/door-reset.log: handed worker-stop-truth (#848 #858), analytics-live-readback (#795), satellite-edge-check (#855), all opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); build-gate-port (handed off 2026-12-03: parity-mockup-scope, csp-embed-notes, tailwind-v4-guide, no waits); research-isolation (handed off 2026-12-03: research-worker-commands, no waits); consultants B t4xs (claude claude-fable-5-2 medium), C t4xt (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T20:18:51Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cb891f37-190f-4113-82a9-9eaf6265c5d9.jsonl: continue full autopilot (handover 2026-12-03T20:17:54Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-12-03 door messages`
- signposts: A — original in parked-needs/forks/signposts.md
- route: lifecycle
- base: walk-stop-truth/forks/step-outcome.md (Q1.2 and Q4 refusal design, :41,51; probe denied 2026-11-23, N8 now supplied)
- consultant: B t4y5 (claude claude-fable-5-2 medium) and C t4y6 (agy gemini-4-neon-high high), restarted for this chart; none dropped
- handed off: stop-refusal (issues/open/worker-stop-truth), sources Tamdoma/tamdoma-framework#848, #858
- pick against recommendation: refusal-cap Q1, A's own first pick 1a (host `stop_hook_active`) was refuted by B and C on recording p6; A took 1b, reshaped by the probes
- friction: three of the four post-handback probes could not keep a `-p` session alive (the harness blocks a foreground `sleep`, and a skill fork's child reports to the main session); paid launches of that operation stopped under the fresh-run rule
- usage: chart worker-stop-truth - operator wait 28.3 min, operator turns 1; A=80196, B=41679, C=unmeasured output (outcome partial)

## Left open

- none

Handed off 2026-12-03

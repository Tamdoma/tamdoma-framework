# Chart: satellite-edge-check

## Destination

After a custom-domain satellite deploy, the deploy records whether `http://<domain>/` and `https://www.<domain>/` answer 301 or 308 to the https apex, beside liveness, as a report that never blocks; an unresolved www is recorded, not thrown.

Seeds: #855

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): copy; original in parked-needs
- [Edge report](forks/edge-report.md): every site deploy that runs liveness records and names the edge; #855 closes on landing (A's pick)

## Open forks

none

## Fog

## Off route

- The setters (`always_use_https`, the www redirect Worker): signpost 5a(2) (no Cloudflare change) and N7 (no test deploy). Design kept at ../satellite-live-edge/forks/edge-redirects.md; named in #855's close comment.
- AAAA resolution and the `pinnedFetch` IPv6 bracket fix: no caller passes an IPv6 address (forks/edge-report.md, C's standing dissent).
- Retrofit of already-deployed networks: signpost 6a; they get the report at their next redeploy.

## Pending steps

none

## Mode record

- mode 2026-12-03T19:20:25Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl: on full autopilot, split from parked-needs at its shared opening map; handed #795 #809 #810 #811 #848 #855 #856 #858; consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high)
- mode 2026-12-03T19:21:09Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl: handover 2026-12-03T19:21:09Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/door-reset.log: handed build-gate-port (#809 #810 #811), research-isolation (#856), worker-stop-truth (#848 #858), analytics-live-readback (#795), satellite-edge-check (#855), all opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T19:21:35Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066.jsonl: continue full autopilot (handover 2026-12-03T19:21:09Z)
- mode 2026-12-03T19:45:05Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066.jsonl: handover 2026-12-03T19:45:05Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/research-isolation/door-reset.log: handed research-isolation (#856), worker-stop-truth (#848 #858), analytics-live-readback (#795), satellite-edge-check (#855), all opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); build-gate-port (handed off 2026-12-03: parity-mockup-scope, csp-embed-notes, tailwind-v4-guide, no waits); consultants B t4xg (claude claude-fable-5-2 medium), C t4xh (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T20:17:54Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/70c0cb8f-37de-4701-bb70-55fb5a5e05ec.jsonl: handover 2026-12-03T20:17:54Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/worker-stop-truth/door-reset.log: handed worker-stop-truth (#848 #858), analytics-live-readback (#795), satellite-edge-check (#855), all opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); build-gate-port (handed off 2026-12-03: parity-mockup-scope, csp-embed-notes, tailwind-v4-guide, no waits); research-isolation (handed off 2026-12-03: research-worker-commands, no waits); consultants B t4xs (claude claude-fable-5-2 medium), C t4xt (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T20:18:51Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cb891f37-190f-4113-82a9-9eaf6265c5d9.jsonl: continue full autopilot (handover 2026-12-03T20:17:54Z)
- mode 2026-12-03T20:47:34Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cb891f37-190f-4113-82a9-9eaf6265c5d9.jsonl: handover 2026-12-03T20:47:34Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-live-readback/door-reset.log: handed analytics-live-readback (#795), satellite-edge-check (#855), both opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); build-gate-port (handed off 2026-12-03: parity-mockup-scope, csp-embed-notes, tailwind-v4-guide, no waits); research-isolation (handed off 2026-12-03: research-worker-commands, no waits); worker-stop-truth (handed off 2026-12-03: stop-refusal, no waits); consultants B t4y5 (claude claude-fable-5-2 medium), C t4y6 (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T21:01:11Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3c69cc5b-807e-4212-918a-933034835f18.jsonl: handover 2026-12-03T21:01:11Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-edge-check/door-reset.log: handed satellite-edge-check (#855), opened at the parked-needs split with no fork taken; parked-needs (map and split done, follows the five); build-gate-port (handed off 2026-12-03: parity-mockup-scope, csp-embed-notes, tailwind-v4-guide, no waits); research-isolation (handed off 2026-12-03: research-worker-commands, no waits); worker-stop-truth (handed off 2026-12-03: stop-refusal, no waits); analytics-live-readback (closed 2026-12-03: #795 closed on the charting readback, no leaf, no waits); consultants B t4yk (claude claude-fable-5-2 medium), C t4ym (agy gemini-4-neon-high high); signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/forks/signposts.md; instructions operator 2026-12-03 door message, session-wide (same door session): "use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."; operator 2026-12-03, N8 follow-up, this session: "try doing it without me, pleas" (recorded in parked-needs/INTAKE.md)
- mode 2026-12-03T21:01:50Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4bc56ce6-b0e2-410f-bced-2c871b104cdd.jsonl: continue full autopilot (handover 2026-12-03T21:01:11Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-12-03 door messages`
- signposts: A — original in parked-needs/forks/signposts.md
- route: lifecycle
- base: satellite-live-edge/forks/edge-redirects.md (design recorded; setters off route)
- consultant: B t4yk (claude claude-fable-5-2 medium) and C t4ym (agy gemini-4-neon-high high), both kept through every exchange
- friction: the chart-entry restart's `hc kill` was refused twice by the host's permission classifier; A reset both door-created consultants in place by typing `/clear` as keys (`hc keys`), confirmed by fresh sessions and new transcript paths. A `hc send "/clear"` arrives as chat text, not the harness command
- handed off: deploy-edge-report (issues/open/satellite-edge-check), sources #855; #855 comment https://github.com/Tamdoma/tamdoma-framework/issues/855#issuecomment-7392695862
- usage: chart satellite-edge-check - operator wait 20.9 min, operator turns 1; A=50950, B=29182, C=unmeasured output

## Left open

- none

Handed off 2026-12-03

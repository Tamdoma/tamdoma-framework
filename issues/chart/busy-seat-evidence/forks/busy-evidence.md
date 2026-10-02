# Busy-seat evidence

## Question
Q1. What should the watch's Busy rule read to judge a working seat, now that `herdr agent read <pane> --lines 80` is refused on every working seat?
- 1a: the tail of the seat's own session log (claude, codex or pi jsonl), with loop evidence judged on its tool calls and results; the visible screen stays secondary.
- 1b: replace `--lines 80` with `--source visible` (about 35-40 lines).

Q2 (only with 1a). Who finds the session log path?
- 2a: `scripts/observe.ts` prints it per busy seat from `herdr agent list` (`agent_session.value` plus `cwd`).
- 2b: SKILL.md prose tells the watch how to find it per harness on each fire.

### Carries
- No clock, watchdog, elapsed trigger or numeric size gate (operator lock, akrogon leaf-run-stalls and long-implement Off route). An elapsed ceiling is not offered.
- Stall notice stays as is (long-implement/forks/stall-notice.md, 1a, 2026-10-01). Operator: "removed as much as possible".
- No retry cap or repair-count cap (long-implement proof-tail Taken).

## Findings
- Research, better-than-training, herdr 0.9.1 CLI read 2026-10-02: `herdr agent read wA:pCB --lines 80` on a working claude pane returned `agent_not_idle` ("its alternate-screen history can only be captured by scrolling while idle ... use --source visible"), exit 0. `--source visible` returned 35 lines. `herdr agent read --help` lists sources visible, recent (default), recent-unwrapped, detection.
- Research, better-than-training, akrogon `skills/watch-issues/SKILL.md:30,40` read 2026-10-02: both the closer-look read and the Busy rule call `--lines 80`. The loop bar ("same command or edit three or more times with the same result, three or more consecutive errors, an edit-undo cycle") assumes history; 35 visible lines usually hold one or two tool calls, so the bar can rarely be judged from the screen.
- Research, better-than-training, `herdr agent list` read 2026-10-02: each claude and codex pane carries `agent_session.value` and `cwd`. Files found on disk by that id: claude `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4f91ef10-....jsonl`, codex `~/.codex/sessions/2026/10/02/rollout-2026-10-02T12-45-55-01a0fc38-....jsonl`, pi `~/.pi/agent/sessions/--<cwd>--/<ts>_<id>.jsonl` (incident log). Not yet proven: that herdr reports `agent_session` for a pi pane (no pi pane was live). Required probe before handoff if 1a.
- `scripts/observe.ts` already spawns and schema-parses `herdr agent list` (`:75`, `:183-198`) and has an `OBSERVE_HERDR` test override, so 2a adds a field to an existing parse.
- Incident log (pi, 1358 lines): launch outcomes changed across cycles and ended in LAUNCH_OK at 13:27 UTC. The full log may still not have met the loop bar. The 3h cost itself is addressed by akrogon proof-order (8e5e31b).
- Operation proof, `herdr agent get` / `agent start` for a pi seat, herdr 0.9.1, pi 1.0.0, operator's local herdr socket and pi config (no secret values), 2026-10-02: created tab `wA:t8Q` with cwd in the session scratchpad, ran `herdr agent start pi-probe --kind pi --pane wA:pGP`, then `herdr agent get wA:pGP`. Observed `agent_session: {"kind":"path","value":"/home/ivan/.pi/agent/sessions/--<cwd>--/2026-10-02T12-53-11-592Z_01a0fcad-....jsonl"}`. Claude and codex panes report `kind: "id"`. Cleanup: `herdr tab close wA:t8Q` returned ok, `agent get` then returned `agent_not_found`, the empty pi session folder and scratch cwd were removed and confirmed absent. Limits: pi had not written its session file yet (folder empty before first prompt), so a seat with no prompt yet may name a path that does not exist; one live codex pane (`wA:pCC`) showed no `agent_session` at all.
- Operation proof, `herdr agent list` and `herdr agent read`, herdr 0.9.1, 2026-10-02: see the read findings above. `agent list` returned `agent_session` for claude (`kind: id`) and most codex panes (`kind: id`). Limits: read-only, says nothing about logs written by other harness versions.
- Measured 2026-10-02: a raw 60-line tail of a session log is 235 KB (incident pi log), 127 KB (claude) and 108 KB (codex); single pi lines reach 63 KB. Reading raw tails for several busy seats each fire costs tens of thousands of tokens per seat.

## Taken
Operator 2026-10-02, verbatim: "1a | 2a |"
- Q1 1a: the Busy rule judges a working seat from the tail of its own session log, with loop evidence taken from tool calls and results; the visible screen stays secondary. Reason: the loop bar needs history that 35 visible lines cannot hold and `--lines 80` is refused on working seats. Foreclosed: 1b, `--source visible` as the only evidence.
- Q2 2a: `scripts/observe.ts` prints each busy seat's session log path from `herdr agent list` (`agent_session.value` plus `cwd`). Reason: path resolution happens once in tested code. Foreclosed: 2b, per-fire prose resolution.

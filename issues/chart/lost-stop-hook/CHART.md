# Chart: lost-stop-hook

## Destination

A finished forked worker whose SubagentStop hook was cancelled still closes through `recheck-completion.ts` from its own transcript, and the hook writes the stop before touching the lease (#865).

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): operator reply 2026-11-24 (verbatim copy; original in satellite-batch-state)
- [Close a worker whose stop hook was lost](forks/close-lost-stop.md): A's pick under autopilot, 2026-11-24

## Open forks

- none; final-shape check (slots/final-check-{B,C}.md) and leaf review (slots/leaf-review-{B,C}.md) done, applied in forks/close-lost-stop.md

## Fog

None. Root in slots/map-merged.md: the replay takes the transcript rule only with no ledger entry, while the only stop writer is a hook the harness can cancel. Unobserved: the incident's 8.8 s split (its transcript is not on this host); no recorded fact depends on it.

## Off route

- Hook records stops only, completion moves to the step's script (forks/close-lost-stop.md 2d): every forked skill's live completion changes; unseeded.
- Dropping the pre-stop handback-offer and fork waits (2c): the frozen offer on the stop event depends on them; unseeded.
- Earlier record made true, not edited: issues/chart/satellite-walk-unblock/forks/dispatch-close.md "the repaired replay closes the record without it" holds once close-lost-stop lands (B R3).

## Handoff review

Written and answered by A under full autopilot, 2026-11-24T13:31:33Z. Tree: standalone issue `lost-stop-hook`, one leaf `close-lost-stop`, repo framework, no blocked-by (landing contact with walk-stop-truth/step-halts/halt-record: same file, merge order only). Operator choices: signposts reply 2026-11-24 (2a carried 1a, 3a, 4a, 5a; 3a; 4a); no seed-decision fork. Grants: none, no paid or live call. Seats: no `slots:` block, the work is not model-sensitive. Live run: none. Key parts: the replay routes, the transcript rule on the #533 fixture and the bind-and-claim write reached by readiness proof 1 (27 and 17 pass at 5351fc6f3f); criterion 3's unit-outcomes code and the terminal timestamp field read at charting (forks/close-lost-stop.md Findings); nothing cut. Destination check: `akrogon pull` 53 open; seeds #834 and #858 name recheck-completion and are charted elsewhere (page-data-by-script, walk-stop-truth). Usage: "chart lost-stop-hook - operator wait 17.1 min, operator turns 1; A=41838, B=47360, C=unmeasured output", outcome partial. Answer: approved as written.

## Pending steps

None.

## Mode record

- Handed off 2026-11-24: issues/open/lost-stop-hook (close-lost-stop); `akrogon status` parsed it at plan.synthesis after one readiness.yaml quoting fix, the halt-record error being pre-existing
- mode 2026-11-24T13:14:00Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl: on full autopilot (signposts: operator, reply 1a); handed lost-stop-hook, satellite-batch-state, satellite-fit-checks, domain-ready-resolver, factory-update-fixture; consultants B t3dh claude claude-fable-5-2 high, C t3dj agy gemini-4-neon-high high; switch-on INTAKE.md "## Source: operator door message 2026-11-24 (signposts reply, switch-on)"

## Autopilot

- breach: none observed
- switch-on: INTAKE.md "## Source: operator door message 2026-11-24 (signposts reply, switch-on)"
- consultant: B t3dh claude claude-fable-5-2 high, C t3dj agy gemini-4-neon-high high (door-created, restarted 2026-11-24T13:03Z in the door's tab at the operator's request)
- signposts: operator (seventh answer read as 7a, A's) — original in issues/chart/satellite-batch-state/forks/signposts.md
- route: lifecycle

Handed off 2026-11-24

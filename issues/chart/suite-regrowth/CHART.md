# Chart: suite-regrowth

## Destination

Framework's merge suite (`bun run framework:verify`) runs back toward its early-November ~5 min on this PC with every check still running, by removing repeated real work inside the slowest scripts (history walk, real waits, serial children) and then spreading what is left, so the one-at-a-time merge line clears more leaves and each red run costs less. Map: slots/map-merged.md.

Route: lifecycle

## Forks taken

- [suite-cuts](forks/suite-cuts.md): six leaves, cut repeated real work first, spread last (A's pick)

## Open forks

## Fog

## Off route

- Merge line policy (failed merge leaves the line, waiting leaves off the seat cap, two suites at once, main-red streaks, akrogon's slow alarm baseline): akrogon merge-lanes chart, per signposts 4b, 5a, 6a, 2a.
- Batching leaves into one run: signpost 3a.
- capture-review load flake and the five slow hooks:selftest tests: recorded, re-read after suite-lanes lands (suite-cuts Q6).
- Sharing EmDash's per-test fixture install across start tests: not taken here, recorded (leaf review B E2); re-read after suite-lanes.
- New per-script timeout ceilings: not taken (suite-cuts Q5); cross-run sensor carried to merge-lanes.

## Pending steps

- After suite-lanes lands: compare its merge run's core time with the last green merge run before it (`akrogon log` on both). If it is not shorter, seed a leaf that drops the move (keep-rule 2026-10-19; leaf review B L3).
- After suite-lanes lands: N2 two-suite load probe (signposts), run by the operator.

## Mode record

- mode 2026-11-21T17:49:24Z t2z2 /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/1ecb941e-86d6-4fdc-a7d8-89cbbf388953.jsonl: changed list: operator signpost 4b adds suite-regrowth (framework), taken before merge-lanes; handed list suite-regrowth, merge-lanes
- mode 2026-11-21T17:49:24Z t2z2 /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/1ecb941e-86d6-4fdc-a7d8-89cbbf388953.jsonl: handover 2026-11-21T17:49:24Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-regrowth/door-reset.log: handed suite-regrowth, merge-lanes; consultants B claude claude-fable-5-2 high (t2z4 ak9902-slot-b), C agy neon xhigh (t2z3 ak9aaf-slot-c), both door-created under a random name prefix per the operator's 2026-11-21 words "just use a different name for the helpers and redo the step, random names, man."; signposts /home/ivan/Work/infra/akrogon/issues/chart/merge-lanes/forks/signposts.md; instructions: operator 2026-11-21, scope this door session: "just use a different name for the helpers and redo the step, random names, man." (consultant restarts use a random name prefix because ak-slot-b/c and fw-slot-* names may be held by other doors; start through seat.ts startConsultant with a prefixed global, script /tmp/claude-1000/-home-ivan-Work-infra-akrogon/1ecb941e-86d6-4fdc-a7d8-89cbbf388953/scratchpad/start-consultant.ts)
- mode 2026-11-21T17:50:39Z t2z2 /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/1bf33f67-033f-4cd7-874f-8da5ff6fbae5.jsonl: continue autopilot (handover 2026-11-21T17:49:24Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-11-21 door message` and `## Source: operator 2026-11-21T17:48Z signposts reply`
- consultant: B claude claude-fable-5-2 high (t2z4), C agy neon xhigh (t2z3), door-created with random-prefix names
- signposts: operator — original in /home/ivan/Work/infra/akrogon/issues/chart/merge-lanes/forks/signposts.md
- consultant: restarted at handover 2026-11-21T17:51Z, B claude claude-fable-5-2 high (t2z6, ak788e-slot-b), C agy neon xhigh (t2z7, akc0a9-slot-c); none dropped
- route: lifecycle
- handed off: suite-regrowth/updater-history-walk, emdash-dev-waits, deploy-core-waits, satellite-test-waits, wiring-checks-cheap, suite-lanes (blocked-by the other five)
- pending step: after suite-lanes lands, the door compares its merge-run core time with the last green run before it and seeds a drop leaf if not shorter; N2 two-suite probe by the operator
- recorded only: framework flaky list (19+ tests) and 9 leaves in merge at open; capture-review load flake and five slow hooks:selftest tests; EmDash per-test install sharing
- recorded only: carried to merge-lanes, akrogon's slow alarm absorbs steps into its rolling 20-run median and the ledger holds no per-script seconds (suite-cuts Q5)
- usage: USAGE.md, 2026-11-21 at Handed off, outcome partial: operator wait 43.8 min, operator turns 1; output tokens A=89006, B=164785, C=unmeasured (agy transcript)
Handed off 2026-11-21

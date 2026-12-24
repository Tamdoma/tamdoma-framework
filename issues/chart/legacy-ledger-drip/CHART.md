# Chart: legacy-ledger-drip

## Destination

The two frozen 0.3.0 networks stay frozen as decided 2026-09-28 ([freeze](forks/freeze.md), operator 1a). The satellite-network README and the admin-satellite-publish-cadence skill say what the drip engine does on a 0.3.0 ledger: `--apply` refuses `DRIP_APPLY_FROZEN_LEDGER` and writes nothing, `--dry-run` still reads. Tamdoma/tamdoma-framework#1090 closes on the 2026-09-28 decision when that doc fix lands.

Route: direct
Checked: 2026-12-21T17:56Z framework@6c2704d3f8c9ff0850cad0b84ddb9109bb4debc7

## Forks taken

- [signposts](forks/signposts.md): A's picks under full autopilot; needs rows N1 and N2 no longer needed after 1a
- [freeze](forks/freeze.md): keep the freeze (operator, 1a); fix the two wrong docs and close #1090

## Open forks

- none

## Fog

- none

## Off route

- Lifting the freeze for quarterly content (freeze 1b): the operator kept the freeze on 2026-12-21. Reopen evidence: the operator confirms a quarterly content obligation on either network.
- Rebuilding from the deleted legacy builder: foreclosed by legacy-route Taken 1a (2026-09-28), not offered (slots/merged/map.md P11).
- The other 0.3.0 refusals (republish, approve, audit, domain purchase, deploy): working as decided, not reached by the doc fix.
- runbook.md:117 "content generation refuses": correct as a policy statement (forks/freeze.md Findings), no change.
- check-site-design save-check tests red on main (21 tests, test:lane-shared): a different mechanism found at land, filed https://github.com/Tamdoma/tamdoma-framework/issues/1091

## Waiting steps

- none

## Done steps

- none

## Mode record

- mode 2026-12-21T12:46:00Z t4vv /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/33de7286-efda-4072-acfc-b1da90be01fe.jsonl: on full autopilot; handed Tamdoma/tamdoma-framework#1090 (legacy-ledger-drip); consultants B door-created (pi, openai/gpt-6.3-astra, high)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator door message 2026-12-21`
- consultant: B door-created, pi openai/gpt-6.3-astra high
- signposts: A, original in this chart's forks/signposts.md
- route: lifecycle
- ended wait: [freeze](forks/freeze.md) answered by the operator 2026-12-21 ("1a"); needs rows N1 and N2 no longer needed
- friction: A's transcript path changed at compaction (33de7286 to 1f295117), so the door runs under No autopilot from 2026-12-21T17:56Z until the operator says `continue full autopilot`

## Direct attempt

- slug: frozen-drip-docs (worktree /home/ivan/.akrogon/worktrees/framework/frozen-drip-docs, owner issues/open/legacy-ledger-drip/), reviewer B t71t, leaf review: slots/merged/leaf-review-1.md (5 findings, all fixed)
- landed SHA: 020d1838a87b7a89cf8a5567c95a6d04d641d265 (operator restarted the leaf 2026-12-24). Before that: B ready at c8786fd83d (one fix round, review-B.md); land run 5a13bd94 exited red on main's check-site-design tests; door judged main red (same 21 titles red on origin/main 6c2704d3f8) and moved the leaf to failed 2026-12-21; filed #1091
- trigger: none
- ended wait, cleared 2026-12-24T17:31:22Z by e9ecb91bad: main red #1091. When main is green, the leaf returns to merge unchanged (akrogon phase frozen-drip-docs merge --slot A while HEAD is c8786fd83d)

## Left open

- none

Closed 2026-12-24

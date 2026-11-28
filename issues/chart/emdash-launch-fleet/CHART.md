# Chart: emdash-launch-fleet

## Destination

Epic `emdash-launch-fleet`, five issues with one leaf each, no dependencies: `r2-list-cursor` (#891), `fleet-app-root` (#892 #895 #906 #907), `gate-token-proof` (#901 #902 #903 #904), `launch-doc-rules` (#899 #911), `first-boot-acceptance` (#908 #909). Main at 7197f08c06 fixes none of the thirteen; #911 is red on main (map, A,B,C).

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): verbatim copy, original in issues/chart/local-landing-services
- [Charting proofs](forks/charting-proofs.md): P1 R2 cursor, P2 token lifetime, P3 Access answers, P4 invocation statuses, P5 EmDash auth and health route
- [One app root](forks/app-root.md): 1a, A's
- [Gate token lifetime](forks/token-lifetime.md): 2a, A's; dissent C
- [Authed probe verdict](forks/authed-probe.md): 3a, A's
- [Acceptance compare and revert](forks/acceptance-revert.md): 4a, A's
- [First-boot check 5 fixture](forks/first-boot-fixture.md): 5a, A's
- [Split](forks/split.md): 6a, A's
- Agreed in the map with no fork (A,B,C): #891 cursor loop, #895 `type: string`, #899 delete launch's logo check, #903 proveGate writes, #904 required `--registry`, #907 allow-list, #911 delete the stale row assertions (slots/map-merged.md)

## Open forks

## Fog

## Off route

- #896: not charted (signposts 3a); its close is needs row N1, pending for the operator.
- Two expired gate tokens and three Access apps for `emdash-upgrade-v1.tamdoma.ai` on the tamdoma account, and gates already open on 24 h tokens: consumer state (signposts 4a), recorded only.
- `dist_root` declared `type: path` with an absolute description (B map R5) and other emdash scripts reading `EMDASH_TOKEN` from `process.env` on subfolder sites (C map P9): no report, recorded only.

## Pending steps

none

## Mode record

- mode 2026-11-28T16:20:08Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/20b35935-0f74-4e92-9066-57053c2b9370.jsonl: handover 2026-11-28T16:20:08Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/door-reset.log: handed emdash-launch-fleet, emdash-static-parity, satellite-repair-loop, satellite-sourced-names, fresh-domain-retry, lens-review-wrapper, framework-small-fixes, local-landing-services (waiting on N2); consultants B claude claude-fable-5-2 medium t4df fw-slot-b, C agy gemini-4-neon-high high t4dg fw-slot-c (door-created, restart on chart entry); signposts issues/chart/local-landing-services/forks/signposts.md; instructions operator door message 2026-11-28, scope the whole handed list: "After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent." and "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance." (both verbatim in each INTAKE.md); watcher w-framework t1xw
- mode 2026-11-28T16:22:31Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9582ac43-bdc8-4502-b3da-8cd75cb0e406.jsonl: continue full autopilot (handover 2026-11-28T16:20:08Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-28 (switch-on)`
- consultant: B claude claude-fable-5-2 medium (fw-slot-b, t4dq); C agy gemini-4-neon-high high (fw-slot-c, t4dr); map, rebuttal, final-shape and leaf review exchanges, no loss
- signposts: A — original in issues/chart/local-landing-services/forks/signposts.md
- route: lifecycle
- handed off: emdash-launch-fleet/launch-doc-rules, r2-list-cursor, fleet-app-root, gate-token-proof, first-boot-acceptance (akrogon status: plan.synthesis, 2026-11-28)
- recorded only: N1 (#896 close) pending for the operator; leaf review corrections from slots/leaf-review-B.md and leaf-review-C.md applied with tags before writing
- usage: chart emdash-launch-fleet - operator wait 27.9 min, operator turns 1; A=88377, B=55147, C=unmeasured output (outcome partial)
- amended 2026-11-29: r2-list-cursor criterion 1 runs over a synthetic two-page response shaped like P1. The recorded real response (review B F1) and the operator-approved read-only R2 grant are dropped, and the env declaration is not restored (operator decision O2 "scrap it", relayed by watcher t1xw)

Handed off 2026-11-28

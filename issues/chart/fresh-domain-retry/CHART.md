# Chart: fresh-domain-retry

## Destination

A network deploy onto freshly attached domains no longer halts on the domain's short HTTP 5xx window: `checkLiveness` and `checkUrlSmoke` in dev-cf-pages-deploy retry 5xx and failed requests within the existing liveness attempt budget, while every URL must still end on a direct 200 with a self-canonical and real defects (redirects, 4xx, wrong content) still halt at once. Closes Tamdoma/tamdoma-framework#913 and #920.

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): verbatim copy, original in issues/chart/local-landing-services
- [Retry shape](forks/retry-shape.md): A's 1a 2a 3a

## Open forks

## Fog

## Off route

- `dev-cf-workers-deploy` `checkLiveness` has the same in-loop halt shape: no report; it probes workers.dev at bring-up of dynamic Workers where a 500 can be a real state (#237); custom-domain readiness there uses `domain-readiness.ts`. A report becomes new intake (A,B,C).
- `url_smoke_concurrency` is typed in `scripts/libraries/contracts.ts` and documented but absent from `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` `infrastructure` (`additionalProperties: false`), so a network config setting it would be rejected. Separate defect, no report; recorded only (B,C).
- Measuring Cloudflare's fresh-domain 5xx window: no live change under signpost 5a; the reports are the evidence.

## Pending steps

none

## Mode record

- mode 2026-11-28T18:26:49Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5bc6fcf3-65dc-4e2f-81c3-d7abc5f0f4fe.jsonl: handover 2026-11-28T18:26:49Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/fresh-domain-retry/door-reset.log: handed fresh-domain-retry, lens-review-wrapper, framework-small-fixes, local-landing-services (waiting on N2); consultants B claude claude-fable-5-2 medium t4fv fw-slot-b, C agy gemini-4-neon-high high t4fw fw-slot-c (door-created, restart on chart entry); signposts issues/chart/local-landing-services/forks/signposts.md; instructions operator door message 2026-11-28, scope the whole handed list: "After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent." and "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance." (both verbatim in each INTAKE.md); watcher w-framework t1xw; note: satellite-sourced-names handed off 2026-11-28 (research-sourced-facts, excerpt-allowlist-names); akrogon next exit 1 on a checkout pending (uncommitted learnings/LESSONS.md edit not made by the door) and failed leaf r2-list-cursor, watcher nudged
- mode 2026-11-28T18:27:36Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fae75519-4a90-4811-b279-2c4d5bb729e4.jsonl: continue full autopilot (handover 2026-11-28T18:26:49Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-28 (switch-on)`
- consultant: B claude claude-fable-5-2 medium (fw-slot-b, restarted on chart entry as t4g4); C agy gemini-4-neon-high high (fw-slot-c, restarted on chart entry as t4g5)
- signposts: A — original in issues/chart/local-landing-services/forks/signposts.md
- route: lifecycle
- recorded only: seed Tamdoma/tamdoma-framework#855 (http and www edge) matched liveness/smoke words at the pre-review check; owned by issues/chart/satellite-live-edge, a different outcome
- handed off: Handed off 2026-11-28 to issues/open/fresh-domain-retry (transient-5xx-retry at plan.synthesis, sources #913 #920)
- friction: the map returns served as each seat's blind fork notes for the single fork, as in satellite-sourced-names
- usage: chart fresh-domain-retry - operator wait 23.2 min, operator turns 1; A=49527, B=25309, C=unmeasured output (outcome partial)

Handed off 2026-11-28
